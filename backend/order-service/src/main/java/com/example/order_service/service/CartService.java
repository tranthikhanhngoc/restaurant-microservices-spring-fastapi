package com.example.order_service.service;

import com.example.order_service.dto.request.AddToCartRequest;
import com.example.order_service.dto.request.UpdateCartItemRequest;
import com.example.order_service.dto.response.CartItemResponse;
import com.example.order_service.dto.response.CartResponse;
import com.example.order_service.entity.CartDocument;
import com.example.order_service.exception.BadRequestException;
import com.example.order_service.model.Cart;
import com.example.order_service.model.CartItem;
import com.example.order_service.repository.CartRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * Service quản lý Cart cá nhân.
 *
 * Chiến lược lưu trữ (theo thiết kế gốc):
 *   GHI  → updateOne MongoDB → DEL Redis cache (invalidate)
 *   ĐỌC  → GET Redis cache → (miss) Truy MongoDB → SETEX Redis cache (30 phút)
 *
 * Ba collection MongoDB liên quan:
 *   - carts      : do service này quản lý (primary store)
 *   - user_cache : sync từ Auth Service qua Kafka
 *   - orders     : do OrderService quản lý khi checkout
 */
@Service
@Slf4j
public class CartService {

    // ======================== CONSTANTS ========================

    /** Prefix key Redis cho cart cá nhân */
    private static final String PERSONAL_CART_PREFIX = "cart:user:";

    /** Prefix key Redis cache (cache-aside layer) */
    private static final String CART_CACHE_PREFIX = "cart:cache:";

    /** TTL Redis cache sau mỗi lần đọc (giây) */
    private static final long CACHE_TTL_SECONDS = 1800; // 30 phút

    // ======================== DEPENDENCIES ========================

    private final CartRepository cartRepository;
    private final RedisTemplate<String, Cart> cartRedisTemplate;
    private final MenuClientService menuClientService;

    @Value("${cart.personal.ttl:86400}")
    private long personalCartTtlSeconds; // TTL MongoDB expireAt (giây)

    public CartService(CartRepository cartRepository,
                       RedisTemplate<String, Cart> cartRedisTemplate,
                       MenuClientService menuClientService) {
        this.cartRepository = cartRepository;
        this.cartRedisTemplate = cartRedisTemplate;
        this.menuClientService = menuClientService;
    }

    // ======================== PUBLIC API ========================

    /**
     * Lấy giỏ hàng cá nhân (đọc Redis trước, fallback MongoDB)
     */
    public CartResponse getPersonalCart(String userId) {
        CartDocument cartDoc = getCartDocumentWithCache(userId);
        if (cartDoc == null) {
            // Giỏ trống, trả về empty response
            return new CartResponse(userId, List.of(), java.math.BigDecimal.ZERO, 0);
        }
        return toCartResponse(cartDoc);
    }

    /**
     * Thêm món vào giỏ hàng cá nhân:
     *   1. Upsert MongoDB
     *   2. Xóa Redis cache
     */
    public CartResponse addToPersonalCart(String userId, AddToCartRequest request) {
        // Đọc thẳng từ MongoDB (bỏ qua cache vì sắp ghi)
        CartDocument cartDoc = cartRepository.findFirstByCartKey(userId)
                .orElseGet(() -> createNewCartDocument(userId));

        // Tạo CartItem snapshot từ Menu Service
        CartItem cartItem = menuClientService.createCartItemSnapshot(
                request.menuItemId(),
                request.quantity()
        );

        cartDoc.addItem(cartItem);
        cartDoc.setExpireAt(calculateExpireAt(personalCartTtlSeconds));

        cartRepository.save(cartDoc);
        invalidateCache(userId);

        log.info("[Cart] Added item {} to MongoDB cart for user {}", request.menuItemId(), userId);
        return toCartResponse(cartDoc);
    }

    /**
     * Cập nhật số lượng món:
     *   1. Update MongoDB
     *   2. Xóa Redis cache
     */
    public CartResponse updatePersonalCartItem(String userId, String menuItemId, UpdateCartItemRequest request) {
        CartDocument cartDoc = cartRepository.findFirstByCartKey(userId)
                .orElseThrow(() -> new BadRequestException("Cart is empty"));

        boolean updated = cartDoc.updateItemQuantity(menuItemId, request.quantity());
        if (!updated) {
            throw new BadRequestException("Item not found in cart: " + menuItemId);
        }

        cartDoc.setExpireAt(calculateExpireAt(personalCartTtlSeconds));
        cartRepository.save(cartDoc);
        invalidateCache(userId);

        log.info("[Cart] Updated item {} quantity to {} for user {}", menuItemId, request.quantity(), userId);
        return toCartResponse(cartDoc);
    }

    /**
     * Xóa một món khỏi giỏ:
     *   1. Update MongoDB
     *   2. Xóa Redis cache
     */
    public CartResponse removeFromPersonalCart(String userId, String menuItemId) {
        CartDocument cartDoc = cartRepository.findFirstByCartKey(userId)
                .orElseThrow(() -> new BadRequestException("Cart is empty"));

        boolean removed = cartDoc.removeItem(menuItemId);
        if (!removed) {
            throw new BadRequestException("Item not found in cart: " + menuItemId);
        }

        cartDoc.setExpireAt(calculateExpireAt(personalCartTtlSeconds));
        cartRepository.save(cartDoc);
        invalidateCache(userId);

        log.info("[Cart] Removed item {} from cart for user {}", menuItemId, userId);
        return toCartResponse(cartDoc);
    }

    /**
     * Xóa nhiều món khỏi giỏ (gọi khi checkout một phần giỏ hàng):
     */
    public void removeItemsFromPersonalCart(String userId, List<String> menuItemIds) {
        if (menuItemIds == null || menuItemIds.isEmpty()) return;

        CartDocument cartDoc = cartRepository.findFirstByCartKey(userId).orElse(null);
        if (cartDoc == null || cartDoc.getItems() == null || cartDoc.getItems().isEmpty()) return;

        boolean modified = false;
        for (String id : menuItemIds) {
            if (cartDoc.removeItem(id)) {
                modified = true;
            }
        }

        if (modified) {
            cartDoc.setExpireAt(calculateExpireAt(personalCartTtlSeconds));
            cartRepository.save(cartDoc);
            invalidateCache(userId);
            log.info("[Cart] Removed items {} from MongoDB cart for user {}", menuItemIds, userId);
        }
    }

    /**
     * Xóa toàn bộ giỏ hàng (gọi sau khi commit order):
     *   1. Xóa document trong MongoDB
     *   2. Xóa Redis cache
     */
    public void clearPersonalCart(String userId) {
        cartRepository.deleteByCartKey(userId);
        invalidateCache(userId);
        log.info("[Cart] Cleared MongoDB cart for user {}", userId);
    }

    /**
     * Lấy CartDocument nội bộ (dùng bởi OrderService khi commit order).
     * Đọc thẳng từ MongoDB, không qua cache (cần dữ liệu chính xác nhất).
     */
    public CartDocument getRawCartDocument(String userId) {
        return cartRepository.findFirstByCartKey(userId).orElse(null);
    }

    /**
     * Tương thích ngược với OrderService (trả về model Cart cũ từ Redis/Mongo).
     * OrderService gọi phương thức này để lấy items checkout.
     */
    public Cart getRawPersonalCart(String userId) {
        CartDocument doc = getRawCartDocument(userId);
        if (doc == null) return null;
        return toCartModel(doc);
    }

    // ======================== PRIVATE HELPERS ========================

    /**
     * Đọc cart theo cache-aside:
     *   1. GET Redis
     *   2. Miss → đọc MongoDB → SETEX Redis (30 phút)
     */
    private CartDocument getCartDocumentWithCache(String userId) {
        String cacheKey = CART_CACHE_PREFIX + userId;

        // 1. Check Redis cache
        Cart cached = cartRedisTemplate.opsForValue().get(cacheKey);
        if (cached != null) {
            log.debug("[Cart cache HIT] key={}", cacheKey);
            return toCartDocument(cached, userId);
        }

        log.debug("[Cart cache MISS] key={} → querying MongoDB", cacheKey);

        // 2. Fallback MongoDB
        CartDocument cartDoc = cartRepository.findFirstByCartKey(userId).orElse(null);
        if (cartDoc == null) return null;

        // 3. Nạp vào Redis cache (TTL 30 phút)
        Cart cartModel = toCartModel(cartDoc);
        cartRedisTemplate.opsForValue().set(cacheKey, cartModel, CACHE_TTL_SECONDS, TimeUnit.SECONDS);

        return cartDoc;
    }

    /**
     * Xóa Redis cache sau mỗi thao tác ghi (cache invalidation)
     */
    private void invalidateCache(String userId) {
        String cacheKey = CART_CACHE_PREFIX + userId;
        cartRedisTemplate.delete(cacheKey);
        log.debug("[Cart cache DEL] key={}", cacheKey);
    }

    /**
     * Tạo CartDocument mới (giỏ trống) cho user
     */
    private CartDocument createNewCartDocument(String userId) {
        return CartDocument.builder()
                .cartKey(userId)
                .expireAt(calculateExpireAt(personalCartTtlSeconds))
                .build();
    }

    /**
     * Tính thời điểm expireAt (now + ttl giây)
     */
    private Date calculateExpireAt(long ttlSeconds) {
        return new Date(System.currentTimeMillis() + ttlSeconds * 1000L);
    }

    /**
     * CartDocument → CartResponse (DTO cho API)
     */
    private CartResponse toCartResponse(CartDocument doc) {
        List<CartItemResponse> items = doc.getItems() != null
                ? doc.getItems().stream()
                        .map(item -> new CartItemResponse(
                                item.getMenuItemId(),
                                item.getName(),
                                item.getImage(),
                                item.getUnitPrice(),
                                item.getQuantity(),
                                item.getSubtotal(),
                                item.getAddedAt()
                        ))
                        .collect(Collectors.toList())
                : List.of();

        int totalItems = doc.getItems() != null
                ? doc.getItems().stream().mapToInt(CartItem::getQuantity).sum()
                : 0;

        return new CartResponse(
                doc.getCartKey(),
                items,
                doc.getTotalAmount() != null ? doc.getTotalAmount() : java.math.BigDecimal.ZERO,
                totalItems
        );
    }

    /**
     * CartDocument → Cart model (cho OrderService / Redis cache)
     */
    private Cart toCartModel(CartDocument doc) {
        return Cart.builder()
                .cartId(doc.getCartKey())
                .items(doc.getItems() != null ? doc.getItems() : List.of())
                .updatedAt(doc.getUpdatedAt() != null ? doc.getUpdatedAt() : LocalDateTime.now())
                .build();
    }

    /**
     * Cart model (từ Redis cache) → CartDocument (để trả API response khi cache hit)
     */
    private CartDocument toCartDocument(Cart cart, String userId) {
        CartDocument doc = new CartDocument();
        doc.setCartKey(userId);
        doc.setItems(cart.getItems());
        doc.setUpdatedAt(cart.getUpdatedAt());
        doc.recalculateTotal();
        return doc;
    }
}

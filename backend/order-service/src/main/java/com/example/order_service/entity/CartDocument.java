package com.example.order_service.entity;

import com.example.order_service.model.CartItem;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

/**
 * MongoDB Document cho Collection `carts`
 *
 * Mỗi bản ghi đại diện cho giỏ hàng đang hoạt động của một khách hàng.
 * TTL Index trên `expireAt` tự động xóa sau 24h không hoạt động.
 *
 * Chiến lược lưu trữ:
 *   - Mọi thao tác GHI → upsert vào MongoDB → xóa Redis cache
 *   - Thao tác ĐỌC   → check Redis cache trước → fallback MongoDB → nạp lại Redis
 */
@Document(collection = "carts")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CartDocument {

    @Id
    private String id;

    /**
     * KEY định danh: chính là userId (online) hoặc tableId (dine-in tương lai)
     */
    @Indexed(unique = true)
    private String cartKey;

    /**
     * ID bàn — null nếu là đơn online, có giá trị nếu tại nhà hàng
     */
    private String tableId;

    /**
     * Danh sách các món trong giỏ (snapshot từ Menu Service)
     */
    @Builder.Default
    private List<CartItem> items = new ArrayList<>();

    /**
     * Tổng tiền (được tính lại mỗi lần cập nhật)
     */
    private BigDecimal totalAmount;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    /**
     * TTL Index: MongoDB tự xóa document khi vượt qua mốc thời gian này.
     * Cần tạo index: db.carts.createIndex({ "expireAt": 1 }, { expireAfterSeconds: 0 })
     * (tự động qua @Indexed khi auto-index-creation=true)
     */
    @Indexed(expireAfterSeconds = 0)
    private Date expireAt;

    /**
     * Tính lại totalAmount từ items hiện tại
     */
    public void recalculateTotal() {
        if (items == null || items.isEmpty()) {
            this.totalAmount = BigDecimal.ZERO;
            return;
        }
        this.totalAmount = items.stream()
                .map(CartItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Thêm hoặc cộng dồn quantity nếu món đã tồn tại
     */
    public void addItem(CartItem newItem) {
        if (items == null) items = new ArrayList<>();
        for (CartItem existing : items) {
            if (existing.getMenuItemId().equals(newItem.getMenuItemId())) {
                existing.setQuantity(existing.getQuantity() + newItem.getQuantity());
                recalculateTotal();
                return;
            }
        }
        items.add(newItem);
        recalculateTotal();
    }

    /**
     * Cập nhật số lượng, nếu quantity <= 0 thì xóa món
     */
    public boolean updateItemQuantity(String menuItemId, int newQuantity) {
        if (items == null) return false;
        for (CartItem item : items) {
            if (item.getMenuItemId().equals(menuItemId)) {
                if (newQuantity <= 0) {
                    items.remove(item);
                } else {
                    item.setQuantity(newQuantity);
                }
                recalculateTotal();
                return true;
            }
        }
        return false;
    }

    /**
     * Xóa một món
     */
    public boolean removeItem(String menuItemId) {
        if (items == null) return false;
        boolean removed = items.removeIf(item -> item.getMenuItemId().equals(menuItemId));
        if (removed) recalculateTotal();
        return removed;
    }
}

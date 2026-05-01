package com.example.order_service.service;

import com.example.order_service.model.CartItem;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * Service gọi Menu Service để lấy thông tin món ăn
 */
@Service
@Slf4j
public class MenuClientService {
    
    private final WebClient menuServiceClient;
    
    public MenuClientService(@Qualifier("menuServiceClient") WebClient menuServiceClient) {
        this.menuServiceClient = menuServiceClient;
    }
    
    /**
     * Lấy thông tin món ăn từ Menu Service
     * @param menuItemId ID của món
     * @return Mono<Map> chứa thông tin món
     */
    public Mono<Map<String, Object>> getMenuItem(String menuItemId) {
        return menuServiceClient.get()
                .uri("/api/menus/{id}", menuItemId)
                .retrieve()
                .bodyToMono(new org.springframework.core.ParameterizedTypeReference<Map<String, Object>>() {})
                .doOnError(e -> log.error("Error fetching menu item {}: {}", menuItemId, e.getMessage()))
                .onErrorResume(e -> Mono.empty());
    }
    
    /**
     * Tạo CartItem snapshot từ Menu Service
     * @param menuItemId ID của món
     * @param quantity Số lượng
     * @return CartItem với thông tin snapshot
     */
    public CartItem createCartItemSnapshot(String menuItemId, int quantity) {
        try {
            Map<String, Object> menuItem = getMenuItem(menuItemId).block();
            
            if (menuItem == null) {
                log.warn("Menu item {} not found, creating placeholder", menuItemId);
                return createPlaceholderCartItem(menuItemId, quantity);
            }
            
            // Parse price từ Menu Service (có thể là String hoặc Number)
            BigDecimal unitPrice;
            Object priceObj = menuItem.get("price");
            if (priceObj instanceof String) {
                String priceStr = ((String) priceObj).replaceAll("[^0-9.]", "");
                unitPrice = priceStr.isEmpty() ? BigDecimal.ZERO : new BigDecimal(priceStr);
            } else if (priceObj instanceof Number) {
                unitPrice = BigDecimal.valueOf(((Number) priceObj).doubleValue());
            } else {
                unitPrice = BigDecimal.ZERO;
            }
            
            return CartItem.builder()
                    .menuItemId(menuItemId)
                    .name((String) menuItem.getOrDefault("name", "Unknown Item"))
                    .image((String) menuItem.get("image"))
                    .unitPrice(unitPrice)
                    .quantity(quantity)
                    .addedAt(LocalDateTime.now())
                    .build();
                    
        } catch (Exception e) {
            log.error("Error creating cart item snapshot for {}: {}", menuItemId, e.getMessage());
            return createPlaceholderCartItem(menuItemId, quantity);
        }
    }
    
    /**
     * Tạo placeholder item khi không thể fetch từ Menu Service
     */
    private CartItem createPlaceholderCartItem(String menuItemId, int quantity) {
        return CartItem.builder()
                .menuItemId(menuItemId)
                .name("Item " + menuItemId)
                .image(null)
                .unitPrice(BigDecimal.ZERO)
                .quantity(quantity)
                .addedAt(LocalDateTime.now())
                .build();
    }
}

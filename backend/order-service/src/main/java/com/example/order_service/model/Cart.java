package com.example.order_service.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Model cho Cart cá nhân (lưu trong Redis)
 * Mỗi User có 1 Cart riêng
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class Cart implements Serializable {
    
    private static final long serialVersionUID = 1L;
    
    /**
     * ID của cart (= userId)
     */
    private String cartId;
    
    /**
     * Danh sách món trong giỏ
     */
    @Builder.Default
    private List<CartItem> items = new ArrayList<>();
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    /**
     * Tính tổng tiền
     */
    public BigDecimal getSubtotal() {
        if (items == null || items.isEmpty()) return BigDecimal.ZERO;
        return items.stream()
                .map(CartItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
    
    /**
     * Đếm tổng số món
     */
    public int getTotalItems() {
        if (items == null || items.isEmpty()) return 0;
        return items.stream().mapToInt(CartItem::getQuantity).sum();
    }
    
    /**
     * Thêm món vào giỏ
     */
    public void addItem(CartItem item) {
        if (items == null) items = new ArrayList<>();
        
        // Tìm xem đã có món này chưa (cùng menuItemId)
        for (CartItem existing : items) {
            if (existing.getMenuItemId().equals(item.getMenuItemId())) {
                existing.setQuantity(existing.getQuantity() + item.getQuantity());
                this.updatedAt = LocalDateTime.now();
                return;
            }
        }
        items.add(item);
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Cập nhật số lượng món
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
                this.updatedAt = LocalDateTime.now();
                return true;
            }
        }
        return false;
    }
    
    /**
     * Xóa món khỏi giỏ
     */
    public boolean removeItem(String menuItemId) {
        if (items == null) return false;
        boolean removed = items.removeIf(item -> item.getMenuItemId().equals(menuItemId));
        if (removed) this.updatedAt = LocalDateTime.now();
        return removed;
    }
    
    /**
     * Xóa toàn bộ giỏ hàng
     */
    public void clear() {
        if (items != null) items.clear();
        this.updatedAt = LocalDateTime.now();
    }
}

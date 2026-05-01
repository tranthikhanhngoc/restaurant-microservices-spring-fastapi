package com.example.order_service.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Model cho Cart Item (lưu trong Redis)
 * Đại diện cho một món trong giỏ hàng (cá nhân hoặc chung)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class CartItem implements Serializable {
    
    private static final long serialVersionUID = 1L;
    
    /**
     * ID món trong Menu Service
     */
    private String menuItemId;
    
    /**
     * Tên món (snapshot từ Menu Service)
     */
    private String name;
    
    /**
     * Hình ảnh món
     */
    private String image;
    
    /**
     * Giá đơn vị (snapshot từ Menu Service)
     */
    private BigDecimal unitPrice;
    
    /**
     * Số lượng
     */
    private int quantity;
    
    /**
     * Thời gian thêm món
     */
    private LocalDateTime addedAt;
    
    /**
     * Tính tổng tiền cho item này
     */
    public BigDecimal getSubtotal() {
        if (unitPrice == null) {
            return BigDecimal.ZERO;
        }
        return unitPrice.multiply(BigDecimal.valueOf(quantity));
    }
}

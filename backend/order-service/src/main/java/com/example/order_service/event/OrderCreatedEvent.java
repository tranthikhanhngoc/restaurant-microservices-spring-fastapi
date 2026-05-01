package com.example.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Event gửi đến các service khác khi Order được tạo
 * Topics: order-events
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderCreatedEvent {
    private String orderId;
    private String orderCode;
    private String orderType;           // "DELIVERY", "DINE_IN", "TAKEAWAY"
    private String source;              // "WEB_ONLINE", "IN_RESTAURANT"
    
    // Thông tin khách hàng
    private String customerId;
    private String customerName;
    private String customerPhone;
    
    // Thông tin giao hàng (cho DELIVERY)
    private String deliveryAddress;
    private BigDecimal shippingFee;
    
    // Phí
    private BigDecimal subtotal;
    private BigDecimal totalAmount;
    
    // Thanh toán
    private String paymentStatus;       // "UNPAID", "PAID"
    private String paymentMethod;       // "COD", "VNPAY", "SEPAY", "WALLET", "CASH"
    
    private LocalDateTime createdAt;
}

package com.example.shipping_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Event nhận từ Order Service khi tạo đơn hàng mới
 * Topic: order-events (Cấu trúc mới, flat format)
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
    
    // Thông tin giao hàng (flat)
    private String deliveryAddress;
    private BigDecimal shippingFee;
    
    // Thông tin nhà hàng (điểm lấy hàng)
    private String restaurantName;
    private String pickupAddress;
    private String pickupPhone;
    private Double pickupLongitude;      // Kinh độ nhà hàng
    private Double pickupLatitude;       // Vĩ độ nhà hàng
    
    // Phí
    private BigDecimal subtotal;
    private BigDecimal totalAmount;
    
    private String paymentStatus;
    private String paymentMethod;   // "COD", "VNPAY", "SEPAY", "WALLET", "CASH"
    
    private LocalDateTime createdAt;
}

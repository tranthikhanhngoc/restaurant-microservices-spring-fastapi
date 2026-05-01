package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Thông tin giao hàng cho đơn hàng Delivery
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryInfo {
    
    private String recipientName;    // Tên người nhận
    
    private String phoneNumber;      // Số điện thoại người nhận
    
    private String address;          // Địa chỉ đầy đủ (số nhà, đường, phường, quận, TP)
    
    private String ward;             // Phường/Xã
    
    private String district;         // Quận/Huyện
    
    private String city;             // Tỉnh/Thành phố
    
    private Double latitude;         // Vĩ độ GPS
    
    private Double longitude;        // Kinh độ GPS
    
    private BigDecimal shippingFee;  // Phí giao hàng (tính từ Shipping Service)
    
    private String note;             // Ghi chú giao hàng (gọi trước khi đến, để ở bảo vệ...)
}

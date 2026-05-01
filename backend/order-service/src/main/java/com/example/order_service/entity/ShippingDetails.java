package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Chi tiết vận chuyển (Embedded trong Order)
 * Chỉ có giá trị khi orderType = DELIVERY
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShippingDetails {
    private String shippingId;          // ID đơn giao từ Shipping Service
    private String recipientName;       // Tên người nhận
    private String phoneNumber;         // SĐT người nhận
    private String deliveryAddress;     // Địa chỉ đầy đủ giao hàng
    private String ward;                // Phường/Xã
    private String district;            // Quận/Huyện
    private String city;                // Tỉnh/Thành phố
    private Double latitude;            // Vĩ độ GPS
    private Double longitude;           // Kinh độ GPS
    private BigDecimal shippingFee;     // Phí giao hàng
    private String deliveryNote;        // Ghi chú giao hàng
    private String status;              // IDLE, READY_TO_PICK, PICKED_UP, DELIVERED
}

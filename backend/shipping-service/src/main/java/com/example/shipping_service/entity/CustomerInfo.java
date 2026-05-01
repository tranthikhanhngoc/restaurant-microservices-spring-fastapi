package com.example.shipping_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Embedded document - Thông tin khách hàng snapshot
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerInfo {
    private String userId;            // ID khách hàng
    private String recipientName;     // Tên hiển thị trên gói hàng
    private String recipientPhone;    // Số điện thoại liên lạc
    private String recipientNote;     // Lời nhắn riêng của khách
}

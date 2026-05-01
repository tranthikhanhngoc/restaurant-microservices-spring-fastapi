package com.example.shipping_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Embedded document - Địa chỉ giao hàng
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryAddress {
    private String recipientName;
    private String phoneNumber;
    private String fullAddress;
    private String ward;
    private String district;
    private String city;
    private Double latitude;
    private Double longitude;
}

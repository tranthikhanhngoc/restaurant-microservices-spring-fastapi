package com.example.shipping_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;

/**
 * Embedded document - Thông tin địa chỉ và định vị
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryInfo {
    private String deliveryAddress; // Địa chỉ text
    private GeoJsonPoint location;  // Chuẩn GeoJSON [Kinh độ (Lng), Vĩ độ (Lat)]
}

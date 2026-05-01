package com.example.shipping_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Thông tin Shipper (Embedded trong Shipment)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShipperInfo {
    private String shipperId;
    private String shipperName;
    private String shipperPhone;
    private String vehiclePlate;   
}

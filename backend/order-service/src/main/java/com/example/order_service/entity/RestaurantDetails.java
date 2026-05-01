package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Chi tiết nhà hàng (Embedded trong Order)
 * Dùng cho Dine-in: lưu ID bàn, nhân viên lễ tân, phục vụ
 * Dùng cho Delivery: lưu thông tin shipper được phân công
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RestaurantDetails {
    private String tableId;              // ID bàn (Dine-in)
    private String receptionistId;       // Nhân viên lễ tân xác nhận đơn
    private String serverId;             // Nhân viên phục vụ tại bàn

    // Shipper (Delivery)
    private String shipperId;            // ID shipper được phân công
    private String shipperName;          // Tên shipper
    private LocalDateTime shipperAssignedAt; // Thời điểm phân công
}

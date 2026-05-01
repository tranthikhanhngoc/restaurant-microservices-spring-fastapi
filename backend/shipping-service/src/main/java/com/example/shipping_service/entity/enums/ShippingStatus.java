package com.example.shipping_service.entity.enums;

/**
 * Trạng thái giao hàng
 */
public enum ShippingStatus {
    IDLE,           // Chờ đơn hàng chuẩn bị xong
    ASSIGNING,      // Đang tìm shipper gần nhất
    PICKING_UP,     // Shipper đang đến lấy hàng
    SHIPPING,       // Đang giao hàng
    DELIVERED,      // Đã giao thành công
    FAILED          // Giao hàng thất bại
}

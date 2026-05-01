package com.example.order_service.entity.enums;

/**
 * Trạng thái đơn hàng - Chi tiết cho cả Online và Dine-in
 */
public enum OrderStatus {
    // ===== Online flow (Delivery / Takeaway) =====
    PENDING_RECEPTION,        // Khách đặt xong, chờ Lễ tân xác nhận
    CONFIRMED_BY_RECEPTION,   // Lễ tân đã xác nhận, Bếp thấy đơn
    PREPARING,                // Bếp đang nấu
    READY_FOR_DELIVERY,       // Bếp nấu xong
    READY_AT_COUNTER,         // Nhân viên đã mang từ bếp ra quầy lễ tân
    PREPARING_FOR_DELIVERY,   // Lễ tân đang đóng gói
    SHIPPING,                 // Shipper đã lấy hàng, đang giao
    DELIVERED,                // Đã giao thành công

    // ===== Dine-in flow =====
    OPENING,                  // Khách đang ngồi tại bàn
    PAYMENT_WAITING,          // Khách yêu cầu thanh toán
    PAID,                     // Đã thanh toán
    CLOSED,                   // Đã đóng, in hóa đơn

    // ===== Common =====
    COMPLETED,                // Đơn hàng hoàn thành (Delivery)
    CANCELLED                 // Đã hủy
}

package com.example.order_service.entity.enums;

/**
 * Trạng thái từng món ăn trong đơn hàng
 */
public enum ItemStatus {
    PENDING_CONFIRM,  // Chờ phục vụ xác nhận
    COOKING,          // Bếp đang nấu
    READY,            // Đã nấu xong, chờ phục vụ
    SERVED,           // Đã phục vụ tại bàn
    CANCELLED         // Bếp từ chối nấu
}

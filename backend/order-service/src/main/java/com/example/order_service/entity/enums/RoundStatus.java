package com.example.order_service.entity.enums;

/**
 * Trạng thái của một lượt gọi món (OrderRound) trong DINE_IN
 *
 * Flow: PENDING → CONFIRMED → COOKING → READY → SERVING → COMPLETED
 */
public enum RoundStatus {
    PENDING,     // Khách vừa gọi, chờ phục vụ xác nhận ra bàn
    CONFIRMED,   // Phục vụ đã xác nhận
    COOKING,     // Bếp đang nấu
    READY,       // Bếp nấu xong
    SERVING,     // Phục vụ đang mang ra
    COMPLETED,   // Đã đặt món lên bàn
    CANCELLED    // Bếp từ chối nấu (hết nguyên liệu, không đủ điều kiện)
}

package com.example.reservation_service.entity.enums;

public enum ReservationStatus {
    PENDING, // Chờ xác nhận
    CONFIRMED, // Đã xác nhận
    CANCELLED, // Đã hủy
    COMPLETED, // Đã hoàn thành (khách đã đến)
    NO_SHOW // Khách không đến
}

package com.example.payment_service.entity.enums;

/**
 * Trạng thái thanh toán
 */
public enum PaymentStatusEnum {
    PENDING,    // Đang chờ xử lý
    SUCCESS,    // Thành công
    FAILED,     // Thất bại
    EXPIRED,    // Hết hạn
    REFUNDED    // Đã hoàn tiền
}

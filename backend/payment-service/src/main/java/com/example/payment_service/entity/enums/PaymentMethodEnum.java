package com.example.payment_service.entity.enums;

/**
 * Phương thức thanh toán
 */
public enum PaymentMethodEnum {
    MOMO,             // Ví MoMo
    VNPAY,            // VNPay QR
    SEPAY,            // Chuyển khoản QR SePay
    CASH,             // Tiền mặt tại quầy
    BANK_TRANSFER,    // Chuyển khoản ngân hàng
    COD,              // Thanh toán khi nhận hàng
    WALLET            // Thanh toán bằng số dư ví
}

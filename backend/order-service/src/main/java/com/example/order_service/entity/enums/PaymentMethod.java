package com.example.order_service.entity.enums;

/**
 * Phương thức thanh toán
 */
public enum PaymentMethod {
    MOMO,             // Ví MoMo
    VNPAY,            // VNPay QR
    CASH,             // Tiền mặt tại quầy
    COD,              // Thu hộ khi giao hàng
    BANK_TRANSFER,    // Chuyển khoản ngân hàng
    SEPAY,            // SePay Transfer
    WALLET            // Ví quán
}

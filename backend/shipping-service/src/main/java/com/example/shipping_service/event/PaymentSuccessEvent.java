package com.example.shipping_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Event nhận từ Payment Service khi thanh toán thành công
 * Topic: payment-events
 * PHẢI sync với PaymentSuccessEvent bên payment-service
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentSuccessEvent {
    private String paymentId;
    private String orderId;
    private String method;          // VNPAY, SEPAY, COD, CASH, WALLET, etc.
    private BigDecimal amount;
    private String transactionId;   // ID giao dịch từ cổng thanh toán
    private String status;          // SUCCESS (optional, có thể thiếu)
    private LocalDateTime paidAt;
}

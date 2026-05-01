package com.example.payment_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Event gửi qua Kafka khi thanh toán thành công
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentSuccessEvent {
    private String orderId;
    private String paymentId;
    private BigDecimal amount;       // BigDecimal thay vì Double
    private String method;           // VNPAY, MOMO, CASH, SEPAY
    private String transactionId;
    private LocalDateTime paidAt;
}

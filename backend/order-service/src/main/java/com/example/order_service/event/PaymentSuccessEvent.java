package com.example.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Event DTO nhận từ Payment Service qua Kafka
 * Khi thanh toán thành công, Order Service cập nhật trạng thái đơn hàng
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentSuccessEvent {

    private String orderId;          // ID đơn hàng
    private String paymentId;        // ID giao dịch trong Payment Service
    private BigDecimal amount;       // Số tiền đã thanh toán (đồng bộ với payment-service: BigDecimal)
    private String method;           // VNPAY, SEPAY, COD
    private String transactionId;    // Mã giao dịch từ cổng thanh toán
    private LocalDateTime paidAt;    // Thời điểm thanh toán thành công
}

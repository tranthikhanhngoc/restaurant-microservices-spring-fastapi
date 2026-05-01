package com.example.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Kafka event khi đơn hàng bị hủy (đã thanh toán).
 * payment-service sẽ lắng nghe để hoàn tiền vào ví.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderCancelledEvent {
    private String orderId;
    private String orderCode;
    private String userId;
    private Double refundAmount;
    private LocalDateTime cancelledAt;
}

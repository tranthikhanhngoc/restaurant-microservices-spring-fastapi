package com.example.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Event gửi qua Kafka khi đơn hàng hoàn thành
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderCompletedEvent {
    private String orderId;
    private String orderCode;
    private String orderType;        // DINE_IN, DELIVERY, TAKEAWAY
    private String tableId;          // ID bàn (chỉ có nếu DINE_IN)
    private String customerId;
    private LocalDateTime completedAt;
}

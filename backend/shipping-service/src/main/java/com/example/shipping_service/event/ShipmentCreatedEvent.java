package com.example.shipping_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Event gửi đi khi shipment được tạo
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShipmentCreatedEvent {
    private String shipmentId;
    private String orderId;
    private String customerId;
    private BigDecimal shippingFee;
    private LocalDateTime createdAt;
}

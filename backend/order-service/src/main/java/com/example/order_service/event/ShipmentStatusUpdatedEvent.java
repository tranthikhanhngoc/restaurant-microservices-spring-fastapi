package com.example.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShipmentStatusUpdatedEvent {
    private String shipmentId;
    private String orderId;
    private String previousStatus;
    private String newStatus;
    private String updatedBy;
    private String updatedByName;
    private String note;
    private LocalDateTime updatedAt;
}

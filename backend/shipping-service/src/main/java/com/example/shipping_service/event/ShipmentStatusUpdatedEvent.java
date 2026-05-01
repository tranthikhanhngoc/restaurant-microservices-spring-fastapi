package com.example.shipping_service.event;

import com.example.shipping_service.entity.enums.ShippingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Event gửi đi khi shipment thay đổi trạng thái
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShipmentStatusUpdatedEvent {
    private String shipmentId;
    private String orderId;
    private ShippingStatus previousStatus;
    private ShippingStatus newStatus;
    private String updatedBy;
    private String updatedByName;
    private String note;
    private LocalDateTime updatedAt;
}

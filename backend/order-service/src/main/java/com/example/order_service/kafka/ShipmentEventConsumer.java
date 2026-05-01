package com.example.order_service.kafka;

import com.example.order_service.event.ShipmentStatusUpdatedEvent;
import com.example.order_service.service.OrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class ShipmentEventConsumer {

    private final OrderService orderService;

    @KafkaListener(topics = "shipment-events", groupId = "order-group", containerFactory = "shipmentEventListenerFactory")
    public void consumeShipmentEvent(ShipmentStatusUpdatedEvent event) {
        log.info("📥 Received shipment status update: orderId={}, newStatus={}", event.getOrderId(), event.getNewStatus());
        
        try {
            orderService.handleShipmentUpdate(
                event.getOrderId(), 
                event.getNewStatus(), 
                event.getUpdatedBy(), 
                event.getUpdatedByName(), 
                event.getNote()
            );
        } catch (Exception e) {
            log.error("❌ Error processing shipment event for order {}", event.getOrderId(), e);
        }
    }
}

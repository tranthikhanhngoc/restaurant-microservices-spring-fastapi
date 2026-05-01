package com.example.shipping_service.kafka;

import com.example.shipping_service.event.OrderCreatedEvent;
import com.example.shipping_service.service.ShippingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

/**
 * Kafka Consumer - Lắng nghe events từ Order Service
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class OrderEventConsumer {
    
    private final ShippingService shippingService;
    
    /**
     * Xử lý event khi Order được tạo
     * Chỉ tạo shipment cho đơn DELIVERY
     */
    @KafkaListener(
        topics = "order-events",
        groupId = "shipping-service-group",
        containerFactory = "orderEventKafkaListenerContainerFactory"
    )
    public void handleOrderCreated(OrderCreatedEvent event) {
        log.info(" Received order created event: {} (type: {})", 
                event.getOrderCode(), event.getOrderType());
        
        try {
            // Chỉ xử lý đơn DELIVERY
            if ("DELIVERY".equals(event.getOrderType())) {
                shippingService.createShipmentFromOrder(event);
                log.info(" Created shipment for order: {}", event.getOrderCode());
            } else {
                log.debug("Skipping non-delivery order: {} (type: {})", 
                        event.getOrderCode(), event.getOrderType());
            }
        } catch (Exception e) {
            log.error(" Failed to create shipment for order {}: {}", 
                    event.getOrderCode(), e.getMessage(), e);
        }
    }
    
    /**
     * Xử lý event khi Order bị hủy
     */
    @KafkaListener(
        topics = "order_cancelled",
        groupId = "shipping-service-group"
    )
    public void handleOrderCancelled(String message) {
        log.info(" Received order cancelled event: {}", message);
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            com.fasterxml.jackson.databind.JsonNode node = mapper.readTree(message);
            String orderId = node.path("orderId").asText(null);
            
            if (orderId != null) {
                shippingService.cancelShipmentByOrderId(orderId, "Order cancelled from main system");
            }
        } catch (Exception e) {
            log.error(" Failed to process order cancelled event: {}", e.getMessage(), e);
        }
    }
}

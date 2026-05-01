package com.example.shipping_service.kafka;

import com.example.shipping_service.entity.Shipment;
import com.example.shipping_service.entity.enums.ShippingStatus;
import com.example.shipping_service.event.ShipmentCreatedEvent;
import com.example.shipping_service.event.ShipmentStatusUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Kafka Producer - Publish events cho các service khác
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class ShipmentEventProducer {
    
    private static final String SHIPMENT_EVENTS_TOPIC = "shipment-events";
    
    private final KafkaTemplate<String, Object> kafkaTemplate;
    
    public void publishShipmentCreated(Shipment shipment) {
        ShipmentCreatedEvent event = ShipmentCreatedEvent.builder()
                .shipmentId(shipment.getId())
                .orderId(shipment.getOrderId())
                .customerId(shipment.getCustomerInfo() != null ? shipment.getCustomerInfo().getUserId() : null)
                .shippingFee(shipment.getShippingFee())
                .createdAt(LocalDateTime.now())
                .build();
        
        kafkaTemplate.send(SHIPMENT_EVENTS_TOPIC, shipment.getOrderId(), event);
        log.info("📤 Published shipment created event: {} for order {}", 
                shipment.getId(), shipment.getOrderId());
    }
    
    public void publishShipmentStatusUpdated(Shipment shipment, ShippingStatus previousStatus, 
                                              String updatedBy, String updatedByName, String note) {
        ShipmentStatusUpdatedEvent event = ShipmentStatusUpdatedEvent.builder()
                .shipmentId(shipment.getId())
                .orderId(shipment.getOrderId())
                .previousStatus(previousStatus)
                .newStatus(shipment.getStatus())
                .updatedBy(updatedBy)
                .updatedByName(updatedByName)
                .note(note)
                .updatedAt(LocalDateTime.now())
                .build();
        
        kafkaTemplate.send(SHIPMENT_EVENTS_TOPIC, shipment.getOrderId(), event);
        log.info("📤 Published shipment status updated: {} -> {} for order {}", 
                previousStatus, shipment.getStatus(), shipment.getOrderId());
    }

    public void publishNotificationShipperAccepted(Shipment shipment) {
        String userId = shipment.getCustomerInfo() != null ? shipment.getCustomerInfo().getUserId() : null;
        com.example.shipping_service.event.NotificationEvent event = com.example.shipping_service.event.NotificationEvent.builder()
                .type("SHIPPER_ACCEPTED")
                .userId(userId)
                .targetId(shipment.getId())
                .title("Tài xế nhận đơn")
                .message("Tài xế " + shipment.getShipper().getShipperName() + " đã nhận đơn hàng của bạn.")
                .build();
        
        kafkaTemplate.send("notification-events", shipment.getId(), event);
        log.info("📤 Published Notification SHIPPER_ACCEPTED for {}", shipment.getId());
    }

    public void publishNotificationShipperArrived(Shipment shipment) {
        String userId = shipment.getCustomerInfo() != null ? shipment.getCustomerInfo().getUserId() : null;
        com.example.shipping_service.event.NotificationEvent event = com.example.shipping_service.event.NotificationEvent.builder()
                .type("SHIPPER_ARRIVED")
                .userId(userId)
                .targetId(shipment.getId())
                .title("Đơn hàng đã đến")
                .message("Tài xế đã đến địa chỉ giao hàng và hoàn tất đơn.")
                .build();
        
        kafkaTemplate.send("notification-events", shipment.getId(), event);
        log.info("📤 Published Notification SHIPPER_ARRIVED for {}", shipment.getId());
    }

    public void publishNotificationShipperArrivedForReceptionist(Shipment shipment) {
        String shipperName = shipment.getShipper() != null ? shipment.getShipper().getShipperName() : "Khách ẩn danh";
        com.example.shipping_service.event.NotificationEvent event = com.example.shipping_service.event.NotificationEvent.builder()
                .type("SHIPPER_AT_RESTAURANT")
                .targetRole("RECEPTIONIST")
                .targetId(shipment.getId())
                .title("Tài xế đã đến trực tiếp")
                .message("Lái xe " + shipperName + " đã đến nhà hàng chờ nhận đơn " + (shipment.getOrderCode() != null ? shipment.getOrderCode() : shipment.getOrderId()) + ".")
                .build();
        kafkaTemplate.send("notification-events", shipment.getId(), event);
        log.info("📤 Published Notification SHIPPER_AT_RESTAURANT for {}", shipment.getId());
    }

    public void publishNotificationNewShipment(Shipment shipment) {
        String orderCode = shipment.getOrderCode() != null ? shipment.getOrderCode() : "N/A";
        String address = shipment.getDeliveryInfo() != null ? shipment.getDeliveryInfo().getDeliveryAddress() : "N/A";
        String codText = shipment.getCodAmount() != null ? shipment.getCodAmount().toString() + "đ" : "0đ";
        
        com.example.shipping_service.event.NotificationEvent event = com.example.shipping_service.event.NotificationEvent.builder()
                .type("NEW_SHIPMENT")
                .targetRole("SHIPPER")
                .targetId(shipment.getId())
                .title("Có đơn giao hàng mới")
                .message("Đơn " + orderCode + " đến " + address + ". Thu hộ (COD): " + codText + ". Nhận ngay!")
                .build();
        kafkaTemplate.send("notification-events", shipment.getId(), event);
        log.info("📤 Published Notification NEW_SHIPMENT for {}", shipment.getId());
    }
}

package com.example.reservation_service.service;

import com.example.reservation_service.dto.response.ReservationResponse;
import com.example.reservation_service.event.NotificationEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReservationNotificationService {

    private final SimpMessagingTemplate messagingTemplate;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Async
    public void sendAsyncNotifications(ReservationResponse response) {
        log.info("🔔 Processing notifications for reservation: {} (Status: {})", response.getId(), response.getStatus());
        
        try {
            // 1. WebSocket Notification
            messagingTemplate.convertAndSend("/topic/reservations", response);
            log.info("📡 WebSocket notification sent to /topic/reservations");

            // 2. Kafka Notification (for notification-service)
            if (response.getStatus() == com.example.reservation_service.entity.enums.ReservationStatus.PENDING) {
                NotificationEvent event = NotificationEvent.builder()
                        .type("RESERVATION_CREATED")
                        .targetRole("RECEPTIONIST")
                        .targetId(response.getId())
                        .title("Đơn đặt bàn mới")
                        .message("Khách hàng " + response.getCustomerName() + " vừa đặt bàn " + response.getTableName())
                        .metadata(Map.of("customerName", response.getCustomerName(), "tableId", response.getTableId()))
                        .build();
                kafkaTemplate.send("notification-events", response.getId(), event);
                log.info("📤 Kafka notification: RESERVATION_CREATED sent to RECEPTIONIST");
            } else if (response.getStatus() == com.example.reservation_service.entity.enums.ReservationStatus.CONFIRMED) {
                if (response.getCustomerId() != null && !response.getCustomerId().isBlank()) {
                    NotificationEvent event = NotificationEvent.builder()
                            .type("RESERVATION_CONFIRMED")
                            .userId(response.getCustomerId())
                            .targetId(response.getId())
                            .title("Đơn đặt bàn đã được xác nhận")
                            .message("Lễ tân đã xác nhận yêu cầu đặt bàn của bạn tại " + response.getTableName())
                            .metadata(Map.of("customerName", response.getCustomerName(), "tableId", response.getTableId()))
                            .build();
                    kafkaTemplate.send("notification-events", response.getId(), event);
                    log.info("📤 Kafka notification: RESERVATION_CONFIRMED sent to CUSTOMER: {}", response.getCustomerId());
                }
            }
        } catch (Exception e) {
            log.error("❌ Error sending async notifications for reservation {}: {}", response.getId(), e.getMessage());
        }
    }

    @Async
    public void sendAsyncCancelNotification(ReservationResponse response) {
        try {
            // Notification for CUSTOMER only
            if (response.getCustomerId() != null && !response.getCustomerId().isEmpty()) {
                NotificationEvent customerEvent = NotificationEvent.builder()
                        .type("RESERVATION_CANCELLED")
                        .userId(response.getCustomerId())
                        .targetId(response.getId())
                        .title("Đơn đặt bàn của bạn đã bị hủy")
                        .message("Đơn đặt bàn của bạn vào " + response.getTableName() + " đã bị hủy." +
                                (response.getCancelReason() != null ? " Lý do: " + response.getCancelReason() : ""))
                        .metadata(Map.of(
                                "customerId", response.getCustomerId(),
                                "tableId", response.getTableId(),
                                "tableName", response.getTableName(),
                                "cancelReason", response.getCancelReason() != null ? response.getCancelReason() : ""))
                        .build();
                kafkaTemplate.send("notification-events", response.getCustomerId(), customerEvent);
                log.info("📤 Kafka cancel notification sent to CUSTOMER: {}", response.getCustomerId());
            }
        } catch (Exception e) {
            log.error("❌ Error sending async cancel notification: {}", e.getMessage());
        }
    }
}

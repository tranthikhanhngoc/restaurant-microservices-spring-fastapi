package com.example.notification_service.kafka;

import com.example.notification_service.event.NotificationEvent;
import com.example.notification_service.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationKafkaListener {

    private final NotificationService notificationService;

    @KafkaListener(
            topics = "notification-events",
            groupId = "notification-service-group"
    )
    public void consumeNotificationEvent(NotificationEvent event) {
        log.info("📥 Received generic notification event: {}", event.getType());
        try {
            notificationService.createNotification(event);
            log.info("✅ Successfully processed notification for {}/{}", event.getUserId(), event.getTargetRole());
        } catch (Exception e) {
            log.error("❌ Failed to process notification event: {}", e.getMessage(), e);
        }
    }
}

package com.example.notification_service.service;

import com.example.notification_service.entity.Notification;
import com.example.notification_service.enums.NotificationStatus;
import com.example.notification_service.event.NotificationEvent;
import com.example.notification_service.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final EmailService emailService;
    private final org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;

    public void createNotification(NotificationEvent event) {
        log.info("Processing generic notification event: {}", event);

        // --- Idempotency Check ---
        // Check if a similar notification was created in the last 10 seconds
        // to avoid duplicates from Kafka retries or multiple triggers.
        try {
            LocalDateTime tenSecondsAgo = LocalDateTime.now().minusSeconds(10);
            Optional<Notification> existing = notificationRepository.findFirstByTypeAndTargetIdAndUserIdAndTargetRoleAndCreatedAtAfter(
                    event.getType(), event.getTargetId(), event.getUserId(), event.getTargetRole(), tenSecondsAgo);
            
            if (existing.isPresent()) {
                log.warn("⚠️ Duplicate notification detected for {}/{} (Type: {}). Skipping.", 
                        event.getUserId(), event.getTargetRole(), event.getType());
                return;
            }
        } catch (Exception e) {
            log.error("Error during idempotency check: {}", e.getMessage());
            // Continue if check fails, better to have a duplicate than no notification
        }


        Notification notification = Notification.builder()
                .type(event.getType())
                .userId(event.getUserId())
                .targetRole(event.getTargetRole())
                .targetId(event.getTargetId())
                .title(event.getTitle())
                .message(event.getMessage())
                .metadata(event.getMetadata())
                .status(NotificationStatus.UNREAD)
                .createdAt(LocalDateTime.now())
                .build();

        Notification saved = notificationRepository.save(notification);
        log.info("Saved notification with ID: {}", saved.getId());

        // Only send email for SHIFT_CANCEL_APPROVAL_REQUEST to ADMIN
        // Contact form emails are handled separately in ContactController
        if ("ADMIN".equalsIgnoreCase(event.getTargetRole()) && 
            "SHIFT_CANCEL_APPROVAL_REQUEST".equalsIgnoreCase(event.getType())) {
            log.info("Sending email notification for shift leave approval request.");
            String adminEmail = "nguyenb2204953@student.ctu.edu.vn";
            String subject = "[Admin Alert] " + event.getTitle();
            String body = "System Notification:\n\n"
                    + "Type: " + event.getType() + "\n"
                    + "Title: " + event.getTitle() + "\n"
                    + "Message: " + event.getMessage() + "\n"
                    + "Target ID: " + event.getTargetId() + "\n\n"
                    + "Check the admin dashboard for details.";
            
            emailService.sendEmail(adminEmail, subject, body);
        } else if ("ADMIN".equalsIgnoreCase(event.getTargetRole())) {
            log.debug("Notification type {} is not configured for email sending. Only WebSocket notification will be sent.", event.getType());
        }

        // --- Push WebSocket Notifications ---
        try {
            // Priority 1: To specific user
            if (saved.getUserId() != null && !saved.getUserId().isBlank()) {
                messagingTemplate.convertAndSend("/topic/user/" + saved.getUserId(), saved);
                log.info("📡 WebSocket notification sent to User: {}", saved.getUserId());
            } 
            // Priority 2: To specific role (only if not already sent to a specific user)
            // Note: If we want both, we would remove the 'else'. 
            // But usually this is the cause of duplicates in the UI for staff members.
            else if (saved.getTargetRole() != null && !saved.getTargetRole().isBlank()) {
                messagingTemplate.convertAndSend("/topic/role/" + saved.getTargetRole().toUpperCase(), saved);
                log.info("📡 WebSocket notification sent to Role: {}", saved.getTargetRole());
            }

            // 3. Public topic is intentionally disabled for regular internal notifications
            // to avoid leaking staff-only events (e.g. RECEPTIONIST alerts) to customers.
            // If needed in future, only publish explicitly public-safe notification types.

            log.info("📡 WebSocket notification broadcasted for ID: {}", saved.getId());
        } catch (Exception e) {
            log.error("❌ Failed to send WebSocket notification: {}", e.getMessage());
        }
    }

    public List<Notification> getNotificationsForUser(String userId, String role) {
        if (userId != null && !userId.isBlank() && role != null && !role.isBlank()) {
            return notificationRepository.findByUserIdOrTargetRoleOrderByCreatedAtDesc(userId, role.toUpperCase());
        } else if (userId != null && !userId.isBlank()) {
            return getNotificationsByUserId(userId);
        } else if (role != null && !role.isBlank()) {
            return getNotificationsByRole(role.toUpperCase());
        }
        return List.of();
    }

    public List<Notification> getNotificationsByUserId(String userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Notification> getNotificationsByRole(String role) {
        return notificationRepository.findByTargetRoleOrderByCreatedAtDesc(role);
    }

    public void markAsRead(String id) {
        Optional<Notification> notifOpt = notificationRepository.findById(id);
        if (notifOpt.isPresent()) {
            Notification notif = notifOpt.get();
            notif.setStatus(NotificationStatus.READ);
            notificationRepository.save(notif);
        }
    }

    public void markAllAsReadForUser(String userId, String role) {
        List<Notification> unread = getNotificationsForUser(userId, role).stream()
                .filter(n -> n.getStatus() == NotificationStatus.UNREAD)
                .toList();
        
        for (Notification n : unread) {
            n.setStatus(NotificationStatus.READ);
        }
        if (!unread.isEmpty()) {
            notificationRepository.saveAll(unread);
        }
    }

    public long getUnreadCountForUser(String userId, String role) {
        return getNotificationsForUser(userId, role).stream()
                .filter(n -> n.getStatus() == NotificationStatus.UNREAD)
                .count();
    }

    public long getUnreadCountByUserId(String userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(n -> n.getStatus() == NotificationStatus.UNREAD)
                .count();
    }

    public long getUnreadCountByRole(String role) {
        return notificationRepository.findByTargetRoleOrderByCreatedAtDesc(role).stream()
                .filter(n -> n.getStatus() == NotificationStatus.UNREAD)
                .count();
    }
}

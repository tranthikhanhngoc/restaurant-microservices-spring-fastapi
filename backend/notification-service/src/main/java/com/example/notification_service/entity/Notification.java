package com.example.notification_service.entity;

import com.example.notification_service.enums.NotificationStatus;
import com.example.notification_service.enums.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "notifications")
public class Notification {
    @Id
    private String id;
    
    private String type;
    
    // Who the notification is meant for (either a specific userId or a role)
    private String userId;
    private String targetRole; 
    
    // An ID referencing the related entity (e.g., orderId, reservationId, shiftId)
    private String targetId;
    
    private String title;
    private String message;
    
    @Builder.Default
    private NotificationStatus status = NotificationStatus.UNREAD;
    
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
    
    // Additional unstructured data
    private Map<String, Object> metadata;
}

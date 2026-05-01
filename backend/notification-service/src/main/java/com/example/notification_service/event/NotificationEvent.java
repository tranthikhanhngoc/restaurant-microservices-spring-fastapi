package com.example.notification_service.event;

import com.example.notification_service.enums.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationEvent {
    private String type;
    
    private String userId;       // Can be null if targeting role
    private String targetRole;   // E.g., "ADMIN", "RECEPTIONIST"
    
    private String targetId;     // The id of the order/reservation/etc.
    private String title;
    private String message;
    
    private Map<String, Object> metadata;
}

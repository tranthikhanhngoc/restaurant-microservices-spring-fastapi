package com.example.reservation_service.event;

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
    private String type;         // "RESERVATION_CREATED", "RESERVATION_CANCELLED"
    private String userId;       
    private String targetRole;   // "ADMIN"
    private String targetId;     // reservationId
    private String title;
    private String message;
    private Map<String, Object> metadata;
}

package com.example.review_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class NotificationEvent {
    private String type;         // "REVIEW_CREATED", "REVIEW_REPLIED"
    private String targetRole;   // "ADMIN", "USER"
    private String userId;       // Target user if targetRole is USER
    private String targetId;     // reviewId or menuItemId
    private String title;
    private String message;
    private Map<String, String> metadata; // { "menuItemId": "...", "reviewId": "..." }
}

package com.example.shipping_service.event;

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
    private String userId;       
    private String targetRole;   
    private String targetId;     
    private String title;
    private String message;
    private Map<String, Object> metadata;
}

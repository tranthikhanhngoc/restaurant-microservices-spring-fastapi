package com.example.chatsocket_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserEvent {
    private String id;
    private String fullName;
    private String role;
    private String avatarUrl;
    private String action; // CREATE, UPDATE, DELETE
}

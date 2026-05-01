package com.example.news_service.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountSettingResponse {
    private String id;
    private String userId;
    private String themeMode;
    private String language;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

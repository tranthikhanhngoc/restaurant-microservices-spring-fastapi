package com.example.news_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountSettingRequest {
    private String themeMode; // LIGHT, DARK, SYSTEM
    private String language;  // VI, EN
}

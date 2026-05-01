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
public class SliderResponse {
    private String id;
    private String title;
    private String description;
    private String imageUrl;
    private String redirectUrl;
    private String authorId;
    private String authorName;
    private String authorAvatar;
    private Boolean isActive;
    private Integer orderIndex;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}


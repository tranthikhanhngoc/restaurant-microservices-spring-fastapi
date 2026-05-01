package com.example.news_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SliderRequest {
    private String title;
    private String description;
    private String imageUrl;
    private String redirectUrl;
    private String authorId;
    private Boolean isActive;
    private Integer orderIndex;
}

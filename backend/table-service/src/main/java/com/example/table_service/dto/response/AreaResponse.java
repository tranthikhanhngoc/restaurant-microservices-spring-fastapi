package com.example.table_service.dto.response;

import com.example.table_service.entity.Area;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AreaResponse {
    
    private String id;
    private String name;
    private String description;
    private String imageUrl;
    private int sortOrder;
    private boolean isActive;
    private long tableCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public static AreaResponse from(Area area, long tableCount) {
        return AreaResponse.builder()
                .id(area.getId())
                .name(area.getName())
                .description(area.getDescription())
                .imageUrl(area.getImageUrl())
                .sortOrder(area.getSortOrder())
                .isActive(area.isActive())
                .tableCount(tableCount)
                .createdAt(area.getCreatedAt())
                .updatedAt(area.getUpdatedAt())
                .build();
    }
}

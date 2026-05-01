package com.example.table_service.dto.response;

import com.example.table_service.entity.TableCategory;
import com.example.table_service.entity.enums.SurchargeType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class CategoryResponse {
    
    private String id;
    private String name;
    private String description;
    private int defaultCapacity;
    private double surcharge;
    private SurchargeType surchargeType;
    private boolean isActive;
    private long tableCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public static CategoryResponse from(TableCategory category, long tableCount) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .description(category.getDescription())
                .defaultCapacity(category.getDefaultCapacity())
                .surcharge(category.getSurcharge())
                .surchargeType(category.getSurchargeType())
                .isActive(category.isActive())
                .tableCount(tableCount)
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .build();
    }
}

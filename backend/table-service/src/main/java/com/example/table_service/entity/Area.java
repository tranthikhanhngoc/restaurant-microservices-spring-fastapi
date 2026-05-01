package com.example.table_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;

/**
 * Khu vực trong nhà hàng (Sảnh chính, Tầng 1, Sân vườn...)
 */
@Document(collection = "areas")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Area {
    
    @Id
    private String id;
    
    private String name;                // "Sảnh chính", "Tầng 1", "Sân vườn"
    
    private String description;
    
    @Field("image_url")
    private String imageUrl;
    
    @Field("sort_order")
    @Builder.Default
    private int sortOrder = 0;          // Thứ tự hiển thị trên UI
    
    @Field("is_active")
    @Builder.Default
    private boolean isActive = true;
    
    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    @Field("updated_at")
    private LocalDateTime updatedAt;
}

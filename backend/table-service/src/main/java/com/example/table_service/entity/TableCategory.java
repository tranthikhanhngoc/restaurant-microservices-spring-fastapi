package com.example.table_service.entity;

import com.example.table_service.entity.enums.SurchargeType;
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
 * Loại bàn (VIP, Thường, Ngoài trời...)
 */
@Document(collection = "table_categories")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TableCategory {
    
    @Id
    private String id;
    
    private String name;                    // "VIP", "Thường", "Ngoài trời"
    
    private String description;
    
    @Field("default_capacity")
    private int defaultCapacity;            // Sức chứa gợi ý khi tạo bàn
    
    private double surcharge;               // Phí dịch vụ cộng thêm
    
    @Field("surcharge_type")
    private SurchargeType surchargeType;    // PER_TABLE hoặc PER_PERSON
    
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

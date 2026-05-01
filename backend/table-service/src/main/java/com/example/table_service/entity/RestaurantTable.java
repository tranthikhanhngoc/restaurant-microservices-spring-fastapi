package com.example.table_service.entity;

import com.example.table_service.entity.enums.TableStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;

/**
 * Bàn trong nhà hàng
 */
@Document(collection = "tables")
@CompoundIndexes({
    @CompoundIndex(name = "area_active_idx", def = "{'area_id': 1, 'is_active': 1}"),
    @CompoundIndex(name = "status_active_idx", def = "{'status': 1, 'is_active': 1}")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RestaurantTable {
    
    @Id
    private String id;
    
    private String name;                    // "1", "2", "3", "4"...
    
    
    // Tham chiếu logic
    @Field("category_id")
    private String categoryId;              // → TableCategory._id
    
    @Field("area_id")
    private String areaId;                  // → Area._id
    
    @Field("sort_order")
    @Builder.Default
    private int sortOrder = 0;              // Thứ tự trong khu vực
    
    @Builder.Default
    private TableStatus status = TableStatus.AVAILABLE;
    
    // Tính năng QR & Order
    @Indexed(unique = true, sparse = true)
    @Field("qr_code_token")
    private String qrCodeToken;             // Token bảo mật khách quét mã
    
    @Field("current_order_id")
    private String currentOrderId;          // Link sang Order Service
    
    @Field("occupied_until")
    private LocalDateTime occupiedUntil;    // Thời gian khách dự kiến trả bàn

    @Field("is_active")
    @Builder.Default
    private boolean isActive = true;
    
    // Audit Trail
    @Field("created_by")
    private String createdBy;               // Admin/User ID
    
    @Field("updated_by")
    private String updatedBy;               // Admin/User ID
    
    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    @Field("updated_at")
    private LocalDateTime updatedAt;
}

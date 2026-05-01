package com.example.shipping_service.entity;

import com.example.shipping_service.entity.enums.ShippingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Embedded document - Lịch sử thay đổi trạng thái
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StatusHistory {
    private ShippingStatus status;
    private String changedBy;       // User ID của người thay đổi
    private String changedByName;   // Tên người thay đổi
    private LocalDateTime changedAt;
    private String note;
}

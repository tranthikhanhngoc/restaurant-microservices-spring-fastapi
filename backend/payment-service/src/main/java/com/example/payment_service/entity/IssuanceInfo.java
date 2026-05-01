package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Embedded document - Thông tin xuất hóa đơn
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IssuanceInfo {
    private String issuedBy;         // Nhân viên thao tác
    private LocalDateTime issuedAt;  // Thời gian có hiệu lực
}

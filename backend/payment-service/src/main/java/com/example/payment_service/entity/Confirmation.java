package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Embedded document - Xác nhận thanh toán tại quầy
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Confirmation {
    private String receptionistId;     // Lễ tân nào xác nhận đã nhận tiền mặt
    private LocalDateTime confirmedAt; // Thời điểm xác nhận
    private String note;               // Ghi chú
}

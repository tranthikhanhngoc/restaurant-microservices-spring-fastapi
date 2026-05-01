package com.example.payment_service.entity;

import com.example.payment_service.entity.enums.PaymentStatusEnum;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Embedded document - Lịch sử trạng thái thanh toán
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StatusHistory {
    private PaymentStatusEnum status;
    private LocalDateTime time;
}

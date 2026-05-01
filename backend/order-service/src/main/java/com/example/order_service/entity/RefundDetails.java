package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Thông tin hoàn tiền (Embedded trong Order)
 * Dùng cho đơn đã thanh toán (PAID) khi có món bị hủy.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundDetails {

    /** Tổng số tiền cần hoàn cho khách */
    @Field("refund_amount")
    @Builder.Default
    private BigDecimal refundAmount = BigDecimal.ZERO;

    /** Trạng thái hoàn tiền: NONE | PENDING | COMPLETED */
    @Field("refund_status")
    @Builder.Default
    private String refundStatus = "NONE";

    /** Ghi chú hoàn tiền (ai xác nhận, hoàn bằng cách nào) */
    @Field("refund_note")
    private String refundNote;

    /** Thời điểm hoàn tiền hoàn tất */
    @Field("refunded_at")
    private LocalDateTime refundedAt;
}

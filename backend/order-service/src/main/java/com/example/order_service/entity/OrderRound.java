package com.example.order_service.entity;

import com.example.order_service.entity.enums.RoundStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Một lượt gọi món trong DINE_IN Order.
 *
 * Luồng trạng thái:
 *   PENDING → CONFIRMED → COOKING → READY → SERVING → COMPLETED
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderRound {

    /** Số thứ tự lượt (1, 2, 3, ...) */
    @Field("round_id")
    private int roundId;

    /** Trạng thái lượt */
    @Builder.Default
    private RoundStatus status = RoundStatus.PENDING;

    /** Thời điểm khách gọi lượt này */
    @Field("created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /** Ghi chú cho cả lượt */
    private String note;

    /** Danh sách món trong lượt này */
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    // ==================== LƯU VẾT NHÂN VIÊN ====================

    /** 1️⃣ Người xác nhận lượt (Waiter: PENDING → CONFIRMED) */
    @Field("confirmed_by")
    private StaffInfo confirmedBy;

    /** 2️⃣ Đầu bếp nhận nấu lượt (Chef: CONFIRMED → COOKING) */
    @Field("chef")
    private StaffInfo chef;

    /** 3️⃣ Người mang món ra bàn (Waiter: READY → SERVING → COMPLETED) */
    @Field("served_by")
    private StaffInfo servedBy;

    // ==================== THỜI GIAN TỪNG BƯỚC ====================

    /** Thời điểm phục vụ xác nhận lượt (PENDING → CONFIRMED) */
    @Field("confirmed_at")
    private LocalDateTime confirmedAt;

    /** Thời điểm bếp bắt đầu nấu (CONFIRMED → COOKING) */
    @Field("cooking_at")
    private LocalDateTime cookingAt;

    /** Thời điểm bếp nấu xong (COOKING → READY) */
    @Field("ready_at")
    private LocalDateTime readyAt;

    /** Thời điểm phục vụ lấy món (READY → SERVING) */
    @Field("serving_at")
    private LocalDateTime servingAt;

    /** Thời điểm hoàn thành giao món (SERVING → COMPLETED) */
    @Field("completed_at")
    private LocalDateTime completedAt;

    // ==================== HỦY BỞI BẾP ====================

    /** Thời điểm bếp từ chối nấu (COOKING/CONFIRMED → CANCELLED) */
    @Field("cancelled_at")
    private LocalDateTime cancelledAt;

    /** Lý do bếp từ chối nấu */
    @Field("cancel_reason")
    private String cancelReason;
}

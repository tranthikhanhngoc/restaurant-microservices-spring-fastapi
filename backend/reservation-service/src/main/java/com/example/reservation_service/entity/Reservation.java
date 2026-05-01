package com.example.reservation_service.entity;

import com.example.reservation_service.entity.enums.ReservationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Document(collection = "reservations")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Reservation {
    @Id
    private String id;

    @Field("customer_name")
    private String customerName;

    @Field("customer_phone")
    private String customerPhone;

    @Field("customer_email")
    private String customerEmail;

    @Field("customer_id")
    private String customerId; // User ID từ auth-service (nếu đã đăng nhập)

    @Field("table_id")
    private String tableId; // ID bàn từ table-service

    @Field("table_name")
    private String tableName; // Tên bàn (cache để hiển thị)

    @Field("area_id")
    private String areaId; // ID khu vực

    @Field("area_name")
    private String areaName; // Tên khu vực (cache)

    @Field("guest_count")
    private int guestCount; // Số khách

   @Field("reservation_date")
    private LocalDate reservationDate; // Ngày đặt

    @Field("start_time")
    private LocalDateTime startTime; // SỬA THÀNH LocalDateTime

    @Field("end_time")
    private LocalDateTime endTime; // SỬA THÀNH LocalDateTime

    @Field("status")
    @Builder.Default
    private ReservationStatus status = ReservationStatus.PENDING;
    @Field("special_requests")
    private String specialRequests; // Yêu cầu đặc biệt

    @Field("pre_order_items")
    @Builder.Default
    private java.util.List<PreOrderItem> preOrderItems = new java.util.ArrayList<>();

    @Field("has_pre_order")
    private boolean hasPreOrder;


    @Field("handled_by_staff_id")
    private String handledByStaffId; // ID nhân viên xử lý check-in/hủy

    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Field("updated_at")
    private LocalDateTime updatedAt;

    @Field("cancelled_at")
    private LocalDateTime cancelledAt;

    @Field("cancel_reason")
    private String cancelReason;
}

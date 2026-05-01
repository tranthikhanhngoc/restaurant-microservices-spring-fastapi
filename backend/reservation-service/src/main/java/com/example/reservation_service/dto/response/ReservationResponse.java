package com.example.reservation_service.dto.response;

import com.example.reservation_service.entity.enums.ReservationStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@Builder
public class ReservationResponse {
    private String id;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String customerId;
    private String tableId;
    private String tableName;
    private String areaId;
    private String areaName;
    private int guestCount;
    private LocalDate reservationDate;
    private LocalDateTime startTime; // SỬA THÀNH LocalDateTime
    private LocalDateTime endTime;   // SỬA THÀNH LocalDateTime
    private ReservationStatus status;
    private String specialRequests;
    private java.util.List<com.example.reservation_service.entity.PreOrderItem> preOrderItems;
    private boolean hasPreOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime cancelledAt;
    private String cancelReason;
}

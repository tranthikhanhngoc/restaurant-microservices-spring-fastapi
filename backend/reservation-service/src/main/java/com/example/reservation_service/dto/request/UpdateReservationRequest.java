package com.example.reservation_service.dto.request;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class UpdateReservationRequest {
    private String customerName;
    private String customerPhone;
    private String customerEmail;

    @Min(value = 1, message = "Guest count must be at least 1")
    private Integer guestCount;

    @FutureOrPresent(message = "Reservation date must be today or in the future")
    private LocalDate reservationDate;

    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String tableId;
    private String specialRequests;
    private java.util.List<PreOrderItemRequest> preOrderItems;
    
    // For cancellation reason (when cancelling a reservation)
    private String cancellationReason;
}

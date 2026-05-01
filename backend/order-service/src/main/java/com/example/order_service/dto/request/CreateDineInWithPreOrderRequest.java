package com.example.order_service.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateDineInWithPreOrderRequest(
        @NotBlank(message = "Reservation ID is required")
        String reservationId,

        @NotBlank(message = "Table ID is required")
        String tableId,

        String tableName,
        String areaId,
        String customerId,
        String customerName,
        Integer guestCount,

        @NotNull(message = "Pre-order items are required")
        @Size(min = 1, message = "At least one pre-order item is required")
        @Valid
        List<PreOrderItemDto> preOrderItems
) {}

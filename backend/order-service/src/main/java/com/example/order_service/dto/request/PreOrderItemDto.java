package com.example.order_service.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record PreOrderItemDto(
        @NotBlank(message = "Menu item ID is required")
        String menuItemId,

        @NotBlank(message = "Menu item name is required")
        String menuItemName,

        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity
) {}

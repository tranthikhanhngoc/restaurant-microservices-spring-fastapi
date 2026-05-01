package com.example.reservation_service.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PreOrderItemRequest {
    @NotBlank(message = "Menu item ID is required")
    private String menuItemId;

    @NotBlank(message = "Menu item name is required")
    private String menuItemName;

    @Min(value = 1, message = "Quantity must be at least 1")
    private int quantity;
}

package com.example.order_service.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

/**
 * Request để thêm món vào giỏ hàng
 */
public record AddToCartRequest(
    @NotBlank(message = "Menu item ID is required")
    String menuItemId,
    
    @Min(value = 1, message = "Quantity must be at least 1")
    int quantity
) {}

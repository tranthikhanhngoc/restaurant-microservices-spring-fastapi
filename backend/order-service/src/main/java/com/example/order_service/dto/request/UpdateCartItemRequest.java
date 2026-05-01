package com.example.order_service.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

/**
 * Request để cập nhật số lượng món trong giỏ
 */
public record UpdateCartItemRequest(
    @NotBlank(message = "Menu item ID is required")
    String menuItemId,
    
    @Min(value = 0, message = "Quantity must be at least 0")
    int quantity  // 0 = xóa món
) {}

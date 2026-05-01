package com.example.order_service.dto.request;

import jakarta.validation.constraints.NotBlank;

/**
 * Request để thêm lượt gọi món mới vào đơn Dine-in đang mở
 */
public record AddOrderRoundRequest(
    @NotBlank(message = "Customer ID is required")
    String customerId,

    String serverId,

    String serverName,

    String note,  // Ghi chú cho lượt gọi món này (optional)

    // Optional: Only add these specific items from the cart. If null/empty, commits the entire cart.
    java.util.List<String> selectedMenuItemIds
) {}


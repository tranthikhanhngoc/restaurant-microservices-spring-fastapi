package com.example.order_service.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Response cho một item trong giỏ hàng
 */
public record CartItemResponse(
    String menuItemId,
    String name,
    String image,
    BigDecimal unitPrice,
    int quantity,
    BigDecimal subtotal,
    LocalDateTime addedAt
) {}

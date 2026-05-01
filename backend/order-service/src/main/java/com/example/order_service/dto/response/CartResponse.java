package com.example.order_service.dto.response;

import java.math.BigDecimal;
import java.util.List;

/**
 * Response cho giỏ hàng cá nhân
 */
public record CartResponse(
    String cartId,
    List<CartItemResponse> items,
    BigDecimal subtotal,
    int totalItems
) {}

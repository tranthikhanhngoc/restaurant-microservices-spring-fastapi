package com.example.order_service.dto.response;

import com.example.order_service.entity.enums.ItemStatus;

import java.math.BigDecimal;

/**
 * Response cho một món ăn trong đơn hàng
 * Dùng cho DELIVERY/TAKEAWAY (flat list)
 * DINE_IN dùng OrderRound (nested) thay thế
 */
public record OrderItemResponse(
    String menuItemId,
    String name,
    BigDecimal unitPrice,
    int quantity,
    BigDecimal subtotal,
    String note,
    ItemStatus itemStatus
) {}

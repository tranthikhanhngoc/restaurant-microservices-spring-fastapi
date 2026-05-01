package com.example.order_service.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request dành riêng cho Lễ tân (Receptionist) tạo đơn Takeaway (Mang đi).
 *
 * Luồng: Lễ tân chọn món → POST /api/orders/takeaway/staff
 * → Đơn tự động CONFIRMED_BY_RECEPTION → Lễ tân gọi API thanh toán ngay.
 */
public record CreateTakeawayOrderRequest(

        @NotBlank(message = "Staff ID is required")
        String staffId,

        String staffName,

        // Thông tin khách (tuỳ chọn — khách vãng lai không bắt buộc có tài khoản)
        String customerId,
        String customerName,
        String customerPhone,

        @NotNull(message = "Items are required")
        @Size(min = 1, message = "At least one item is required")
        @Valid
        List<AddToCartRequest> items,

        String note

) {}

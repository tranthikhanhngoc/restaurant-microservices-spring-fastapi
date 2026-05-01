package com.example.order_service.dto.response;

import java.math.BigDecimal;

/**
 * Response cho thông tin giao hàng
 */
public record DeliveryInfoResponse(
    String recipientName,
    String phoneNumber,
    String address,
    String ward,
    String district,
    String city,
    Double latitude,
    Double longitude,
    BigDecimal shippingFee,
    String note
) {}

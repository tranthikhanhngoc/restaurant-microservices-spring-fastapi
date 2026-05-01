package com.example.order_service.dto.request;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

/**
 * Thông tin giao hàng trong request
 */
public record DeliveryInfoRequest(
    @NotBlank(message = "Recipient name is required")
    String recipientName,
    
    @NotBlank(message = "Phone number is required")
    String phoneNumber,
    
    @NotBlank(message = "Address is required")
    String address,
    
    String ward,
    
    String district,
    
    String city,
    
    Double latitude,
    
    Double longitude,
    
    BigDecimal shippingFee,
    
    String note
) {}

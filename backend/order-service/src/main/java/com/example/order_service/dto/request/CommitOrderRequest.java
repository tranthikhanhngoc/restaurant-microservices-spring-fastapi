package com.example.order_service.dto.request;

import com.example.order_service.entity.enums.OrderType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * Request để commit đơn hàng từ giỏ hàng
 */
public record CommitOrderRequest(
    @NotNull(message = "Order type is required")
    OrderType orderType,
    
    String tableId,  // Required for DINE_IN
    
    String customerId,
    
    String customerName,

    String serverId,
    
    String serverName,
    
    @Valid
    DeliveryInfoRequest deliveryInfo,  // Required for DELIVERY
    
    String note,  // Ghi chú chung cho đơn
    
    String discountCode,  // Mã giảm giá (optional)
    
    // Geofencing validation
    Double currentLatitude,
    Double currentLongitude,
    
    // Optional: Only commit these specific items from the cart. If null/empty, commits the entire cart.
    java.util.List<String> selectedMenuItemIds,
    
    // Optional: Amount from user's wallet applied to this order
    Double walletAmountUsed
) {}

package com.example.order_service.dto.request;

import com.example.order_service.entity.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;

/**
 * Request để cập nhật trạng thái đơn hàng
 */
public record UpdateOrderStatusRequest(
    @NotNull(message = "Status is required")
    OrderStatus status,
    
    String staffId,
    
    String staffName,
    
    String note  // Lý do thay đổi trạng thái
) {}

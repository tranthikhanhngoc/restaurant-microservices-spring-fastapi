package com.example.order_service.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request cho Staff đặt hộ khách
 */
public record CreateStaffOrderRequest(
    @NotBlank(message = "Table ID is required")
    String tableId,
    
    @NotBlank(message = "Staff ID is required")
    String staffId,
    
    String staffName,
    
    @NotNull(message = "Items are required")
    @Size(min = 1, message = "At least one item is required")
    @Valid
    List<AddToCartRequest> items,
    
    String note,  // Ghi chú chung
    
    String customerId,  // Optional - nếu khách có tài khoản
    
    String customerName  // Tên khách (optional)
) {}

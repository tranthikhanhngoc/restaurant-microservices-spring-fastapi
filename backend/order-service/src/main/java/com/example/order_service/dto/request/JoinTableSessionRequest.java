package com.example.order_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request để tham gia Table Session (với PIN)
 */
public record JoinTableSessionRequest(
    @NotBlank(message = "Table ID is required")
    String tableId,
    
    @NotBlank(message = "User ID is required")
    String userId,
    
    String userName,
    
    @NotBlank(message = "PIN is required")
    @Size(min = 4, max = 4, message = "PIN must be exactly 4 digits")
    String pin
) {}

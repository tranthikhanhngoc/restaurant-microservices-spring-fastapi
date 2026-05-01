package com.example.order_service.dto.request;

import jakarta.validation.constraints.NotBlank;

/**
 * Request để tạo Table Session mới (trở thành Host)
 */
public record CreateTableSessionRequest(
    @NotBlank(message = "Table ID is required")
    String tableId,
    
    @NotBlank(message = "User ID is required")
    String userId,
    
    String userName,
    
    String qrToken  // Token từ QR code để verify (optional cho bảo mật cao)
) {}

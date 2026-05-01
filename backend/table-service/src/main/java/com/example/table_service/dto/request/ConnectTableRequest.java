package com.example.table_service.dto.request;

import jakarta.validation.constraints.NotBlank;

/**
 * Request body cho endpoint kết nối bàn qua QR.
 * Khách hàng gửi token từ QR code để xác thực và kết nối với bàn.
 */
public record ConnectTableRequest(

    @NotBlank(message = "QR code token không được để trống")
    String qrCodeToken,

    // Thêm customerId và customerName để định danh người kết nối
    String customerId,
    String customerName
) {}

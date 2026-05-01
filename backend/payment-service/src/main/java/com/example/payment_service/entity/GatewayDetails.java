package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Embedded document - Chi tiết thanh toán online
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GatewayDetails {
    private String transactionId;   // ID từ phía cổng thanh toán
    private String paymentUrl;      // URL để khách nhấn vào trả tiền
    private String qrCodeData;      // Dữ liệu VietQR để in lên hóa đơn
    private String responseRaw;     // Toàn bộ log phản hồi từ Gateway
}

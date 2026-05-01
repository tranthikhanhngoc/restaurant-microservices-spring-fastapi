package com.example.payment_service.strategy.impl;

import com.example.payment_service.config.SepayConfig;
import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.strategy.PaymentStrategy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

// Chiến lược thanh toán SePay.
// Tạo mã QR thanh toán ngân hàng qua SePay.
@Component
@RequiredArgsConstructor
@Slf4j
public class SepayPaymentStrategy implements PaymentStrategy {

    private final SepayConfig sepayConfig;

    @Override
    public PaymentResponse processPayment(PaymentRequest request) {
        try {
            // Tạo URL mã QR SePay
            // Format: https://qr.sepay.vn/img?bank=MB&acc=0123456789&template=compact&amount=100000&des=bikhung
            // description phải có format "DH" + orderId để webhook xử lý chính xác
            String description = "DH" + request.getOrderId();
            long amountInVnd = Math.round(request.getAmount());
            
            String qrUrl = String.format(
                "%s?acc=%s&bank=%s&amount=%d&des=%s",
                sepayConfig.getQrBaseUrl(),
                sepayConfig.getAccountNo(),
                sepayConfig.getBankCode(),
                amountInVnd,
                description
            );

            log.info("Đã tạo URL QR SePay: {}", qrUrl);

            return PaymentResponse.builder()
                    .status("CREATED")
                    .message("Quét mã QR để thanh toán qua SePay")
                    .paymentUrl(qrUrl)
                    .orderId(request.getOrderId())
                    .transactionId("SEPAY_" + request.getOrderId() + "_" + System.currentTimeMillis())
                    .build();

        } catch (Exception e) {
            log.error("Lỗi khi tạo QR SePay", e);
            return PaymentResponse.builder()
                    .status("ERROR")
                    .message("Lỗi tạo QR SePay: " + e.getMessage())
                    .orderId(request.getOrderId())
                    .build();
        }
    }

    @Override
    public String getPaymentMethod() {
        return "SEPAY";
    }
}

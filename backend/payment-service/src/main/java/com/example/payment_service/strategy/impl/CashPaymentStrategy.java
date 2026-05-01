package com.example.payment_service.strategy.impl;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.strategy.PaymentStrategy;
import org.springframework.stereotype.Component;

// Xử lý thanh toán 100% bằng tiền mặt tại quầy
@Component
public class CashPaymentStrategy implements PaymentStrategy {

    @Override
    public PaymentResponse processPayment(PaymentRequest request) {
        // Giao dịch tiền mặt thu trực tiếp tại quầy, trạng thái sẽ là SUCCESS ngay lập tức
        return PaymentResponse.builder()
                .status("SUCCESS")
                .message("Thanh toán tiền mặt thành công tại quầy")
                .paymentUrl(null)
                .orderId(request.getOrderId())
                .transactionId(generateTransactionId(request.getOrderId()))
                .build();
    }

    @Override
    public String getPaymentMethod() {
        return "CASH";
    }
    
    private String generateTransactionId(String orderId) {
        return "CASH_" + orderId + "_" + System.currentTimeMillis();
    }
}

package com.example.payment_service.strategy.impl;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.strategy.PaymentStrategy;
import org.springframework.stereotype.Component;

// COD: Tạo một bản ghi với trạng thái PENDING, không cần URL chuyển hướng
@Component
public class CodPaymentStrategy implements PaymentStrategy {

    @Override
    public PaymentResponse processPayment(PaymentRequest request) {
        // Tạo một bản ghi với trạng thái PENDING, không cần URL chuyển hướng
        return PaymentResponse.builder()
                .status("PENDING")
                .message("Đơn hàng đã được tạo, vui lòng thanh toán khi nhận hàng (COD)")
                .paymentUrl(null)
                .orderId(request.getOrderId())
                .transactionId(generateTransactionId(request.getOrderId()))
                .build();
    }

    @Override
    public String getPaymentMethod() {
        return "COD";
    }
    
    private String generateTransactionId(String orderId) {
        return "COD_" + orderId + "_" + System.currentTimeMillis();
    }
}

package com.example.payment_service.strategy.impl;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.strategy.PaymentStrategy;
import org.springframework.stereotype.Component;

// Xử lý thanh toán 100% qua Ví
@Component
public class WalletPaymentStrategy implements PaymentStrategy {

    @Override
    public PaymentResponse processPayment(PaymentRequest request) {
        // Ví được trừ từ số dư khách hàng, trạng thái sẽ là SUCCESS ngay lập tức
        return PaymentResponse.builder()
                .status("SUCCESS")
                .message("Thanh toán thành công từ số dư Ví")
                .paymentUrl(null)
                .orderId(request.getOrderId())
                .transactionId(generateTransactionId(request.getOrderId()))
                .build();
    }

    @Override
    public String getPaymentMethod() {
        return "WALLET";
    }
    
    private String generateTransactionId(String orderId) {
        return "WALLET_" + orderId + "_" + System.currentTimeMillis();
    }
}

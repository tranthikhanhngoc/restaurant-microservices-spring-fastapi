package com.example.payment_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRequest {
    
    @NotBlank(message = "Order ID is required")
    private String orderId;
    
    private String userId;
    
    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be positive")
    private Double amount;
    
    @NotBlank(message = "Payment method is required")
    private String method; // COD, VNPAY, SEPAY
    
    private String description;
    
    private String customerName;
    
    private String customerEmail;
    
    private String customerPhone;
    
    private Double walletAmountUsed;
    
    private Double orderAmount;     // Tiền đơn hàng (tiền món)
    private Double shippingFee;     // Phí vận chuyển
}

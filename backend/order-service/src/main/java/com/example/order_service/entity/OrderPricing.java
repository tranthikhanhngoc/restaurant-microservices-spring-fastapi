package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Thông tin giá tiền (Embedded trong Order)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderPricing {
    private BigDecimal subtotal;      // Tổng tiền món
    private BigDecimal taxFee;        // Thuế (VD: 10%)
    private BigDecimal walletDeduction; // Tổng trừ ví
    private BigDecimal tipAmount;     // Tiền tip (Bồi bàn)
    private BigDecimal totalAmount;   // Tổng thanh toán (sau phí ship, giảm giá, trừ ví...)
}

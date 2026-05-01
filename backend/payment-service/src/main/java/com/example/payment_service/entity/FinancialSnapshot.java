package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Embedded document - Dữ liệu tài chính snapshot cho Invoice
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FinancialSnapshot {
    private BigDecimal subtotal;     // Tổng tiền hàng
    private BigDecimal discount;     // Tiền giảm giá
    private Double vatRate;          // Mức thuế áp dụng
    private BigDecimal vatAmount;    // Tiền thuế
    private BigDecimal totalDue;     // Tổng tiền cuối cùng
}

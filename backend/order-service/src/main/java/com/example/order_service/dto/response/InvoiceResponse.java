package com.example.order_service.dto.response;

import com.example.order_service.entity.Invoice;
import com.example.order_service.entity.InvoiceItem;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.entity.enums.ItemStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * DTO trả về phía client khi xuất / lấy hóa đơn.
 * Dữ liệu được tổng hợp từ Invoice (tracking) + Order (nội dung).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceResponse {

    // ── Định danh ──────────────────────────────────────────────
    private String id;
    private String invoiceNumber;
    private String orderId;
    private String orderCode;

    // ── Khách hàng (từ Order) ──────────────────────────────────
    private String customerId;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;

    // ── Thanh toán (từ Order) ──────────────────────────────────
    private String paymentMethod;
    private String paymentStatus;
    private BigDecimal codAmount;

    // ── Items (từ Order.orderRounds) ───────────────────────────
    private List<InvoiceItem> items;

    // ── Tổng tiền (từ Order.pricing) ──────────────────────────
    private BigDecimal subtotal;
    private BigDecimal shippingFee;
    private BigDecimal tax;
    private BigDecimal tipAmount;
    private BigDecimal walletDeduction;
    private BigDecimal totalAmount;

    private String note;

    // ── Tracking in (từ Invoice) ───────────────────────────────
    private boolean isPrinted;
    private int printCount;
    private LocalDateTime lastPrintedAt;
    private LocalDateTime issuedAt;

    // ───────────────────────────────────────────────────────────

    /**
     * Tổng hợp Invoice + Order → InvoiceResponse
     */
    public static InvoiceResponse fromEntityAndOrder(Invoice inv, Order order) {

        // 1. Items từ các lượt gọi món (bỏ CANCELLED)
        List<InvoiceItem> items = (order.getOrderRounds() == null
                ? Collections.<com.example.order_service.entity.OrderRound>emptyList()
                : order.getOrderRounds())
                .stream()
                .flatMap(r -> r.getItems().stream())
                .filter(i -> i.getItemStatus() != ItemStatus.CANCELLED)
                .map(InvoiceResponse::toInvoiceItem)
                .collect(Collectors.toList());

        // 2. Giá
        BigDecimal subtotal     = order.getPricing() != null && order.getPricing().getSubtotal() != null
                ? order.getPricing().getSubtotal() : BigDecimal.ZERO;
        BigDecimal totalAmount  = order.getPricing() != null && order.getPricing().getTotalAmount() != null
                ? order.getPricing().getTotalAmount() : BigDecimal.ZERO;
        BigDecimal shippingFee  = BigDecimal.ZERO;
        String deliveryAddress  = null;
        if (order.getShippingDetails() != null) {
            shippingFee    = order.getShippingDetails().getShippingFee() != null
                    ? order.getShippingDetails().getShippingFee() : BigDecimal.ZERO;
            deliveryAddress = order.getShippingDetails().getDeliveryAddress();
        }

        // 3. COD
        String paymentMethodStr = order.getPaymentMethod() != null ? order.getPaymentMethod().name() : null;
        BigDecimal codAmount    = "COD".equals(paymentMethodStr) ? totalAmount : BigDecimal.ZERO;

        // 4. Khách
        String customerName  = order.getCustomer() != null ? order.getCustomer().getName()   : null;
        String customerPhone = order.getCustomer() != null ? order.getCustomer().getPhone()  : null;
        String customerId    = order.getCustomer() != null ? order.getCustomer().getUserId() : null;

        return InvoiceResponse.builder()
                .id(inv.getId())
                .invoiceNumber(inv.getInvoiceNumber())
                .orderId(inv.getOrderId())
                .orderCode(order.getOrderCode())
                .customerId(customerId)
                .customerName(customerName)
                .customerPhone(customerPhone)
                .deliveryAddress(deliveryAddress)
                .paymentMethod(paymentMethodStr)
                .paymentStatus(order.getPaymentStatus() != null ? order.getPaymentStatus().name() : null)
                .codAmount(codAmount)
                .items(items)
                .subtotal(subtotal)
                .shippingFee(shippingFee)
                .tax(order.getPricing() != null && order.getPricing().getTaxFee() != null ? order.getPricing().getTaxFee() : BigDecimal.ZERO)
                .tipAmount(order.getPricing() != null && order.getPricing().getTipAmount() != null ? order.getPricing().getTipAmount() : BigDecimal.ZERO)
                .walletDeduction(order.getPricing() != null && order.getPricing().getWalletDeduction() != null ? order.getPricing().getWalletDeduction() : BigDecimal.ZERO)
                .totalAmount(totalAmount)
                .note(order.getNote())
                .isPrinted(inv.isPrinted())
                .printCount(inv.getPrintCount())
                .lastPrintedAt(inv.getLastPrintedAt())
                .issuedAt(inv.getIssuedAt())
                .build();
    }

    private static InvoiceItem toInvoiceItem(OrderItem oi) {
        BigDecimal unitPrice = oi.getUnitPrice() != null ? oi.getUnitPrice() : BigDecimal.ZERO;
        return InvoiceItem.builder()
                .name(oi.getName())
                .quantity(oi.getQuantity())
                .unitPrice(unitPrice)
                .subtotal(unitPrice.multiply(BigDecimal.valueOf(oi.getQuantity())))
                .build();
    }
}

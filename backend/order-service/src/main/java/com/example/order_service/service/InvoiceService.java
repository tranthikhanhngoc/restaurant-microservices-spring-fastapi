package com.example.order_service.service;

import com.example.order_service.dto.response.InvoiceResponse;
import com.example.order_service.entity.Invoice;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.enums.OrderStatus;
import com.example.order_service.exception.BadRequestException;
import com.example.order_service.exception.ResourceNotFoundException;
import com.example.order_service.repository.InvoiceRepository;
import com.example.order_service.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Service quản lý xuất / in hóa đơn.
 *
 * Invoice entity chỉ lưu: orderId, invoiceNumber, tracking (isPrinted, printCount, lastPrintedAt).
 * Mọi dữ liệu hiển thị (khách, items, tiền) được join từ Order khi build InvoiceResponse.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class InvoiceService {

    /** Trạng thái đơn được phép xuất hóa đơn */
    private static final Set<OrderStatus> ALLOWED_STATUSES = Set.of(
            OrderStatus.DELIVERED,
            OrderStatus.COMPLETED,
            OrderStatus.CLOSED,
            OrderStatus.PAID
    );

    private final InvoiceRepository invoiceRepository;
    private final OrderRepository   orderRepository;

    // ══════════════════════════════════════════════════════
    // PUBLIC API
    // ══════════════════════════════════════════════════════

    /**
     * Tạo mới hoặc cập nhật invoice khi khách nhấn "In hóa đơn".
     *   - Lần đầu: tạo invoice mới (printCount = 1)
     *   - Lần sau:  tăng printCount, cập nhật lastPrintedAt
     */
    public InvoiceResponse generateOrUpdate(String orderId) {
        Order order = fetchOrder(orderId);

        if (!ALLOWED_STATUSES.contains(order.getOrderStatus())) {
            throw new BadRequestException(
                    "Không thể xuất hóa đơn: đơn hàng chưa hoàn tất (trạng thái hiện tại: "
                    + order.getOrderStatus()
                    + "). Hóa đơn chỉ khả dụng sau khi đơn đã DELIVERED / COMPLETED / CLOSED / PAID.");
        }

        Invoice invoice = invoiceRepository.findByOrderId(orderId)
                .orElseGet(() -> Invoice.builder()
                        .invoiceNumber(generateInvoiceNumber())
                        .orderId(orderId)
                        .isPrinted(false)
                        .printCount(0)
                        .build());

        // Tăng print count
        invoice.setPrinted(true);
        invoice.setPrintCount(invoice.getPrintCount() + 1);
        invoice.setLastPrintedAt(LocalDateTime.now());

        invoice = invoiceRepository.save(invoice);
        log.info("🖨️ Invoice {} printed (count={}) for order {}",
                invoice.getInvoiceNumber(), invoice.getPrintCount(), orderId);

        return InvoiceResponse.fromEntityAndOrder(invoice, order);
    }

    /** Lấy invoice đã có (không tăng printCount) */
    public InvoiceResponse getByOrderId(String orderId) {
        Invoice invoice = invoiceRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "orderId", orderId));
        Order order = fetchOrder(orderId);
        return InvoiceResponse.fromEntityAndOrder(invoice, order);
    }

    /**
     * Lấy danh sách hóa đơn của một khách.
     * Vì Invoice không lưu customerId, query theo các orderId của khách.
     */
    public List<InvoiceResponse> getByCustomerId(String customerId) {
        // Lấy tất cả orderId của customer
        List<String> orderIds = orderRepository.findByCustomerUserId(customerId)
                .stream()
                .map(Order::getId)
                .collect(Collectors.toList());

        if (orderIds.isEmpty()) return List.of();

        // Lấy invoices có trong danh sách đó
        List<Invoice> invoices = invoiceRepository.findByOrderIdIn(orderIds);
        if (invoices.isEmpty()) return List.of();

        // Join Order cho từng invoice
        return invoices.stream().map(inv -> {
            try {
                Order order = fetchOrder(inv.getOrderId());
                return InvoiceResponse.fromEntityAndOrder(inv, order);
            } catch (Exception e) {
                log.warn("Không tìm thấy Order {} cho Invoice {}", inv.getOrderId(), inv.getId());
                return null;
            }
        }).filter(r -> r != null).collect(Collectors.toList());
    }

    // ══════════════════════════════════════════════════════
    // PRIVATE HELPERS
    // ══════════════════════════════════════════════════════

    private Order fetchOrder(String orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));
    }

    /** Tự sinh số hóa đơn: INV-yyyyMMdd-XXXX */
    private String generateInvoiceNumber() {
        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        int rand    = 1000 + new Random().nextInt(9000);
        return "INV-" + date + "-" + rand;
    }
}

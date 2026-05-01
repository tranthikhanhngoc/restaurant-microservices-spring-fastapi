package com.example.shipping_service.kafka;

import com.example.shipping_service.event.PaymentSuccessEvent;
import com.example.shipping_service.repository.ShipmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Set;

/**
 * Kafka Consumer - Lắng nghe payment-events từ Payment Service
 *
 * Logic phân biệt rõ ràng:
 * - VNPAY / SEPAY / WALLET: thanh toán online → paymentMethod = "PREPAID", codAmount = 0
 *   (Shipper KHÔNG cần thu tiền)
 * - COD: khách trả tiền mặt cho shipper → KHÔNG thay đổi paymentMethod
 *   (Shipper VẪN thu tiền như bình thường)
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class PaymentEventConsumer {

    // Các phương thức thanh toán online — shipper KHÔNG thu tiền mặt
    private static final Set<String> ONLINE_PAYMENT_METHODS = Set.of(
            "VNPAY", "SEPAY", "WALLET", "MOMO", "ZALOPAY"
    );

    private final ShipmentRepository shipmentRepository;

    @KafkaListener(
        topics = "payment-events",
        groupId = "shipping-service-payment-group",
        containerFactory = "paymentEventKafkaListenerContainerFactory"
    )
    public void handlePaymentSuccess(PaymentSuccessEvent event) {
        if (event.getOrderId() == null || event.getOrderId().isBlank()) {
            log.warn("⚠️ PaymentSuccessEvent has no orderId — skipping");
            return;
        }

        String method = event.getMethod() != null ? event.getMethod().toUpperCase() : "UNKNOWN";
        log.info("📥 Received PaymentSuccessEvent for order: {} method={} amount={}",
                event.getOrderId(), method, event.getAmount());

        // COD: payment service có thể bắn event khi shipper xác nhận đã thu tiền
        // → KHÔNG cập nhật paymentMethod (shipper đã thu rồi, giữ nguyên COD)
        if ("COD".equals(method)) {
            log.info("ℹ️ COD payment confirmed for order {} — no shipment update needed (shipper collected cash)",
                    event.getOrderId());
            return;
        }

        // Online payment (VNPAY, SEPAY, WALLET...): khách đã thanh toán online
        // → Set PREPAID, codAmount = 0 (shipper KHÔNG cần thu tiền)
        if (ONLINE_PAYMENT_METHODS.contains(method)) {
            try {
                shipmentRepository.findByOrderId(event.getOrderId()).ifPresent(shipment -> {
                    shipment.setPaymentMethod("PREPAID");
                    shipment.setCodAmount(BigDecimal.ZERO);
                    shipmentRepository.save(shipment);
                    log.info("✅ Shipment {} updated: paymentMethod=PREPAID, codAmount=0 (method={}, orderId={})",
                            shipment.getId(), method, event.getOrderId());
                });
            } catch (Exception e) {
                log.error("❌ Failed to update shipment payment for order {}: {}",
                        event.getOrderId(), e.getMessage(), e);
            }
        } else {
            log.warn("⚠️ Unknown payment method '{}' for order {} — skipping shipment update",
                    method, event.getOrderId());
        }
    }
}

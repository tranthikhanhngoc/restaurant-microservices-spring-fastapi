package com.example.order_service.listener;

import com.example.order_service.event.PaymentSuccessEvent;
import com.example.order_service.service.OrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * Kafka Listener lắng nghe topic "payment-events".
 * Khi payment-service xác nhận thanh toán thành công,
 * listener này sẽ cập nhật payment_status của Order thành PAID.
 *
 * Flow:
 *   payment-service → Kafka("payment-events") → onPaymentSuccess() → order.payment_status = PAID
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentKafkaListener {

    private final OrderService orderService;

    @KafkaListener(
            topics = "payment-events",
            groupId = "order-service-group",
            containerFactory = "paymentEventListenerFactory"
    )
    public void onPaymentSuccess(PaymentSuccessEvent event) {
        log.info("📥 Received PaymentSuccessEvent: orderId={}, paymentId={}, method={}, amount={}",
                event.getOrderId(), event.getPaymentId(), event.getMethod(), event.getAmount());

        if (event.getOrderId() == null || event.getOrderId().isBlank()) {
            log.warn("⚠️ PaymentSuccessEvent has no orderId — skipping");
            return;
        }

        try {
            orderService.markAsPaid(event.getOrderId(), event.getPaymentId(), event.getMethod());
            log.info("✅ Order {} marked as PAID (paymentId={}, method={})", event.getOrderId(), event.getPaymentId(), event.getMethod());
        } catch (Exception e) {
            log.error("❌ Failed to mark order {} as PAID: {}", event.getOrderId(), e.getMessage(), e);
        }
    }
}

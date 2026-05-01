package com.example.order_service.kafka;

import com.example.order_service.event.PaymentSuccessEvent;
import com.example.order_service.service.OrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

/**
 * Kafka Consumer - Lắng nghe event PAYMENT_SUCCESS từ Payment Service
 * 
 * Theo phantich.md:
 * - Topic: payment-events
 * - Hành động: Chuyển trạng thái Order sang PAID/ACCEPTED
 * - Báo Lễ tân in hóa đơn
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class PaymentEventConsumer {

    private final OrderService orderService;

    /**
     * Lắng nghe event thanh toán thành công từ Payment Service
     * Tự động đánh dấu đơn hàng đã thanh toán
     */
    @KafkaListener(
            topics = "payment-events",
            groupId = "order-service-group",
            containerFactory = "paymentEventListenerFactory"
    )
    public void handlePaymentSuccess(PaymentSuccessEvent event) {
        log.info("📥 Received PAYMENT_SUCCESS event: orderId={}, method={}, amount={}",
                event.getOrderId(), event.getMethod(), event.getAmount());

        try {
            orderService.markAsPaid(event.getOrderId(), event.getPaymentId(), event.getMethod());
            log.info("✅ Order {} marked as paid successfully, method: {}", event.getOrderId(), event.getMethod());
        } catch (Exception e) {
            log.error("❌ Failed to process payment success for order {}: {}",
                    event.getOrderId(), e.getMessage(), e);
            // Không throw exception → Kafka sẽ không retry
            // Trong production nên dùng Dead Letter Topic (DLT)
        }
    }
}

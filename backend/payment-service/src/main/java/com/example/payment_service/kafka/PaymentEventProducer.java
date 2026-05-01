package com.example.payment_service.kafka;

import com.example.payment_service.entity.Payment;
import com.example.payment_service.event.PaymentSuccessEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
@Slf4j
@RequiredArgsConstructor
public class PaymentEventProducer {

    private static final String PAYMENT_EVENTS_TOPIC = "payment-events";

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishPaymentSuccess(Payment payment) {
        PaymentSuccessEvent event = PaymentSuccessEvent.builder()
                .orderId(payment.getOrderId())
                .paymentId(payment.getId())
                .amount(BigDecimal.valueOf(payment.getAmount()))
                .method(payment.getMethod() != null ? payment.getMethod().name() : null)
                .transactionId(payment.getGatewayDetails() != null ? payment.getGatewayDetails().getTransactionId() : null)
                .paidAt(LocalDateTime.now())
                .build();

        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                kafkaTemplate.send(PAYMENT_EVENTS_TOPIC, payment.getOrderId(), event);
                log.info("📤 Published PAYMENT_SUCCESS event ASYNC: orderId={}, method={}, amount={}",
                        payment.getOrderId(), 
                        payment.getMethod() != null ? payment.getMethod() : "UNKNOWN", 
                        payment.getAmount());
            } catch (Exception e) {
                log.error("❌ Error publishing PAYMENT_SUCCESS event for orderId={}: {}", 
                        payment.getOrderId(), e.getMessage());
            }
        });
    }
}

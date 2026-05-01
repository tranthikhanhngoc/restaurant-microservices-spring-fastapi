package com.example.payment_service.kafka;

import com.example.payment_service.dto.event.OrderCancelledEvent;
import com.example.payment_service.entity.Payment;
import com.example.payment_service.entity.enums.PaymentStatusEnum;
import com.example.payment_service.service.PaymentService;
import com.example.payment_service.service.WalletService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Kafka Consumer to listen to events from Order Service
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class OrderEventConsumer {

    private final ObjectMapper objectMapper;
    private final PaymentService paymentService;
    private final WalletService walletService;

    @KafkaListener(topics = "order_cancelled", groupId = "payment-group")
    public void consumeOrderCancelledEvent(String message) {
        try {
            OrderCancelledEvent event = objectMapper.readValue(message, OrderCancelledEvent.class);
            log.info("📥 Received order_cancelled event: {}", event.getOrderId());

            // 1. Find the payment associated with this order
            Optional<Payment> paymentOpt = paymentService.findByOrderId(event.getOrderId());
            if (paymentOpt.isPresent()) {
                Payment payment = paymentOpt.get();
                
                // 2. Refund to wallet
                // Hoàn lại TẤT CẢ số tiền khách đã thanh toán (kể cả thanh toán qua VNPay/Tiền mặt) vào Ví Nội Bộ.
                if (event.getRefundAmount() != null && event.getRefundAmount() > 0) {
                    String userIdToRefund = payment.getUserId() != null ? payment.getUserId() : event.getUserId();
                    if (userIdToRefund != null) {
                        try {
                            boolean alreadyRefunded = walletService.getTransactions(userIdToRefund).stream()
                                    .anyMatch(tx -> event.getOrderId().equals(tx.getReferenceId()) && tx.getDescription() != null && tx.getDescription().startsWith("Hoàn tiền"));
                            if (!alreadyRefunded) {
                                log.info("Refunding {} to wallet of user {} for cancelled order {}", 
                                        event.getRefundAmount(), userIdToRefund, event.getOrderId());
                                walletService.addBalance(userIdToRefund, event.getRefundAmount(), 
                                        event.getOrderId(), "Hoàn tiền ví do đơn hàng bị hủy: " + event.getOrderId());
                            } else {
                                log.info("Refund already processed for order {}", event.getOrderId());
                            }
                        } catch (Exception e) {
                            log.error("Failed to refund wallet for order {}: {}", event.getOrderId(), e.getMessage());
                        }
                    }
                }
                
                // 3. Mark payment as CANCELLED/REFUNDED if it was pending
                if (payment.getStatus() == PaymentStatusEnum.PENDING) {
                    paymentService.updatePaymentByOrderId(event.getOrderId(), "REFUNDED");
                }
            } else {
                log.warn("Payment record not found for cancelled order: {}", event.getOrderId());
            }

        } catch (Exception e) {
            log.error("Error processing order_cancelled event: {}", e.getMessage(), e);
        }
    }
}

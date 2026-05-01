package com.example.order_service.scheduler;

import com.example.order_service.entity.Order;
import com.example.order_service.entity.enums.OrderStatus;
import com.example.order_service.kafka.OrderEventProducer;
import com.example.order_service.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Scheduler tự động chuyển đơn DELIVERED → COMPLETED sau 2 ngày.
 * Nếu khách không bấm xác nhận nhận hàng trong 2 ngày,
 * hệ thống sẽ tự động hoàn tất đơn.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OrderAutoCompleteScheduler {

    private final OrderRepository orderRepository;
    private final OrderEventProducer orderEventProducer;

    /**
     * Chạy mỗi giờ (cron: 0 0 * * * *)
     * Tìm các đơn DELIVERED có updatedAt < now - 2 ngày → chuyển COMPLETED
     */
    @Scheduled(cron = "0 0 * * * *")
    public void autoCompleteDeliveredOrders() {
        LocalDateTime twoDaysAgo = LocalDateTime.now().minusDays(2);
        List<Order> expiredOrders = orderRepository
                .findByOrderStatusAndUpdatedAtBefore(OrderStatus.DELIVERED, twoDaysAgo);

        if (expiredOrders.isEmpty()) return;

        log.info("⏰ Auto-complete scheduler: found {} DELIVERED orders older than 2 days", expiredOrders.size());

        for (Order order : expiredOrders) {
            try {
                order.setOrderStatus(OrderStatus.COMPLETED);
                orderRepository.save(order);

                // Cộng điểm loyalty
                if (orderEventProducer != null) {
                    orderEventProducer.publishOrderPaid(order);
                }

                log.info("✅ Auto-completed order {} (delivered at {})",
                        order.getOrderCode(), order.getUpdatedAt());
            } catch (Exception e) {
                log.error("❌ Failed to auto-complete order {}: {}",
                        order.getOrderCode(), e.getMessage());
            }
        }
    }
}

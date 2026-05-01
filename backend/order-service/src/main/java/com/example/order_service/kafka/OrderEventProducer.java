package com.example.order_service.kafka;

import com.example.order_service.entity.Order;
import com.example.order_service.event.OrderCancelledEvent;
import com.example.order_service.event.OrderCompletedEvent;
import com.example.order_service.event.OrderCreatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Kafka Producer - Publish events cho các service khác
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class OrderEventProducer {

    private static final String ORDER_EVENTS_TOPIC = "order-events";

    private final KafkaTemplate<String, Object> kafkaTemplate;

    /**
     * Publish event khi Order được tạo
     */
    public void publishOrderCreated(Order order) {
        OrderCreatedEvent event = OrderCreatedEvent.builder()
                .orderId(order.getId())
                .orderCode(order.getOrderCode())
                .orderType(order.getOrderType().name())
                .source(order.getSource() != null ? order.getSource().name() : null)
                .customerId(order.getCustomer() != null ? order.getCustomer().getUserId() : null)
                .customerName(order.getCustomer() != null ? order.getCustomer().getName() : null)
                .customerPhone(order.getCustomer() != null ? order.getCustomer().getPhone() : null)
                .deliveryAddress(
                        order.getShippingDetails() != null ? order.getShippingDetails().getDeliveryAddress() : null)
                .shippingFee(order.getShippingDetails() != null ? order.getShippingDetails().getShippingFee() : null)
                .subtotal(order.getPricing() != null ? order.getPricing().getSubtotal() : null)
                .totalAmount(order.getPricing() != null ? order.getPricing().getTotalAmount() : null)
                .paymentStatus(order.getPaymentStatus() != null ? order.getPaymentStatus().name() : "UNPAID")
                .paymentMethod(order.getPaymentMethod() != null ? order.getPaymentMethod().name() : null)
                .createdAt(LocalDateTime.now())
                .build();

        kafkaTemplate.send(ORDER_EVENTS_TOPIC, order.getId(), event);
        log.info("📤 Published ORDER_CREATED event: {} (type: {})",
                order.getOrderCode(), order.getOrderType());
    }

    /**
     * Publish event khi Order hoàn thành
     */
    public void publishOrderCompleted(Order order) {
        OrderCompletedEvent event = OrderCompletedEvent.builder()
                .orderId(order.getId())
                .orderCode(order.getOrderCode())
                .orderType(order.getOrderType().name())
                .tableId(order.getRestaurantDetails() != null ? order.getRestaurantDetails().getTableId() : null)
                .customerId(order.getCustomer() != null ? order.getCustomer().getUserId() : null)
                .completedAt(LocalDateTime.now())
                .build();

        kafkaTemplate.send(ORDER_EVENTS_TOPIC, order.getId(), event);
        log.info("📤 Published ORDER_COMPLETED event: {} (type: {})",
                order.getOrderCode(), order.getOrderType());
    }

    /**
     * Publish event khi Order được thanh toán thành công (để cộng dồn totalSpent
     * bên auth-service)
     */
    public void publishOrderPaid(Order order) {
        if (order.getCustomer() == null || order.getCustomer().getUserId() == null) {
            log.info("ℹ️ Order {} paid, but no Customer associated (Guest). Skipping order_paid event.", order.getId());
            return;
        }
        com.example.order_service.event.OrderPaidEvent event = com.example.order_service.event.OrderPaidEvent.builder()
                .orderId(order.getId())
                .userId(order.getCustomer().getUserId())
                .totalAmount(order.getPricing() != null && order.getPricing().getTotalAmount() != null
                        ? order.getPricing().getTotalAmount().doubleValue()
                        : 0.0)
                .paidAt(LocalDateTime.now())
                .build();

        kafkaTemplate.send("order_paid", order.getId(), event);
        log.info("📤 Published order_paid event for user {}, amount {}", event.getUserId(), event.getTotalAmount());
    }

    /**
     * Publish event khi đơn hàng đã thanh toán bị hủy → payment-service hoàn tiền vào ví
     */
    public void publishOrderCancelled(Order order, Double refundAmount) {
        if (order.getCustomer() == null || order.getCustomer().getUserId() == null) {
            log.info("ℹ️ Order {} cancelled, but no Customer associated (Guest). Skipping refund event.", order.getId());
            return;
        }
        OrderCancelledEvent event = OrderCancelledEvent.builder()
                .orderId(order.getId())
                .orderCode(order.getOrderCode())
                .userId(order.getCustomer().getUserId())
                .refundAmount(refundAmount)
                .cancelledAt(LocalDateTime.now())
                .build();

        kafkaTemplate.send("order_cancelled", order.getId(), event);
        log.info("📤 Published order_cancelled event for user {}, refund amount {}", event.getUserId(), event.getRefundAmount());
    }

    /**
     * Publish event sang notification-service
     */
    public void publishNotificationOrderCreated(Order order) {
        String customerName = order.getCustomer() != null ? order.getCustomer().getName() : "Khách ẩn danh";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_CREATED")
                .targetRole("RECEPTIONIST")
                .targetId(order.getId())
                .title("Đơn đặt món mới " + order.getOrderCode())
                .message("Đơn đặt món (" + order.getOrderType() + ") từ " + customerName)
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification ORDER_CREATED for {}", order.getOrderCode());
    }

    public void publishNotificationOrderCancelled(Order order) {
        String customerName = order.getCustomer() != null ? order.getCustomer().getName() : "Khách ẩn danh";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_CANCELLED")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Hủy đơn đặt món " + order.getOrderCode())
                .message("Đơn đặt món " + order.getOrderCode() + " đã bị hủy.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification ORDER_CANCELLED for {}", order.getOrderCode());
    }

    public void publishNotificationOrderUpdated(Order order) {
        String customerName = order.getCustomer() != null ? order.getCustomer().getName() : "Khách ẩn danh";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_UPDATED")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Cập nhật đơn đặt món " + order.getOrderCode())
                .message("Đơn đặt món " + order.getOrderCode() + " đã được cập nhật.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification ORDER_UPDATED for {}", order.getOrderCode());
    }

    public void publishNotificationOrderReady(Order order) {
        String customerName = order.getCustomer() != null ? order.getCustomer().getName() : "Khách ẩn danh";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_READY")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Đơn đặt món sẵn sàng " + order.getOrderCode())
                .message("Đơn đặt món " + order.getOrderCode() + " đã sẵn sàng phục vụ.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification ORDER_READY for {}", order.getOrderCode());
    }

    public void publishNotificationPaymentWaiting(Order order) {
        String tableId = order.getRestaurantDetails() != null ? order.getRestaurantDetails().getTableId() : "N/A";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("PAYMENT_WAITING")
                .targetRole("RECEPTIONIST")
                .targetId(order.getId())
                .title("Yêu cầu thanh toán đơn bàn " + tableId)
                .message("Bàn " + tableId + " / Đơn " + order.getOrderCode() + " đang chờ xác nhận thanh toán.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification PAYMENT_WAITING for {}", order.getOrderCode());
    }

    public void publishNotificationOrderReadyForDelivery(Order order) {
        String title = order.getOrderType().name().equals("DELIVERY") ? "Đơn giao hàng nấu xong" : "Đơn mang đi nấu xong";
        String message = order.getOrderType().name().equals("DELIVERY") 
                ? "Đơn hàng " + order.getOrderCode() + " đã nấu xong. Vui lòng chuẩn bị để bàn giao cho Shipper."
                : "Đơn hàng " + order.getOrderCode() + " đã nấu xong. Vui lòng giao cho khách tại quầy.";

        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("READY_FOR_DELIVERY")
                .targetRole("RECEPTIONIST")
                .targetId(order.getId())
                .title(title)
                .message(message)
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification READY_FOR_DELIVERY for {}", order.getOrderCode());
    }

    public void publishNotificationNewTakeawayOrder(Order order) {
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("NEW_ROUND")
                .targetRole("CHEF")
                .targetId(order.getId())
                .title("Đơn mang đi mới - Quầy")
                .message("Đơn " + order.getOrderCode() + " mang đi vừa được tạo. Vui lòng chuẩn bị món sớm cho khách.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification NEW_TAKEAWAY for {}", order.getOrderCode());
    }

    public void publishNotificationOrderShipped(Order order) {
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_SHIPPING")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Bàn giao cho shipper")
                .message("Đơn hàng " + order.getOrderCode() + " đã được bàn giao cho Shipper.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification ORDER_SHIPPING for {}", order.getOrderCode());
    }

    public void publishNotificationNewRoundConfirmed(Order order, int roundId) {
        String tableId = order.getRestaurantDetails() != null ? order.getRestaurantDetails().getTableId() : "N/A";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("NEW_ROUND")
                .targetRole("CHEF")
                .targetId(order.getId())
                .title("Lượt món mới - Bàn " + tableId)
                .message("Bàn " + tableId + " vừa gọi lượt món mới (Lượt " + roundId + ").")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification NEW_ROUND for Table {}, Round {}", tableId, roundId);
    }

    public void publishNotificationItemCancelledByChef(Order order, String itemName, String reason) {
        String tableId = order.getRestaurantDetails() != null ? order.getRestaurantDetails().getTableId() : "N/A";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ITEM_CANCELLED")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Món ăn bị hủy - Bàn " + tableId)
                .message("Món '" + itemName + "' tại bàn " + tableId + " đã bị bếp hủy. Lý do: " + reason)
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification ITEM_CANCELLED for Table {}, Item {}", tableId, itemName);
    }

    public void publishNotificationOrderPaidSuccess(Order order) {
        String tableId = order.getRestaurantDetails() != null ? order.getRestaurantDetails().getTableId() : "N/A";
        
        // Thông báo cho Lễ tân
        com.example.order_service.event.NotificationEvent recepEvent = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_PAID")
                .targetRole("RECEPTIONIST")
                .targetId(order.getId())
                .title("Bàn " + tableId + " đã thanh toán")
                .message("Đơn hàng bàn " + tableId + " đã thanh toán thành công. Vui lòng xuất hóa đơn.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), recepEvent);

        // Thông báo cho Phục vụ
        com.example.order_service.event.NotificationEvent waiterEvent = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_PAID")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Bàn " + tableId + " đã thanh toán")
                .message("Bàn " + tableId + " đã thanh toán xong. Bạn có thể dọn bàn.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), waiterEvent);
        
        log.info("📤 Published Notification ORDER_PAID for Table {}", tableId);
    }

    public void publishNotificationPendingRound(Order order, int roundId) {
        String tableId = order.getRestaurantDetails() != null ? order.getRestaurantDetails().getTableId() : "N/A";
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("PENDING_ROUND")
                .targetRole("WAITER")
                .targetId(order.getId())
                .title("Lượt món mới chờ xác nhận - Bàn " + tableId)
                .message("Bàn " + tableId + " vừa đặt lượt món mới (Lượt " + roundId + "). Vui lòng kiểm tra và xác nhận.")
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification PENDING_ROUND for Table {}, Round {}", tableId, roundId);
    }

    public void publishNotificationToCustomer(Order order, String title, String message) {
        if (order.getCustomer() == null || order.getCustomer().getUserId() == null) {
            log.info("ℹ️ Order {} has no associated UserId. Skipping Customer notification.", order.getId());
            return;
        }
        com.example.order_service.event.NotificationEvent event = com.example.order_service.event.NotificationEvent.builder()
                .type("ORDER_UPDATE")
                .userId(order.getCustomer().getUserId())
                .targetId(order.getId())
                .title(title)
                .message(message)
                .build();
        kafkaTemplate.send("notification-events", order.getId(), event);
        log.info("📤 Published Notification to Customer {} for Order {}", order.getCustomer().getUserId(), order.getOrderCode());
    }
}

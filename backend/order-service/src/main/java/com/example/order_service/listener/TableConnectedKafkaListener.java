package com.example.order_service.listener;

import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderPricing;
import com.example.order_service.entity.RestaurantDetails;
import com.example.order_service.entity.CustomerInfo;
import com.example.order_service.entity.enums.OrderSource;
import com.example.order_service.entity.enums.OrderStatus;
import com.example.order_service.entity.enums.OrderType;
import com.example.order_service.entity.enums.PaymentStatus;
import com.example.order_service.event.TableConnectedEvent;
import com.example.order_service.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Random;

/**
 * Kafka Listener lắng nghe topic "table-connected".
 * Khi khách quét QR và kết nối bàn thành công (từ table-service),
 * listener này sẽ tự động tạo một DINE_IN Order với trạng thái OPEN.
 *
 * Flow:
 *   table-service → Kafka("table-connected") → onTableConnected() → tạo Order{DINE_IN, OPEN}
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TableConnectedKafkaListener {

    private final OrderRepository orderRepository;

    @KafkaListener(
            topics = "table-connected",
            groupId = "order-service-group",
            containerFactory = "tableConnectedListenerFactory"
    )
    public void onTableConnected(TableConnectedEvent event) {
        log.info("Received TableConnectedEvent: tableId={}, tableName={}",
                event.getTableId(), event.getTableName());

        try {
            // Gắn thông tin User nếu có (từ QR table service)
            CustomerInfo customerInfo = null;
            if (event.getCustomerId() != null) {
                customerInfo = CustomerInfo.builder()
                        .userId(event.getCustomerId())
                        .name(event.getCustomerName() != null ? event.getCustomerName() : "Khách quét QR")
                        .build();
            }

            // Tạo Order DINE_IN mới với trạng thái OPEN
            Order order = Order.builder()
                    .orderCode(generateOrderCode())
                    .orderType(OrderType.DINE_IN)
                    .source(OrderSource.IN_RESTAURANT)
                    .orderStatus(OrderStatus.OPENING)
                    .paymentStatus(PaymentStatus.UNPAID)
                    .customer(customerInfo)
                    .restaurantDetails(RestaurantDetails.builder()
                            .tableId(event.getTableId())
                            .build())
                    .pricing(OrderPricing.builder()
                            .subtotal(BigDecimal.ZERO)
                            .totalAmount(BigDecimal.ZERO)
                            .build())
                    .build();

            Order saved = orderRepository.save(order);

            log.info("✅ Created DINE_IN Order: orderId={}, orderCode={}, tableId={}",
                    saved.getId(), saved.getOrderCode(), event.getTableId());

        } catch (Exception e) {
            log.error("❌ Failed to create DINE_IN Order for tableId={}: {}",
                    event.getTableId(), e.getMessage(), e);
        }
    }

    /**
     * Sinh mã đơn hàng hiển thị theo format: ORD-{date}-{random6char}
     * Ví dụ: ORD-20260305-A3B9C7
     */
    private String generateOrderCode() {
        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String random = Long.toHexString(new Random().nextLong() & 0xFFFFFFL).toUpperCase();
        return "ORD-" + date + "-" + random;
    }
}

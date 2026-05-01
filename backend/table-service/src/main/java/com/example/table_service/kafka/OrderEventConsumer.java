package com.example.table_service.kafka;

import com.example.table_service.entity.enums.TableStatus;
import com.example.table_service.dto.request.UpdateStatusRequest;
import com.example.table_service.service.TableService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class OrderEventConsumer {

    private final TableService tableService;
    private final ObjectMapper objectMapper;

    /**
     * Lắng nghe sự kiện từ order-service để tự động giải phóng bàn
     * khi đơn hàng được tính tiền (CLOSED) hoặc bị hủy (CANCELLED).
     */
    @KafkaListener(topics = "order_events", groupId = "table-service-group")
    public void consumeOrderEvents(String message) {
        try {
            log.info("Received order_events message: {}", message);
            JsonNode payload = objectMapper.readTree(message);

            if (!payload.has("eventType")) return;
            String eventType = payload.get("eventType").asText();
            
            // Chỉ quan tâm sự kiện order được update
            if (!"ORDER_UPDATED".equals(eventType) && !"ORDER_CANCELLED".equals(eventType)) {
                return;
            }

            // Lấy thông tin trạng thái
            String status = payload.has("status") ? payload.get("status").asText() : "";
            
            // Giải phóng bàn nếu Đơn hoàn tất hoặc Hủy
            if ("CLOSED".equals(status) || "CANCELLED".equals(status)) {
                if (payload.has("restaurantDetails")) {
                    JsonNode restaurantDetails = payload.get("restaurantDetails");
                    if (restaurantDetails.has("tableId")) {
                        String tableId = restaurantDetails.get("tableId").asText();
                        if (tableId != null && !tableId.isEmpty()) {
                            log.info("Order {} is {}. Releasing tableId: {}", payload.has("orderId") ? payload.get("orderId").asText() : "unknown", status, tableId);
                            // Gọi TableService trả về trạng thái AVAILABLE
                            UpdateStatusRequest updateReq = new UpdateStatusRequest();
                            updateReq.setStatus(TableStatus.AVAILABLE);
                            tableService.updateTableStatus(tableId, updateReq);
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.error("Failed to process order_events message", e);
        }
    }
}

package com.example.reservation_service.service;

import com.example.reservation_service.entity.Reservation;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import lombok.extern.slf4j.Slf4j;
import reactor.core.publisher.Mono;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@Service
@Slf4j
public class OrderClientService {

    private final WebClient webClient;

    public OrderClientService(@Qualifier("orderServiceClient") WebClient orderServiceClient) {
        this.webClient = orderServiceClient;
    }

    public void createDineInWithPreOrder(Reservation reservation) {
        log.info("Sending request to order-service to create Dine-in order with pre-order for reservation {}", reservation.getId());

        Map<String, Object> requestInfo = new HashMap<>();
        requestInfo.put("reservationId", reservation.getId());
        requestInfo.put("tableId", reservation.getTableId());
        requestInfo.put("tableName", reservation.getTableName());
        requestInfo.put("areaId", reservation.getAreaId());
        requestInfo.put("customerId", reservation.getCustomerId());
        requestInfo.put("customerName", reservation.getCustomerName());
        requestInfo.put("guestCount", reservation.getGuestCount());
        
        requestInfo.put("preOrderItems", reservation.getPreOrderItems());

        try {
            webClient.post()
                    .uri("/api/orders/dine-in/pre-order")
                    .bodyValue(requestInfo)
                    .retrieve()
                    .bodyToMono(Void.class)
                    .block();
            log.info("Successfully requested order-service to create Dine-in pre-order for reservation {}", reservation.getId());
        } catch (Exception e) {
            log.error("Failed to call order-service for reservation {}: {}", reservation.getId(), e.getMessage(), e);
            throw new RuntimeException("Failed to create pre-order on Order Service", e);
        }
    }

    public List<OrderLite> getActiveOrders() {
        return fetchOrdersByStatus("OPENING");
    }

    public List<OrderLite> getPaymentWaitingOrders() {
        return fetchOrdersByStatus("PAYMENT_WAITING");
    }

    private List<OrderLite> fetchOrdersByStatus(String status) {
        log.info("Fetching orders with status {} from order-service", status);
        try {
            ApiResponse<List<OrderLite>> response = webClient.get()
                    .uri("/status/" + status)
                    .retrieve()
                    .bodyToMono(new org.springframework.core.ParameterizedTypeReference<ApiResponse<List<OrderLite>>>() {})
                    .block();
            
            return response != null ? response.getData() : java.util.Collections.emptyList();
        } catch (Exception e) {
            log.error("Failed to fetch {} orders: {}", status, e.getMessage());
            return java.util.Collections.emptyList();
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class OrderLite {
        private String id;
        private String orderCode;
        private String orderStatus;
        private RestaurantDetails restaurantDetails;

        @Data
        @NoArgsConstructor
        @AllArgsConstructor
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class RestaurantDetails {
            private String tableId;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ApiResponse<T> {
        private boolean success;
        private String message;
        private T data;
    }
}

package com.example.order_service.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

@Service
@Slf4j
public class ReservationClientService {

    private final WebClient webClient;

    public ReservationClientService(WebClient.Builder webClientBuilder) {
        // reservation-service is registered with Eureka as 'reservation-service'
        this.webClient = webClientBuilder.baseUrl("http://reservation-service").build();
    }

    public Long getCheckInCount(String staffId, LocalDateTime start, LocalDateTime end) {
        try {
            return webClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/api/reservations/internal/checkin-count")
                            .queryParam("staffId", staffId)
                            .queryParam("startDate", start.toString())
                            .queryParam("endDate", end.toString())
                            .build())
                    .retrieve()
                    .bodyToMono(Long.class)
                    .onErrorReturn(0L)
                    .block();
        } catch (Exception e) {
            log.error("Error calling reservation-service for check-in count: {}", e.getMessage());
            return 0L;
        }
    }
}

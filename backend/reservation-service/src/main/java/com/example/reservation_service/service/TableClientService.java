package com.example.reservation_service.service;

import com.example.reservation_service.dto.response.TableResponse;
import com.example.reservation_service.entity.enums.TableStatus;
import com.example.reservation_service.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class TableClientService {
    private final WebClient tableServiceClient;

    public List<TableResponse> getAllTables() {
        return tableServiceClient.get()
                .uri("/api/tables")
                .retrieve()
                .bodyToFlux(TableResponse.class)
                .collectList()
                .block();
    }

    public List<TableResponse> getAvailableTables() {
        return tableServiceClient.get()
                .uri("/api/tables/status/AVAILABLE")
                .retrieve()
                .bodyToFlux(TableResponse.class)
                .collectList()
                .block();
    }

    public TableResponse getTableById(String id) {
        return tableServiceClient.get()
                .uri("/api/tables/" + id)
                .retrieve()
                .onStatus(status -> status.is4xxClientError(),
                        response -> Mono.error(new ResourceNotFoundException("Table not found")))
                .bodyToMono(TableResponse.class)
                .block();
    }

    public void updateTableStatus(String id, TableStatus status) {
        tableServiceClient.patch()
                .uri("/api/tables/" + id + "/status")
                .bodyValue(Map.of("status", status))
                .retrieve()
                .toBodilessEntity()
                .block();
    }

    public void connectTable(String tableId, String qrCodeToken, String customerId, String customerName) {
        tableServiceClient.post()
                .uri("/api/tables/" + tableId + "/connect")
                .bodyValue(Map.of(
                        "qrCodeToken", qrCodeToken,
                        "customerId", customerId != null ? customerId : "",
                        "customerName", customerName != null ? customerName : ""
                ))
                .retrieve()
                .toBodilessEntity()
                .block();
    }
}

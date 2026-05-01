package com.example.reservation_service.controller;

import com.example.reservation_service.dto.response.TableResponse;
import com.example.reservation_service.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reservations/tables")
@RequiredArgsConstructor
@Tag(name = "Table Aggregator", description = "Tổng hợp trạng thái bàn từ nhiều service")
public class TableAggregatorController {

    private final ReservationService reservationService;

    @Operation(summary = "Lấy trạng thái bàn tổng hợp", 
               description = "Kết hợp dữ liệu từ TableService, OrderService và ReservationService để có trạng thái thực tế nhất.")
    @GetMapping("/aggregated-status")
    public ResponseEntity<List<TableResponse>> getAggregatedStatus() {
        return ResponseEntity.ok(reservationService.getAggregatedTableStatus());
    }
}

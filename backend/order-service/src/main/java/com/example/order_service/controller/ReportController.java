package com.example.order_service.controller;

import com.example.order_service.dto.response.ApiResponse;
import com.example.order_service.dto.response.report.*;
import com.example.order_service.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Report", description = "Các API thống kê, báo cáo")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/waiter/{staffId}")
    @Operation(summary = "Báo cáo doanh thu và món của Waiter")
    public ResponseEntity<ApiResponse<WaiterReportResponse>> getWaiterReport(
            @PathVariable String staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getWaiterReport(staffId, startDate, endDate)));
    }

    @GetMapping("/kitchen/{staffId}")
    @Operation(summary = "Báo cáo số món đã làm của Bếp")
    public ResponseEntity<ApiResponse<ChefReportResponse>> getChefReport(
            @PathVariable String staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getChefReport(staffId, startDate, endDate)));
    }

    @GetMapping("/receptionist/{staffId}")
    @Operation(summary = "Báo cáo doanh thu xử lý bởi Lễ Tân")
    public ResponseEntity<ApiResponse<ReceptionistReportResponse>> getReceptionistReport(
            @PathVariable String staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getReceptionistReport(staffId, startDate, endDate)));
    }

    @GetMapping("/shipper/{staffId}")
    @Operation(summary = "Báo cáo doanh thu và đơn của Shipper")
    public ResponseEntity<ApiResponse<ShipperReportResponse>> getShipperReport(
            @PathVariable String staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getShipperReport(staffId, startDate, endDate)));
    }

    @GetMapping("/admin")
    @Operation(summary = "Báo cáo tổng hợp cho Admin")
    public ResponseEntity<ApiResponse<AdminReportResponse>> getAdminReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(required = false, defaultValue = "DAY") String groupBy) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getAdminReport(startDate, endDate, groupBy)));
    }
}

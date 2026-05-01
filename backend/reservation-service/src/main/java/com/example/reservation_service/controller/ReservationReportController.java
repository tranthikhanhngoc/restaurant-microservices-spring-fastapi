package com.example.reservation_service.controller;

import com.example.reservation_service.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/reservations/internal")
@RequiredArgsConstructor
@Tag(name = "Internal Reservation Reports")
public class ReservationReportController {

    private final ReservationService reservationService;

    @GetMapping("/checkin-count")
    @Operation(summary = "Lấy số lượt check-in của nhân viên (Internal dùng cho Report)")
    public Long getCheckInCount(
            @RequestParam String staffId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return reservationService.getCheckInCountForStaff(staffId, startDate, endDate);
    }
}

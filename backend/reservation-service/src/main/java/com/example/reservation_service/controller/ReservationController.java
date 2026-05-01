package com.example.reservation_service.controller;

import com.example.reservation_service.dto.request.CreateReservationRequest;
import com.example.reservation_service.dto.request.UpdateReservationRequest;
import com.example.reservation_service.dto.response.ReservationResponse;
import com.example.reservation_service.dto.response.TableResponse;
import com.example.reservation_service.entity.enums.ReservationStatus;
import com.example.reservation_service.service.ReservationService;
import com.example.reservation_service.service.TableClientService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@Tag(name = "Reservation Controller", description = "APIs for managing reservations")
public class ReservationController {
    private final ReservationService reservationService;
    private final TableClientService tableClientService;

    @GetMapping
    @Operation(summary = "Get all reservations")
    public ResponseEntity<List<ReservationResponse>> getAllReservations() {
        return ResponseEntity.ok(reservationService.getAllReservations());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get reservation by ID")
    public ResponseEntity<ReservationResponse> getReservationById(@PathVariable String id) {
        return ResponseEntity.ok(reservationService.getReservationById(id));
    }

    @GetMapping("/date/{date}")
    @Operation(summary = "Get reservations by date")
    public ResponseEntity<List<ReservationResponse>> getReservationsByDate(@PathVariable LocalDate date) {
        return ResponseEntity.ok(reservationService.getReservationsByDate(date));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Get reservations by status")
    public ResponseEntity<List<ReservationResponse>> getReservationsByStatus(@PathVariable ReservationStatus status) {
        return ResponseEntity.ok(reservationService.getReservationsByStatus(status));
    }

    @GetMapping("/customer/{customerId}")
    @Operation(summary = "Get reservations by customer ID")
    public ResponseEntity<List<ReservationResponse>> getReservationsByCustomerId(@PathVariable String customerId) {
        return ResponseEntity.ok(reservationService.getReservationsByCustomerId(customerId));
    }

    @GetMapping("/table/{tableId}")
    @Operation(summary = "Get reservations by table ID")
    public ResponseEntity<List<ReservationResponse>> getReservationsByTableId(@PathVariable String tableId) {
        return ResponseEntity.ok(reservationService.getReservationsByTableId(tableId));
    }

    @GetMapping("/available-tables")
    @Operation(summary = "Get available tables (from Table Service)")
    public ResponseEntity<List<TableResponse>> getAvailableTables(
            @RequestParam(required = false) LocalDate date,
            @RequestParam(required = false) String time) {

        // If date/time not provided, default to now
        LocalDate checkDate = (date != null) ? date : LocalDate.now();
        java.time.LocalTime checkTime = (time != null) ? java.time.LocalTime.parse(time) : java.time.LocalTime.now();

        return ResponseEntity.ok(reservationService.getAvailableTables(checkDate, checkTime));
    }

    @PostMapping
    @Operation(summary = "Create a new reservation")
    public ResponseEntity<ReservationResponse> createReservation(@Valid @RequestBody CreateReservationRequest request) {
        return new ResponseEntity<>(reservationService.createReservation(request), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update reservation")
    public ResponseEntity<ReservationResponse> updateReservation(@PathVariable String id,
            @Valid @RequestBody UpdateReservationRequest request) {
        return ResponseEntity.ok(reservationService.updateReservation(id, request));
    }

    @PatchMapping("/{id}/confirm")
    @Operation(summary = "Confirm reservation")
    public ResponseEntity<ReservationResponse> confirmReservation(@PathVariable String id,
            @RequestParam(required = false) String staffId) {
        return ResponseEntity.ok(reservationService.updateStatus(id, ReservationStatus.CONFIRMED, staffId));
    }

    @PatchMapping("/{id}/cancel")
    @Operation(summary = "Cancel reservation")
    public ResponseEntity<ReservationResponse> cancelReservation(@PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @RequestParam(required = false) String staffId) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(reservationService.cancelReservation(id, reason, staffId));
    }

    @PatchMapping("/{id}/complete")
    @Operation(summary = "Complete reservation")
    public ResponseEntity<ReservationResponse> completeReservation(@PathVariable String id,
            @RequestParam(required = false) String staffId) {
        return ResponseEntity.ok(reservationService.updateStatus(id, ReservationStatus.COMPLETED, staffId));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update reservation status (generic)")
    public ResponseEntity<ReservationResponse> updateStatusMapping(@PathVariable String id,
            @RequestParam ReservationStatus status,
            @RequestParam(required = false) String staffId) {
        return ResponseEntity.ok(reservationService.updateStatus(id, status, staffId));
    }

    @PatchMapping("/{id}/no-show")
    @Operation(summary = "Mark reservation as no-show")
    public ResponseEntity<ReservationResponse> markNoShow(@PathVariable String id,
            @RequestParam(required = false) String staffId) {
        return ResponseEntity.ok(reservationService.updateStatus(id, ReservationStatus.NO_SHOW, staffId));
    }
}

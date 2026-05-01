package com.example.shipping_service.controller;

import com.example.shipping_service.dto.request.AssignDriverRequest;
import com.example.shipping_service.dto.request.UpdateStatusRequest;
import com.example.shipping_service.dto.response.ApiResponse;
import com.example.shipping_service.dto.response.ShipmentResponse;
import com.example.shipping_service.dto.response.ShippingWithLogsDto;
import com.example.shipping_service.entity.enums.ShippingStatus;
import com.example.shipping_service.service.ShippingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller cho Shipping Service
 */
@RestController
@RequestMapping("/api/shipping")
@RequiredArgsConstructor
@Tag(name = "Shipping", description = "Shipping management APIs")
public class ShippingController {
    
    private final ShippingService shippingService;
    
    // ==================== BASIC QUERY ENDPOINTS ====================
    
    @GetMapping("/{shipmentId}")
    @Operation(summary = "Get shipment by ID")
    public ResponseEntity<ApiResponse<ShipmentResponse>> getShipmentById(
            @PathVariable String shipmentId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShipmentById(shipmentId)));
    }
    
    @GetMapping("/order/{orderId}")
    @Operation(summary = "Get shipment by Order ID")
    public ResponseEntity<ApiResponse<ShipmentResponse>> getShipmentByOrderId(
            @PathVariable String orderId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShipmentByOrderId(orderId)));
    }
    
    @GetMapping("/customer/{customerId}")
    @Operation(summary = "Get shipments by Customer ID")
    public ResponseEntity<ApiResponse<List<ShipmentResponse>>> getShipmentsByCustomer(
            @PathVariable String customerId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShipmentsByCustomer(customerId)));
    }
    
    @GetMapping("/driver/{driverId}")
    @Operation(summary = "Get shipments by Shipper ID")
    public ResponseEntity<ApiResponse<List<ShipmentResponse>>> getShipmentsByDriver(
            @PathVariable String driverId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShipmentsByDriver(driverId)));
    }
    
    @GetMapping("/driver/{driverId}/active")
    @Operation(summary = "Get active shipments by Shipper ID")
    public ResponseEntity<ApiResponse<List<ShipmentResponse>>> getActiveShipmentsByDriver(
            @PathVariable String driverId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getActiveShipmentsByDriver(driverId)));
    }

    @GetMapping("/driver/{driverId}/history")
    @Operation(summary = "Get completed (DELIVERED) shipments by Shipper ID")
    public ResponseEntity<ApiResponse<List<ShipmentResponse>>> getHistoryShipmentsByDriver(
            @PathVariable String driverId) {
        // Reuse getShipmentsByDriver then filter by DELIVERED status
        var all = shippingService.getShipmentsByDriver(driverId);
        var history = all.stream()
                .filter(s -> ShippingStatus.DELIVERED == s.getStatus())
                .toList();
        return ResponseEntity.ok(ApiResponse.success(history));
    }
    
    @GetMapping("/pending")
    @Operation(summary = "Get pending shipments (IDLE, no shipper assigned)")
    public ResponseEntity<ApiResponse<List<ShipmentResponse>>> getPendingShipments() {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getPendingShipments()));
    }
    
    @GetMapping("/status/{status}")
    @Operation(summary = "Get shipments by status")
    public ResponseEntity<ApiResponse<List<ShipmentResponse>>> getShipmentsByStatus(
            @PathVariable ShippingStatus status) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShipmentsByStatus(status)));
    }
    
    // ==================== AGGREGATION ENDPOINTS ($lookup) ====================
    
    @GetMapping("/{shipmentId}/detail")
    @Operation(summary = "Get shipping detail with logs (Aggregation $lookup)")
    public ResponseEntity<ApiResponse<ShippingWithLogsDto>> getShippingWithLogs(
            @PathVariable String shipmentId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShippingWithLogs(shipmentId)));
    }
    
    @GetMapping("/order/{orderId}/detail")
    @Operation(summary = "Get shipping detail with logs by Order ID (Aggregation $lookup)")
    public ResponseEntity<ApiResponse<ShippingWithLogsDto>> getShippingWithLogsByOrderId(
            @PathVariable String orderId) {
        return ResponseEntity.ok(ApiResponse.success(shippingService.getShippingWithLogsByOrderId(orderId)));
    }
    
    // ==================== ACTION ENDPOINTS ====================
    
    @PostMapping("/{shipmentId}/assign")
    @Operation(summary = "Assign shipper to shipment")
    public ResponseEntity<ApiResponse<ShipmentResponse>> assignDriver(
            @PathVariable String shipmentId,
            @Valid @RequestBody AssignDriverRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Shipper assigned", shippingService.assignDriver(shipmentId, request)));
    }
    
    @PutMapping("/{shipmentId}/status")
    @Operation(summary = "Update shipment status")
    public ResponseEntity<ApiResponse<ShipmentResponse>> updateStatus(
            @PathVariable String shipmentId,
            @Valid @RequestBody UpdateStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Status updated", shippingService.updateStatus(shipmentId, request)));
    }
}


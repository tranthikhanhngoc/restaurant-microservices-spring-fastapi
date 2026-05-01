package com.example.shipping_service.service;

import com.example.shipping_service.dto.GpsLocation;
import com.example.shipping_service.dto.request.AssignDriverRequest;
import com.example.shipping_service.dto.request.UpdateStatusRequest;
import com.example.shipping_service.dto.response.ShipmentResponse;
import com.example.shipping_service.dto.response.ShippingWithLogsDto;
import com.example.shipping_service.entity.*;
import com.example.shipping_service.entity.enums.ShippingStatus;
import com.example.shipping_service.event.OrderCreatedEvent;
import com.example.shipping_service.exception.BadRequestException;
import com.example.shipping_service.exception.ResourceNotFoundException;
import com.example.shipping_service.kafka.ShipmentEventProducer;
import com.example.shipping_service.repository.ShipmentRepository;
import com.example.shipping_service.repository.ShippingLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

/**
 * Service chính xử lý logic Shipping (Enum mới)
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class ShippingService {
    
    private final ShipmentRepository shipmentRepository;
    private final ShippingLogRepository shippingLogRepository;
    private final ShipmentEventProducer shipmentEventProducer;
    private final SimpMessagingTemplate messagingTemplate;
    private final MongoTemplate mongoTemplate;
    
    // ==================== TẠO SHIPMENT TỪ ORDER EVENT ====================
    
    public ShipmentResponse createShipmentFromOrder(OrderCreatedEvent event) {
        if (shipmentRepository.existsByOrderId(event.getOrderId())) {
            log.warn("Shipment already exists for order: {}", event.getOrderId());
            Shipment existing = shipmentRepository.findByOrderId(event.getOrderId())
                    .orElseThrow(() -> new ResourceNotFoundException("Shipment", "orderId", event.getOrderId()));
            return buildResponseWithLogs(existing);
        }
        
        // 2. GIAO CHO AI?
        CustomerInfo customerInfo = CustomerInfo.builder()
                .userId(event.getCustomerId())
                .recipientName(event.getCustomerName() != null ? event.getCustomerName() : "Khách hàng")
                .recipientPhone(event.getCustomerPhone())
                .build();
                
        // 3. GIAO Ở ĐÂU?
        DeliveryInfo deliveryInfo = DeliveryInfo.builder()
                .deliveryAddress(event.getDeliveryAddress())
                .location(null) // Chưa có GPS từ order service
                .build();
        
        // 3b. LẤY HÀNG Ở ĐÂU? (Đã gỡ pickupInfo)

        // 4. THU BAO NHIÊU TIỀN?
        // Logic phân biệt rõ ràng:
        // - COD: khách trả tiền mặt cho shipper → shipper phải thu codAmount
        // - VNPAY/SEPAY/WALLET/CASH: đã thanh toán online → paymentMethod=PREPAID, codAmount=0
        String paymentMethod;
        BigDecimal codAmount;
        
        if ("COD".equalsIgnoreCase(event.getPaymentMethod())) {
            // Đơn COD: shipper phải thu tiền mặt
            paymentMethod = "COD";
            codAmount = event.getTotalAmount() != null ? event.getTotalAmount() : BigDecimal.ZERO;
        } else if (event.getPaymentMethod() != null) {
            // Đơn Online (VNPAY, SEPAY, WALLET...): đã thanh toán hoặc sẽ thanh toán online
            // Nếu paymentStatus = PAID → PREPAID, nếu chưa PAID → chờ PaymentEventConsumer cập nhật
            paymentMethod = "PAID".equalsIgnoreCase(event.getPaymentStatus()) ? "PREPAID" : "PENDING_ONLINE";
            codAmount = BigDecimal.ZERO;
        } else {
            // Fallback: không biết phương thức → dựa vào paymentStatus
            paymentMethod = "PAID".equalsIgnoreCase(event.getPaymentStatus()) ? "PREPAID" : "COD";
            codAmount = "COD".equals(paymentMethod) && event.getTotalAmount() != null
                    ? event.getTotalAmount() : BigDecimal.ZERO;
        }
        
        Shipment shipment = Shipment.builder()
                .orderId(event.getOrderId())
                .orderCode(event.getOrderCode())
                .packageDescription("Đơn hàng " + event.getOrderCode())
                .customerInfo(customerInfo)
                .deliveryInfo(deliveryInfo)
                .paymentMethod(paymentMethod)
                .shippingFee(event.getShippingFee())
                .codAmount(codAmount)
                .status(ShippingStatus.IDLE)
                .build();
        
        shipment = shipmentRepository.save(shipment);
        
        // Tạo log
        addShippingLog(shipment.getId(), ShippingStatus.IDLE, "SYSTEM", "Shipment created from order");
        
        log.info("Created shipment {} for order {}", shipment.getId(), event.getOrderId());
        shipmentEventProducer.publishShipmentCreated(shipment);
        shipmentEventProducer.publishNotificationNewShipment(shipment);
        
        return buildResponseWithLogs(shipment);
    }
    
    // ==================== QUẢN LÝ SHIPPER ====================
    
    public ShipmentResponse assignDriver(String shipmentId, AssignDriverRequest request) {
        Shipment shipment = findShipmentById(shipmentId);
        
        if (shipment.getStatus() != ShippingStatus.IDLE) {
            throw new BadRequestException("Can only assign shipper to IDLE shipments");
        }
        
        ShippingStatus previousStatus = shipment.getStatus();
        
        ShipperInfo shipperInfo = ShipperInfo.builder()
                .shipperId(request.getDriverId())
                .shipperName(request.getDriverName())
                .shipperPhone(request.getDriverPhone())
                .vehiclePlate(request.getVehicleNumber() != null ? 
                        request.getVehicleNumber() : request.getVehicleType())
                .build();
        shipment.setShipper(shipperInfo);
        shipment.setStatus(ShippingStatus.ASSIGNING);
        
        shipment = shipmentRepository.save(shipment);
        
        addShippingLog(shipment.getId(), ShippingStatus.ASSIGNING, request.getDriverId(), "Shipper assigned: " + request.getDriverName());
        
        shipmentEventProducer.publishShipmentStatusUpdated(shipment, previousStatus, 
                request.getDriverId(), request.getDriverName(), "Shipper assigned");
        
        shipmentEventProducer.publishNotificationShipperAccepted(shipment);

        log.info("Assigned shipper {} to shipment {}", request.getDriverId(), shipmentId);
        return buildResponseWithLogs(shipment);
    }
    
    // ==================== CẬP NHẬT TRẠNG THÁI ====================
    
    public ShipmentResponse updateStatus(String shipmentId, UpdateStatusRequest request) {
        Shipment shipment = findShipmentById(shipmentId);
        
        ShippingStatus previousStatus = shipment.getStatus();
        ShippingStatus newStatus = request.getStatus();
        
        validateStatusTransition(previousStatus, newStatus);
        
        shipment.setStatus(newStatus);
        
        switch (newStatus) {
            case PICKING_UP:
                break;
            case DELIVERED:
                shipment.setActualDeliveryTime(LocalDateTime.now());
                break;
            case FAILED:
                shipment.setFailureReason(request.getFailureReason());
                break;
            default:
                break;
        }
        
        shipment = shipmentRepository.save(shipment);
        
        addShippingLog(shipment.getId(), newStatus, request.getUpdatedBy(), request.getNote());
        
        shipmentEventProducer.publishShipmentStatusUpdated(shipment, previousStatus, 
                request.getUpdatedBy(), request.getUpdatedByName(), request.getNote());
        
        broadcastStatusUpdate(shipment);
        
        if (newStatus == ShippingStatus.DELIVERED) {
            shipmentEventProducer.publishNotificationShipperArrived(shipment);
        } else if (newStatus == ShippingStatus.PICKING_UP) {
            shipmentEventProducer.publishNotificationShipperArrivedForReceptionist(shipment);
        }

        log.info("Updated shipment {} status: {} -> {}", shipmentId, previousStatus, newStatus);
        return buildResponseWithLogs(shipment);
    }
    
    // ==================== HỦY GIAO HÀNG TỪ ORDER SERVICE ====================
    public void cancelShipmentByOrderId(String orderId, String reason) {
        shipmentRepository.findByOrderId(orderId).ifPresent(shipment -> {
            if (shipment.getStatus() == ShippingStatus.DELIVERED || shipment.getStatus() == ShippingStatus.FAILED) {
                return; // Đã kết thúc
            }
            ShippingStatus previousStatus = shipment.getStatus();
            shipment.setStatus(ShippingStatus.FAILED);
            shipment.setFailureReason("Order cancelled: " + reason);
            shipment = shipmentRepository.save(shipment);
            
            addShippingLog(shipment.getId(), ShippingStatus.FAILED, "SYSTEM", "Order cancelled: " + reason);
            log.info("Cancelled shipment {} for order {}", shipment.getId(), orderId);
        });
    }
    
    // ==================== GPS TRACKING ====================
    
    public void updateLocation(String shipmentId, GpsLocation location) {
        Shipment shipment = findShipmentById(shipmentId);
        
        GpsPoint point = GpsPoint.builder()
                .latitude(location.getLat())
                .longitude(location.getLng())
                .timestamp(location.getTimestamp())
                .capturedAt(LocalDateTime.now())
                .driverId(location.getDriverId())
                .build();
        
        shipment.updateLocation(point);
        shipmentRepository.save(shipment);
    }
    
    // ==================== AGGREGATION QUERY ====================
    
    public ShippingWithLogsDto getShippingWithLogs(String shippingId) {
        Shipment shipment = findShipmentById(shippingId);
        return buildShippingWithLogsDto(shipment);
    }
    
    public ShippingWithLogsDto getShippingWithLogsByOrderId(String orderId) {
        Shipment shipment = shipmentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Shipment", "orderId", orderId));
        return buildShippingWithLogsDto(shipment);
    }

    private ShippingWithLogsDto buildShippingWithLogsDto(Shipment shipment) {
        ShippingWithLogsDto dto = ShippingWithLogsDto.builder()
                .id(shipment.getId())
                .orderId(shipment.getOrderId())
                .status(shipment.getStatus())
                .packageDescription(shipment.getPackageDescription())
                .customerInfo(shipment.getCustomerInfo())
                .deliveryInfo(shipment.getDeliveryInfo())
                .shipper(shipment.getShipper())
                .paymentMethod(shipment.getPaymentMethod())
                .shippingFee(shipment.getShippingFee())
                .codAmount(shipment.getCodAmount())
                .currentLocation(shipment.getCurrentLocation())
                .estimatedTime(shipment.getEstimatedTime())
                .actualDeliveryTime(shipment.getActualDeliveryTime())
                .deliveryNotes(shipment.getDeliveryNotes())
                .failureReason(shipment.getFailureReason())
                .createdAt(shipment.getCreatedAt())
                .updatedAt(shipment.getUpdatedAt())
                .build();

        shippingLogRepository.findByShippingId(shipment.getId()).ifPresent(shippingLog -> {
            if (shippingLog.getLogs() != null) {
                java.util.List<ShippingLog.LogEntry> logsList = new java.util.ArrayList<>(shippingLog.getLogs());
                logsList.sort(Comparator.comparing(ShippingLog.LogEntry::getLoggedAt).reversed());
                dto.setLogs(logsList);
            }
        });

        return dto;
    }
    
    // ==================== QUERY METHODS ====================
    
    public ShipmentResponse getShipmentById(String shipmentId) {
        return buildResponseWithLogs(findShipmentById(shipmentId));
    }
    
    public ShipmentResponse getShipmentByOrderId(String orderId) {
        Shipment shipment = shipmentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Shipment", "orderId", orderId));
        return buildResponseWithLogs(shipment);
    }
    
    public List<ShipmentResponse> getShipmentsByCustomer(String customerId) {
        return shipmentRepository.findByCustomerInfoUserIdOrderByCreatedAtDesc(customerId).stream()
                .map(this::buildResponseWithLogs)
                .collect(Collectors.toList());
    }
    
    public List<ShipmentResponse> getShipmentsByDriver(String driverId) {
        return shipmentRepository.findByShipperShipperIdOrderByCreatedAtDesc(driverId).stream()
                .map(this::buildResponseWithLogs)
                .collect(Collectors.toList());
    }
    
    public List<ShipmentResponse> getActiveShipmentsByDriver(String driverId) {
        List<ShippingStatus> activeStatuses = Arrays.asList(
                ShippingStatus.ASSIGNING, ShippingStatus.PICKING_UP, ShippingStatus.SHIPPING);
        return shipmentRepository.findByShipperShipperIdAndStatusInOrderByCreatedAtDesc(driverId, activeStatuses).stream()
                .map(this::buildResponseWithLogs)
                .collect(Collectors.toList());
    }
    
    public List<ShipmentResponse> getPendingShipments() {
        return shipmentRepository.findByStatusOrderByCreatedAtAsc(ShippingStatus.IDLE).stream()
                .map(this::buildResponseWithLogs)
                .collect(Collectors.toList());
    }
    
    public List<ShipmentResponse> getShipmentsByStatus(ShippingStatus status) {
        return shipmentRepository.findByStatusOrderByCreatedAtAsc(status).stream()
                .map(this::buildResponseWithLogs)
                .collect(Collectors.toList());
    }
    
    // ==================== HELPER METHODS ====================
    

    private void addShippingLog(String shippingId, ShippingStatus status, String createdBy, String note) {
        ShippingLog shippingLog = shippingLogRepository.findByShippingId(shippingId)
                .orElseGet(() -> ShippingLog.builder().shippingId(shippingId).logs(new java.util.ArrayList<>()).build());
        
        ShippingLog.LogEntry logEntry = ShippingLog.LogEntry.builder()
                .status(status)
                .note(note)
                .loggedAt(LocalDateTime.now())
                .build();
                
        if (shippingLog.getLogs() == null) {
            shippingLog.setLogs(new java.util.ArrayList<>());
        }
        shippingLog.getLogs().add(logEntry);
        
        shippingLogRepository.save(shippingLog);
    }
    
    private ShipmentResponse buildResponseWithLogs(Shipment shipment) {
        ShipmentResponse response = ShipmentResponse.fromEntity(shipment);
        shippingLogRepository.findByShippingId(shipment.getId()).ifPresent(shippingLog -> {
            if (shippingLog.getLogs() != null) {
                java.util.List<ShippingLog.LogEntry> logsList = new java.util.ArrayList<>(shippingLog.getLogs());
                logsList.sort(Comparator.comparing(ShippingLog.LogEntry::getLoggedAt).reversed());
                response.setLogs(logsList);
            }
        });
        return response;
    }
    
    private Shipment findShipmentById(String shipmentId) {
        return shipmentRepository.findById(shipmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Shipment", "id", shipmentId));
    }
    
    private void validateStatusTransition(ShippingStatus from, ShippingStatus to) {
        boolean valid = switch (from) {
            case IDLE -> to == ShippingStatus.ASSIGNING || to == ShippingStatus.FAILED;
            case ASSIGNING -> to == ShippingStatus.PICKING_UP || to == ShippingStatus.FAILED;
            case PICKING_UP -> to == ShippingStatus.SHIPPING || to == ShippingStatus.FAILED;
            case SHIPPING -> to == ShippingStatus.DELIVERED || to == ShippingStatus.FAILED;
            case DELIVERED, FAILED -> false;
        };
        
        if (!valid) {
            throw new BadRequestException(
                    String.format("Invalid status transition from %s to %s", from, to));
        }
    }
    
    private void broadcastStatusUpdate(Shipment shipment) {
        try {
            ShipmentResponse response = buildResponseWithLogs(shipment);
            messagingTemplate.convertAndSend("/topic/shipping/" + shipment.getId(), response);
        } catch (Exception e) {
            log.error("Failed to broadcast status update: {}", e.getMessage());
        }
    }
}

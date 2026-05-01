package com.example.shipping_service.dto.response;

import com.example.shipping_service.entity.*;
import com.example.shipping_service.entity.enums.ShippingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Response DTO cho Shipment (Cấu trúc mới)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShipmentResponse {
    
    private String id;
    private String orderId;
    
    // Giao cái gì?
    private String packageDescription;
    
    // Khách hàng
    private CustomerInfo customerInfo;
    
    // Địa chỉ (DeliveryInfo có chứa location, deliveryAddress)
    private DeliveryInfo deliveryInfo;
    
    // Shipper
    private ShipperInfo shipper;
    
    // Trạng thái
    private ShippingStatus status;
    private List<ShippingLog.LogEntry> logs;
    
    // Tracking nội bộ được giữ lại
    private org.springframework.data.mongodb.core.geo.GeoJsonPoint currentLocation;
    private Integer estimatedTime;
    private LocalDateTime actualDeliveryTime;
    
    // Phí và Thanh toán
    private String paymentMethod;
    private BigDecimal shippingFee;
    private BigDecimal codAmount;
    
    // Ghi chú
    private String deliveryNotes;
    private String failureReason;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public static ShipmentResponse fromEntity(Shipment shipment) {
        return ShipmentResponse.builder()
                .id(shipment.getId())
                .orderId(shipment.getOrderId())
                .customerInfo(shipment.getCustomerInfo())
                .deliveryInfo(shipment.getDeliveryInfo())
                .packageDescription(shipment.getPackageDescription())
                .shipper(shipment.getShipper())
                .status(shipment.getStatus())
                // logs sẽ được set từ Service layer nếu cần
                .currentLocation(shipment.getCurrentLocation())
                .estimatedTime(shipment.getEstimatedTime())
                .actualDeliveryTime(shipment.getActualDeliveryTime())
                .paymentMethod(shipment.getPaymentMethod())
                .shippingFee(shipment.getShippingFee())
                .codAmount(shipment.getCodAmount())
                .deliveryNotes(shipment.getDeliveryNotes())
                .failureReason(shipment.getFailureReason())
                .createdAt(shipment.getCreatedAt())
                .updatedAt(shipment.getUpdatedAt())
                .build();
    }
}

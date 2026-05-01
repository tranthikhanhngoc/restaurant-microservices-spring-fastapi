package com.example.shipping_service.dto.response;

import com.example.shipping_service.entity.*;
import com.example.shipping_service.entity.enums.ShippingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShippingWithLogsDto {
    
    // Các trường từ collection "shippings"
    private String id;
    private String orderId;
    private ShippingStatus status;
    private String packageDescription;
    
    private CustomerInfo customerInfo;
    private DeliveryInfo deliveryInfo;
    private ShipperInfo shipper;
    
    private String paymentMethod;
    private BigDecimal shippingFee;
    private BigDecimal codAmount;
    
    private GeoJsonPoint currentLocation;
    private Integer estimatedTime;
    private LocalDateTime actualDeliveryTime;
    private String deliveryNotes;
    private String failureReason;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    private List<ShippingLog.LogEntry> logs;
}

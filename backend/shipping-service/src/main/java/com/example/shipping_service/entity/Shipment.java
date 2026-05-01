package com.example.shipping_service.entity;

import com.example.shipping_service.entity.enums.ShippingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Entity chính - Đơn giao hàng
 * Collection: shippings
 */
@Document(collection = "shippings")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Shipment {
    
    @Id
    private String id;          // Mã vận đơn (SHIP-...)
    
    @Indexed(unique = true)
    private String orderId;     // Móc vào Order Service

    @Indexed
    private String orderCode;    // Mã đơn thực tế (ORD-...)
    
    @Indexed
    private ShippingStatus status; // Enum: IDLE, ASSIGNING, ...
    
    // 1. GIAO CÁI GÌ?
    private String packageDescription; // Tóm tắt hàng hóa
    
    // 2. GIAO CHO AI?
    private CustomerInfo customerInfo;
    
    // 3. GIAO Ở ĐÂU?
    private DeliveryInfo deliveryInfo;
    
    // 3b. LẤY HÀNG Ở ĐÂU? (Đã gỡ bỏ pickupInfo)
    
    // 4. THU BAO NHIÊU TIỀN?
    private String paymentMethod;      // COD | PREPAID
    private BigDecimal shippingFee;
    private BigDecimal codAmount;      // Con số QUAN TRỌNG NHẤT
    
    // 5. THÔNG TIN TÀI XẾ
    private ShipperInfo shipper;
    
    // ==================== CÁC TRƯỜNG GIỮ LẠI (TRACKING NỘI BỘ) ====================
    private Integer estimatedTime;           // Phút dự kiến giao
    private LocalDateTime actualDeliveryTime;
    
    private org.springframework.data.mongodb.core.geo.GeoJsonPoint currentLocation;
    
    private String deliveryNotes;
    private String failureReason;
    
    // ==================== THỜI GIAN ====================
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
    
    // ==================== HELPER METHODS ====================
    public void updateLocation(GpsPoint point) {
        this.currentLocation = new org.springframework.data.mongodb.core.geo.GeoJsonPoint(point.getLongitude(), point.getLatitude());
    }
}

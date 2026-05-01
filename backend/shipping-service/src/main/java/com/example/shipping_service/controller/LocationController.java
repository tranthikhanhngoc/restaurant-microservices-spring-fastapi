package com.example.shipping_service.controller;

import com.example.shipping_service.dto.GpsLocation;
import com.example.shipping_service.service.ShippingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

/**
 * Controller xử lý WebSocket messages cho GPS tracking
 * 
 * Luồng hoạt động:
 * 1. Tài xế gửi vị trí đến: /app/shipping/track/{shipmentId}
 * 2. Server nhận, lưu vào MongoDB và broadcast đến: /topic/shipping/{shipmentId}
 * 3. Khách hàng đăng ký nhận tại: /topic/shipping/{shipmentId}
 */
@Controller
@Slf4j
@RequiredArgsConstructor
public class LocationController {
    
    private final ShippingService shippingService;

    /**
     * Nhận vị trí GPS từ tài xế và broadcast đến tất cả client đang theo dõi
     * 
     * @param shipmentId ID của shipment đang được giao
     * @param location Vị trí GPS hiện tại của tài xế
     * @return Vị trí GPS được broadcast đến subscribers
     * 
     * Ví dụ sử dụng:
     * - Tài xế gửi đến: /app/shipping/track/SHIP123
     * - Khách hàng nhận tại: /topic/shipping/SHIP123
     */
    @MessageMapping("/shipping/track/{shipmentId}")
    @SendTo("/topic/shipping/{shipmentId}")
    public GpsLocation broadcastLocation(
            @DestinationVariable String shipmentId,
            GpsLocation location) {
        
        // Thêm timestamp nếu client không gửi
        if (location.getTimestamp() == null) {
            location.setTimestamp(System.currentTimeMillis());
        }
        
        // Lưu vào MongoDB
        try {
            shippingService.updateLocation(shipmentId, location);
        } catch (Exception e) {
            log.error("Failed to save location for shipment {}: {}", shipmentId, e.getMessage());
        }
        
        log.debug("📍 Nhận vị trí shipment {}: lat={}, lng={}", 
                shipmentId, location.getLat(), location.getLng());
        
        return location;
    }
}

package com.example.shipping_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Embedded document - Vị trí GPS được lưu trong MongoDB
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GpsPoint {
    private Double latitude;
    private Double longitude;
    private Long timestamp;
    private LocalDateTime capturedAt;
    private String driverId;
}

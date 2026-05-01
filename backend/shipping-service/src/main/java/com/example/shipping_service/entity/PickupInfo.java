package com.example.shipping_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexType;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;

/**
 * Embedded document - Thông tin điểm lấy hàng (Nhà hàng)
 * Đây là Snapshot data: copy cứng vào lúc tạo vận đơn
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PickupInfo {
    private String restaurantName;       // Tên nhà hàng / chi nhánh
    private String pickupAddress;        // Địa chỉ text để shipper đọc
    private String pickupPhone;          // SĐT quán để shipper liên hệ khi cần

    @GeoSpatialIndexed(type = GeoSpatialIndexType.GEO_2DSPHERE)
    private GeoJsonPoint location;       // Chuẩn GeoJSON [Lng, Lat] - vị trí nhà hàng
}

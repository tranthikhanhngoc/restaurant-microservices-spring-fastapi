package com.example.shipping_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO chứa thông tin vị trí GPS
 * 
 * Được sử dụng để:
 * - Tài xế gửi vị trí hiện tại lên server
 * - Server broadcast vị trí đến khách hàng
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class GpsLocation {
    
    /**
     * Vĩ độ (latitude) - tọa độ Bắc-Nam
     * Ví dụ: 10.035 (Cần Thơ)
     */
    private Double lat;
    
    /**
     * Kinh độ (longitude) - tọa độ Đông-Tây
     * Ví dụ: 105.778 (Cần Thơ)
     */
    private Double lng;
    
    /**
     * Thời gian lấy tọa độ (Unix timestamp)
     * Giúp client biết độ mới của dữ liệu
     */
    private Long timestamp;
    
    /**
     * ID của tài xế (tùy chọn)
     * Dùng để hiển thị thông tin tài xế trên map
     */
    private String driverId;
    
    /**
     * Tên tài xế (tùy chọn)
     */
    private String driverName;
}

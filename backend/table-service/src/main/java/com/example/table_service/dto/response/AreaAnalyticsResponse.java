package com.example.table_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * DTO Response tổng hợp dữ liệu phân tích (analytics) cho dashboard khu vực (Area Dashboard).
 * 
 * Đối tượng này chứa đầy đủ thông tin cần thiết để vẽ các biểu đồ và hiển thị số liệu thống kê
 * trên giao diện quản lý nhà hàng, bao gồm:
 * - Tóm tắt tổng quan
 * - Thống kê chi tiết từng khu vực
 * - So sánh tỷ lệ lấp đầy (occupancy) theo thời gian
 * - Phân bố theo giờ trong ngày
 * - Xu hướng 3 ngày gần nhất
 * - So sánh đa chỉ số (radar chart)
 * - Doanh thu theo khu vực (hiện là placeholder vì chưa có order-service)
 * 
 * Sử dụng @Builder và @Data (Lombok) để dễ dàng tạo và truy cập dữ liệu.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AreaAnalyticsResponse {

    // === PHẦN TÓM TẮT TỔNG QUAN ===
    
    // Tỷ lệ lấp đầy trung bình của toàn bộ nhà hàng (tính theo %)
    private int averageOccupancy;
    
    // Khu vực có hiệu suất tốt nhất (tỷ lệ lấp đầy cao nhất)
    private AreaSummary bestArea;
    
    // Khu vực có hiệu suất kém nhất (tỷ lệ lấp đầy thấp nhất)
    private AreaSummary worstArea;
    
    // Tổng doanh thu toàn nhà hàng (hiện là String placeholder, sau này sẽ lấy từ order-service)
    private String totalRevenue;

    // === THỐNG KÊ CHI TIẾT TỪNG KHU VỰC ===
    private List<AreaStats> areaStats;

    // === DỮ LIỆU BIỂU ĐỒ SO SÁNH TỶ LỆ LẤP ĐẦY ===
    // So sánh occupancy hôm nay - hôm qua - tuần trước (theo khu vực)
    private OccupancyComparisonData occupancyComparison;

    // === DỮ LIỆU BIỂU ĐỒ PHÂN BỐ THEO GIỜ ===
    // Map<AreaId, Map<Giờ (HH:00), Tỷ lệ lấp đầy %>>
    // Ví dụ: "area001" -> {"08:00": 10, "09:00": 25, ..., "22:00": 80}
    private Map<String, Map<String, Integer>> hourlyOccupancy;

    // === DỮ LIỆU XU HƯỚNG 3 NGÀY GẦN NHẤT ===
    // Danh sách xu hướng tỷ lệ lấp đầy theo ngày (hôm nay, hôm qua, 2 ngày trước)
    private List<TrendData> trends;

    // === DỮ LIỆU BIỂU ĐỒ RADAR (SO SÁNH ĐA CHỈ SỐ) ===
    // Mỗi khu vực có các chỉ số: occupancy, revenue, customerRating,...
    private List<RadarMetrics> radarData;

    // === DỮ LIỆU DOANH THU THEO KHU VỰC (PLACEHOLDER) ===
    private List<RevenueData> revenueData;

    /**
     * Tóm tắt thông tin một khu vực (dùng cho best/worst area)
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AreaSummary {
        private String id;              // ID khu vực
        private String name;            // Tên khu vực
        private int occupancyRate;      // Tỷ lệ lấp đầy (%)
    }

    /**
     * Thống kê chi tiết một khu vực (dùng trong danh sách areaStats)
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AreaStats {
        private String id;
        private String name;
        private int totalTables;        // Tổng số bàn
        private int occupiedTables;     // Số bàn đang có khách
        private int availableTables;    // Số bàn trống
        private int reservedTables;     // Số bàn đã đặt trước
        private int cleaningTables;     // Số bàn đang dọn dẹp
        private int occupancyRate;      // Tỷ lệ lấp đầy (%)
    }

    /**
     * Dữ liệu so sánh occupancy theo 3 mốc thời gian
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OccupancyComparisonData {
        private Map<String, Integer> today;     // areaId -> occupancy %
        private Map<String, Integer> yesterday;
        private Map<String, Integer> lastWeek;
    }

    /**
     * Một điểm dữ liệu xu hướng (mỗi ngày)
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TrendData {
        private String date;                    // Ngày (yyyy-MM-dd)
        private String label;                   // Nhãn hiển thị: "Hôm nay", "Hôm qua", "2 ngày trước"
        private Map<String, Integer> areaOccupancy; // areaId -> occupancy %
    }

    /**
     * Dữ liệu cho biểu đồ radar (so sánh đa chiều giữa các khu vực)
     * Các chỉ số hiện tại là placeholder, sau này sẽ lấy từ dữ liệu thực tế
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RadarMetrics {
        private String areaId;
        private String areaName;
        private int occupancy;          // Tỷ lệ lấp đầy (%)
        private int revenue;            // Doanh thu (placeholder)
        private int customerRating;     // Đánh giá khách hàng (placeholder, ví dụ: 4.5/5 * 20)
        private int peakHours;          // Số giờ cao điểm (placeholder)
        private int tableTurnover;      // Vòng quay bàn trung bình (placeholder)
    }

    /**
     * Dữ liệu doanh thu phân loại theo khu vực (placeholder)
     * Đơn vị: triệu VNĐ
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RevenueData {
        private String areaId;
        private String areaName;
        private int food;       // Doanh thu đồ ăn
        private int drinks;     // Doanh thu đồ uống
        private int services;   // Doanh thu dịch vụ khác (phụ thu, karaoke,...)
    }
}
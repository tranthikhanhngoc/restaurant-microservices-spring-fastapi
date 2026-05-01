package com.example.table_service.service;

import com.example.table_service.dto.request.CreateAreaRequest;
import com.example.table_service.dto.response.AreaAnalyticsResponse;
import com.example.table_service.dto.response.AreaResponse;
import com.example.table_service.entity.Area;
import com.example.table_service.entity.enums.TableStatus;
import com.example.table_service.exception.DuplicateResourceException;
import com.example.table_service.exception.ResourceNotFoundException;
import com.example.table_service.repository.AreaRepository;
import com.example.table_service.config.AreaAnalyticsDto;
import com.example.table_service.config.OrderServiceClient;
import com.example.table_service.repository.TableRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service layer xử lý toàn bộ logic nghiệp vụ liên quan đến **Khu vực (Area)**.
 * 
 * Class này chịu trách nhiệm:
 * - CRUD khu vực (tạo, đọc, cập nhật, xóa mềm)
 * - Upload và quản lý hình ảnh khu vực qua Cloudinary
 * - Tính toán và cung cấp dữ liệu analytics chi tiết cho dashboard (tỷ lệ lấp đầy, thống kê bàn, xu hướng, radar chart,...)
 * 
 * Sử dụng @Transactional cho các phương thức thay đổi dữ liệu để đảm bảo tính nhất quán.
 */
@Service
@RequiredArgsConstructor
public class AreaService {

    private final AreaRepository areaRepository;
    private final TableRepository tableRepository;
    private final CloudinaryService cloudinaryService;  // Service xử lý upload ảnh lên Cloudinary
    private final OrderServiceClient orderServiceClient;

    /**
     * LẤY DANH SÁCH TẤT CẢ KHU VỰC ĐANG HOẠT ĐỘNG
     * Sắp xếp theo sortOrder tăng dần
     * 
     * @return Danh sách AreaResponse (bao gồm số lượng bàn đang active)
     */
    public List<AreaResponse> getAllAreas(boolean includeInactive) {
        List<Area> areas = includeInactive ?
                areaRepository.findAllByOrderBySortOrderAsc() :
                areaRepository.findByIsActiveTrueOrderBySortOrderAsc();

        // Tối ưu N+1: Lấy tất cả bàn đang active và đếm theo areaId bằng Stream (chỉ 1 query) thay vì count trong vòng lặp vòng quanh từng Area
        java.util.List<com.example.table_service.entity.RestaurantTable> allTables = tableRepository.findAll(); 
        // Note: we can just use findAll or findByIsActiveTrue to compute the counts. But AreaResponse just needs table count
        java.util.Map<String, Long> tableCountByArea = allTables.stream()
                .filter(t -> t.isActive() && t.getAreaId() != null)
                .collect(Collectors.groupingBy(com.example.table_service.entity.RestaurantTable::getAreaId, Collectors.counting()));

        return areas.stream()
                .map(area -> AreaResponse.from(area, tableCountByArea.getOrDefault(area.getId(), 0L)))
                .collect(Collectors.toList());
    }

    /**
     * LẤY CHI TIẾT MỘT KHU VỰC THEO ID
     * 
     * @param id ID khu vực (UUID dạng String)
     * @return AreaResponse đầy đủ thông tin
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    public AreaResponse getAreaById(String id) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + id));
        return toResponse(area);
    }

    /**
     * TẠO KHU VỰC MỚI
     * Hỗ trợ upload ảnh (nếu có)
     * 
     * @param request DTO chứa thông tin khu vực mới
     * @param file File ảnh (MultipartFile) - optional
     * @return AreaResponse của khu vực vừa tạo
     */
    @Transactional
    public AreaResponse createArea(CreateAreaRequest request, MultipartFile file) {
        // Kiểm tra tên khu vực đã tồn tại chưa
        if (areaRepository.existsByName(request.getName())) {
            throw new DuplicateResourceException("Khu vực với tên '" + request.getName() + "' đã tồn tại");
        }

        String imageUrl = null;
        if (file != null && !file.isEmpty()) {
            imageUrl = cloudinaryService.uploadImage(file);  // Upload lên Cloudinary và lấy URL public
        }

        Area area = Area.builder()
                .name(request.getName())
                .description(request.getDescription())
                .sortOrder(request.getSortOrder())
                .imageUrl(imageUrl)
                .isActive(true)
                .build();

        area = areaRepository.save(area);
        return toResponse(area);
    }

    /**
     * CẬP NHẬT THÔNG TIN KHU VỰC
     * Có thể cập nhật ảnh mới (nếu gửi file)
     * 
     * @param id ID khu vực cần cập nhật
     * @param request DTO chứa thông tin cập nhật
     * @param file File ảnh mới (optional)
     * @return AreaResponse sau khi cập nhật
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    @Transactional
    public AreaResponse updateArea(String id, CreateAreaRequest request, MultipartFile file) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + id));

        // Kiểm tra nếu đổi tên: tên mới không được trùng với khu vực khác
        if (!area.getName().equals(request.getName()) && areaRepository.existsByName(request.getName())) {
            throw new DuplicateResourceException("Khu vực với tên '" + request.getName() + "' đã tồn tại");
        }

        area.setName(request.getName());
        area.setDescription(request.getDescription());
        area.setSortOrder(request.getSortOrder());

        if (file != null && !file.isEmpty()) {
            String imageUrl = cloudinaryService.uploadImage(file);
            area.setImageUrl(imageUrl);  // Thay thế URL ảnh cũ
        }

        area = areaRepository.save(area);
        return toResponse(area);
    }

    /**
     * XÓA MỀM KHU VỰC (SOFT DELETE)
     * Chỉ set isActive = false, không xóa vật lý bản ghi
     * 
     * @param id ID khu vực cần xóa
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    @Transactional
    public void deleteArea(String id) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + id));

        area.setActive(false);
        areaRepository.save(area);
    }

    /**
     * MỞ KHÓA KHU VỰC (UNLOCK)
     * Set isActive = true
     * 
     * @param id ID khu vực cần mở khóa
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    @Transactional
    public void unlockArea(String id) {
        Area area = areaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + id));

        area.setActive(true);
        areaRepository.save(area);
    }

    /**
     * LẤY DỮ LIỆU PHÂN TÍCH (ANALYTICS) TOÀN BỘ KHU VỰC
     * Dùng cho dashboard: tổng quan, biểu đồ occupancy, xu hướng, radar, doanh thu (placeholder)
     * 
     * Hiện tại nhiều phần dữ liệu là **simulated** (random) vì chưa tích hợp order/booking service
     * 
     * @return AreaAnalyticsResponse chứa đầy đủ dữ liệu cho frontend vẽ chart
     */
    public AreaAnalyticsResponse getAnalytics() {
        List<Area> areas = areaRepository.findByIsActiveTrueOrderBySortOrderAsc();

        if (areas.isEmpty()) {
            return AreaAnalyticsResponse.builder()
                    .averageOccupancy(0)
                    .areaStats(Collections.emptyList())
                    .build();
        }

        // === TÍNH THỐNG KÊ CHI TIẾT TỪNG KHU VỰC ===
        List<AreaAnalyticsResponse.AreaStats> areaStatsList = new ArrayList<>();
        Map<String, Integer> todayOccupancy = new HashMap<>();
        Map<String, Integer> yesterdayOccupancy = new HashMap<>();
        Map<String, Integer> lastWeekOccupancy = new HashMap<>();

        int totalOccupancy = 0;
        AreaAnalyticsResponse.AreaSummary bestArea = null;
        AreaAnalyticsResponse.AreaSummary worstArea = null;

        for (Area area : areas) {
            // Đếm số bàn theo các tiêu chí
            long totalTables = tableRepository.countByAreaIdAndIsActiveTrue(area.getId());
            long occupiedTables = tableRepository.countByAreaIdAndStatusAndIsActiveTrue(area.getId(), TableStatus.OCCUPIED);
            long availableTables = tableRepository.countByAreaIdAndStatusAndIsActiveTrue(area.getId(), TableStatus.AVAILABLE);
            long reservedTables = tableRepository.countByAreaIdAndStatusAndIsActiveTrue(area.getId(), TableStatus.RESERVED);
            long dirtyTables = tableRepository.countByAreaIdAndStatusAndIsActiveTrue(area.getId(), TableStatus.DIRTY);

            int occupancyRate = totalTables > 0 ? (int) ((occupiedTables * 100) / totalTables) : 0;

            AreaAnalyticsResponse.AreaStats stats = AreaAnalyticsResponse.AreaStats.builder()
                    .id(area.getId())
                    .name(area.getName())
                    .totalTables((int) totalTables)
                    .occupiedTables((int) occupiedTables)
                    .availableTables((int) availableTables)
                    .reservedTables((int) reservedTables)
                    .cleaningTables((int) dirtyTables)
                    .occupancyRate(occupancyRate)
                    .build();

            areaStatsList.add(stats);
            totalOccupancy += occupancyRate;

            // Theo dõi khu vực tốt nhất / kém nhất
            AreaAnalyticsResponse.AreaSummary summary = AreaAnalyticsResponse.AreaSummary.builder()
                    .id(area.getId())
                    .name(area.getName())
                    .occupancyRate(occupancyRate)
                    .build();

            if (bestArea == null || occupancyRate > bestArea.getOccupancyRate()) {
                bestArea = summary;
            }
            if (worstArea == null || occupancyRate < worstArea.getOccupancyRate()) {
                worstArea = summary;
            }

            // Dữ liệu so sánh occupancy (hiện simulated)
            todayOccupancy.put(area.getId(), occupancyRate);
            yesterdayOccupancy.put(area.getId(), Math.max(0, occupancyRate - (int)(Math.random() * 10)));
            lastWeekOccupancy.put(area.getId(), Math.max(0, occupancyRate - (int)(Math.random() * 15)));
        }

        int averageOccupancy = areas.size() > 0 ? totalOccupancy / areas.size() : 0;

        // === GIỌI SANG ORDER SERVICE LẤY DỮ LIỆU THỰC TẾ ===
        List<String> areaIds = areas.stream().map(Area::getId).collect(Collectors.toList());
        AreaAnalyticsDto orderData = orderServiceClient.getAreaAnalytics(areaIds);

        // === TRẢ VỀ DTO HOÀN CHỈNH LỒNG DỮ LIỆU TỪ FEIGN CLIENT ===
        return AreaAnalyticsResponse.builder()
                .averageOccupancy(averageOccupancy)
                .bestArea(bestArea)
                .worstArea(worstArea)
                .totalRevenue(orderData.getTotalRevenue() != null ? orderData.getTotalRevenue() : "0")
                .areaStats(areaStatsList)
                .occupancyComparison(AreaAnalyticsResponse.OccupancyComparisonData.builder()
                        .today(todayOccupancy)
                        .yesterday(yesterdayOccupancy)
                        .lastWeek(lastWeekOccupancy)
                        .build())
                .hourlyOccupancy(orderData.getHourlyOccupancy() != null ? orderData.getHourlyOccupancy() : Collections.emptyMap())
                .trends(orderData.getTrends() != null ? orderData.getTrends() : Collections.emptyList())
                .radarData(orderData.getRadarData() != null ? orderData.getRadarData() : Collections.emptyList())
                .revenueData(orderData.getRevenueData() != null ? orderData.getRevenueData() : Collections.emptyList())
                .build();
    }

    /**
     * Xây dựng dữ liệu occupancy theo giờ trong ngày (simulated dựa trên pattern nhà hàng)
     */
    private Map<String, Map<String, Integer>> buildHourlyOccupancy(List<Area> areas, List<AreaAnalyticsResponse.AreaStats> stats) {
        String[] hours = {"6AM", "8AM", "10AM", "12PM", "2PM", "4PM", "6PM", "8PM", "10PM"};
        // Hệ số nhân theo giờ điển hình (cao điểm trưa/tối)
        double[] patterns = {0.2, 0.4, 0.6, 1.0, 0.7, 0.5, 0.85, 1.0, 0.5};

        Map<String, Map<String, Integer>> hourlyData = new LinkedHashMap<>();

        for (int i = 0; i < hours.length; i++) {
            Map<String, Integer> hourValues = new HashMap<>();
            for (AreaAnalyticsResponse.AreaStats areaStat : stats) {
                int baseOccupancy = areaStat.getOccupancyRate();
                int hourlyValue = (int) Math.min(100, baseOccupancy * patterns[i] + (Math.random() * 10));
                hourValues.put(areaStat.getId(), hourlyValue);
            }
            hourlyData.put(hours[i], hourValues);
        }

        return hourlyData;
    }

    /**
     * Xây dựng dữ liệu xu hướng occupancy 3 ngày gần nhất (simulated)
     */
    private List<AreaAnalyticsResponse.TrendData> buildTrendsData(List<Area> areas, List<AreaAnalyticsResponse.AreaStats> stats) {
        List<AreaAnalyticsResponse.TrendData> trends = new ArrayList<>();
        LocalDate today = LocalDate.now();
        String[] labels = {"2 ngày trước", "Hôm qua", "Hôm nay"};

        for (int i = 0; i < 3; i++) {
            Map<String, Integer> areaOccupancy = new HashMap<>();
            for (AreaAnalyticsResponse.AreaStats areaStat : stats) {
                int base = areaStat.getOccupancyRate();
                int variation = (2 - i) * 5; // Ngày cũ hơn thì biến động lớn hơn
                int value = Math.max(0, Math.min(100, base - variation + (int)(Math.random() * 5)));
                areaOccupancy.put(areaStat.getId(), value);
            }

            trends.add(AreaAnalyticsResponse.TrendData.builder()
                    .date(today.minusDays(2 - i).format(DateTimeFormatter.ISO_DATE))
                    .label(labels[i])
                    .areaOccupancy(areaOccupancy)
                    .build());
        }

        return trends;
    }

    /**
     * Xây dựng dữ liệu radar chart (so sánh đa chỉ số) - hiện simulated
     */
    private List<AreaAnalyticsResponse.RadarMetrics> buildRadarData(List<Area> areas, List<AreaAnalyticsResponse.AreaStats> stats) {
        List<AreaAnalyticsResponse.RadarMetrics> radarData = new ArrayList<>();

        for (AreaAnalyticsResponse.AreaStats areaStat : stats) {
            int occupancy = areaStat.getOccupancyRate();
            radarData.add(AreaAnalyticsResponse.RadarMetrics.builder()
                    .areaId(areaStat.getId())
                    .areaName(areaStat.getName())
                    .occupancy(occupancy)
                    .revenue(Math.min(100, occupancy + (int)(Math.random() * 15))) // Placeholder
                    .customerRating(70 + (int)(Math.random() * 25)) // 70-95
                    .peakHours(Math.min(100, occupancy - 10 + (int)(Math.random() * 20)))
                    .tableTurnover(60 + (int)(Math.random() * 30)) // 60-90
                    .build());
        }

        return radarData;
    }

    /**
     * Xây dựng dữ liệu doanh thu theo khu vực - hiện là placeholder
     */
    private List<AreaAnalyticsResponse.RevenueData> buildRevenueData(List<Area> areas) {
        List<AreaAnalyticsResponse.RevenueData> revenueData = new ArrayList<>();

        for (Area area : areas) {
            revenueData.add(AreaAnalyticsResponse.RevenueData.builder()
                    .areaId(area.getId())
                    .areaName(area.getName())
                    .food(25 + (int)(Math.random() * 30))
                    .drinks(15 + (int)(Math.random() * 25))
                    .services(5 + (int)(Math.random() * 15))
                    .build());
        }

        return revenueData;
    }

    /**
     * Chuyển đổi entity Area sang DTO AreaResponse
     * Tự động tính thêm số lượng bàn active trong khu vực
     */
    private AreaResponse toResponse(Area area) {
        long tableCount = tableRepository.countByAreaIdAndIsActiveTrue(area.getId());
        return AreaResponse.from(area, tableCount);
    }
}
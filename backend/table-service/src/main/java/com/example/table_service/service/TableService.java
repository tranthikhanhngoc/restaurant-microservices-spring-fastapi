package com.example.table_service.service;

import com.example.table_service.dto.request.ConnectTableRequest;
import com.example.table_service.dto.request.CreateTableRequest;
import com.example.table_service.dto.request.InitializeGridRequest;
import com.example.table_service.dto.request.UpdateStatusRequest;
import com.example.table_service.dto.response.AnalyticsSummaryResponse;
import com.example.table_service.dto.response.ConnectTableResponse;
import com.example.table_service.dto.response.TableResponse;
import com.example.table_service.entity.Area;
import com.example.table_service.entity.RestaurantTable;
import com.example.table_service.entity.TableCategory;
import com.example.table_service.entity.enums.TableStatus;
import com.example.table_service.event.TableConnectedEvent;
import com.example.table_service.exception.DuplicateResourceException;
import com.example.table_service.exception.ResourceNotFoundException;
import com.example.table_service.repository.AreaRepository;
import com.example.table_service.repository.TableCategoryRepository;
import com.example.table_service.repository.TableRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service layer chính xử lý toàn bộ logic nghiệp vụ liên quan đến **Bàn
 * (RestaurantTable)**.
 * 
 * Class này chịu trách nhiệm:
 * - CRUD cho bàn (tạo đơn, cập nhật, xóa mềm, cập nhật trạng thái riêng)
 * - Lấy danh sách bàn theo nhiều tiêu chí (tất cả, theo khu vực, theo trạng
 * thái)
 * - Tìm bàn qua ID hoặc mã QR (hỗ trợ khách quét mã tại bàn)
 * - Khởi tạo hàng loạt bàn theo lưới (grid) cho một khu vực
 * - Cung cấp thống kê tổng quan về bàn (analytics summary)
 * 
 * Tất cả các thay đổi dữ liệu đều được bao bọc bởi @Transactional để đảm bảo
 * tính nhất quán.
 * Validation tồn tại khu vực/loại bàn được thực hiện trước khi tạo/cập nhật.
 */
@Service
@RequiredArgsConstructor
public class TableService {

    private final TableRepository tableRepository;
    private final AreaRepository areaRepository;
    private final TableCategoryRepository categoryRepository;
    private final KafkaProducerService kafkaProducerService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * LẤY DANH SÁCH TẤT CẢ BÀN ĐANG HOẠT ĐỘNG
     * Sắp xếp theo sortOrder tăng dần
     * 
     * @return Danh sách TableResponse (bao gồm tên khu vực và loại bàn)
     */
    public List<TableResponse> getAllTables() {
        return toResponseList(tableRepository.findByIsActiveTrueOrderBySortOrderAsc());
    }

    /**
     * LẤY DANH SÁCH BÀN THEO KHU VỰC
     * 
     * @param areaId ID khu vực
     * @return Danh sách bàn thuộc khu vực đó (nếu khu vực tồn tại)
     * @throws ResourceNotFoundException nếu khu vực không tồn tại
     */
    public List<TableResponse> getTablesByArea(String areaId) {
        // Kiểm tra khu vực tồn tại trước để báo lỗi rõ ràng
        if (!areaRepository.existsById(areaId)) {
            throw new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + areaId);
        }

        return toResponseList(tableRepository.findByAreaIdAndIsActiveTrue(areaId));
    }

    /**
     * LẤY DANH SÁCH BÀN THEO TRẠNG THÁI
     * Ví dụ: tất cả bàn AVAILABLE, OCCUPIED, RESERVED,...
     * 
     * @param status Trạng thái bàn (enum TableStatus)
     * @return Danh sách bàn có trạng thái tương ứng
     */
    public List<TableResponse> getTablesByStatus(TableStatus status) {
        return toResponseList(tableRepository.findByStatusAndIsActiveTrue(status));
    }

    /**
     * LẤY CHI TIẾT MỘT BÀN THEO ID
     * 
     * @param id ID bàn (UUID dạng String)
     * @return TableResponse đầy đủ thông tin
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    public TableResponse getTableById(String id) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với ID: " + id));
        return toResponse(table);
    }

    /**
     * TÌM BÀN THEO MÃ QR TOKEN
     * Endpoint này thường được gọi khi khách quét QR tại bàn để xem menu, đặt
     * món,...
     * 
     * @param qrCodeToken Mã QR độc nhất của bàn
     * @return TableResponse của bàn tương ứng
     * @throws ResourceNotFoundException nếu mã QR không hợp lệ
     */
    public TableResponse getTableByQrCode(String qrCodeToken) {
        RestaurantTable table = tableRepository.findByQrCodeToken(qrCodeToken)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với mã QR: " + qrCodeToken));
        return toResponse(table);
    }

    /**
     * TẠO MỘT BÀN MỚI
     * 
     * @param request DTO chứa thông tin bàn (tên, loại hình, sức chứa, khu vực,
     *                loại bàn,...)
     * @return TableResponse của bàn vừa tạo
     * @throws ResourceNotFoundException nếu khu vực hoặc loại bàn không tồn tại
     */
    @Transactional
    public TableResponse createTable(CreateTableRequest request) {
        // Kiểm tra khu vực tồn tại
        if (!areaRepository.existsById(request.getAreaId())) {
            throw new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + request.getAreaId());
        }

        String resolvedCategoryId = getOrDefaultCategoryId(request.getCategoryId());

        RestaurantTable table = RestaurantTable.builder()
                .name(request.getName())
                .categoryId(resolvedCategoryId)
                .areaId(request.getAreaId())
                .sortOrder(request.getSortOrder())
                .status(TableStatus.AVAILABLE) // Mặc định là trống khi tạo mới
                .qrCodeToken(generateQrCodeToken()) // Sinh token QR độc nhất
                .isActive(true)
                .build();

        table = tableRepository.save(table);
        return toResponse(table);
    }

    /**
     * CẬP NHẬT THÔNG TIN BÀN
     * 
     * @param id      ID bàn cần cập nhật
     * @param request DTO chứa thông tin cập nhật
     * @return TableResponse sau khi cập nhật
     * @throws ResourceNotFoundException nếu bàn/khu vực/loại bàn không tồn tại
     */
    @Transactional
    public TableResponse updateTable(String id, CreateTableRequest request) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với ID: " + id));

        if (!areaRepository.existsById(request.getAreaId())) {
            throw new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + request.getAreaId());
        }

        String resolvedCategoryId = getOrDefaultCategoryId(request.getCategoryId());

        table.setName(request.getName());
        table.setCategoryId(resolvedCategoryId);
        table.setAreaId(request.getAreaId());
        table.setSortOrder(request.getSortOrder());

        table = tableRepository.save(table);
        return toResponse(table);
    }

    /**
     * CẬP NHẬT RIÊNG TRẠNG THÁI BÀN
     * Thường dùng khi nhân viên check-in, check-out, dọn bàn,...
     * 
     * @param id      ID bàn
     * @param request DTO chỉ chứa trạng thái mới
     * @return TableResponse sau khi cập nhật
     * @throws ResourceNotFoundException nếu không tìm thấy bàn
     */
    @Transactional
    public TableResponse updateTableStatus(String id, UpdateStatusRequest request) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với ID: " + id));

        table.setStatus(request.getStatus());
        table = tableRepository.save(table);

        TableResponse response = toResponse(table);
        messagingTemplate.convertAndSend("/topic/tables", response);
        return response;
    }

    /**
     * GIẢI PHÓNG BÀN QUÁ HẠN (Được gọi từ Scheduler)
     * Đổi trạng thái từ OCCUPIED về AVAILABLE và xoá thời hạn
     */
    @Transactional
    public void releaseExpiredTables() {
        List<RestaurantTable> expiredTables = tableRepository.findByStatusAndIsActiveTrue(TableStatus.OCCUPIED)
                .stream()
                .filter(t -> t.getOccupiedUntil() != null && t.getOccupiedUntil().isBefore(LocalDateTime.now()))
                .collect(Collectors.toList());

        for (RestaurantTable table : expiredTables) {
            table.setStatus(TableStatus.AVAILABLE);
            table.setOccupiedUntil(null);
            table.setCurrentOrderId(null);
            
            table = tableRepository.save(table);
            
            // Thông báo WebSocket
            TableResponse response = toResponse(table);
            messagingTemplate.convertAndSend("/topic/tables", response);
        }
    }

    /**
     * XÓA MỀM BÀN (SOFT DELETE)
     * Set isActive = false, giữ lại dữ liệu cho báo cáo/lịch sử
     * 
     * @param id ID bàn cần xóa
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    @Transactional
    public void deleteTable(String id) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với ID: " + id));

        table.setActive(false);
        tableRepository.save(table);
    }

    /**
     * KẾT NỐI BÀN QUA QR CODE
     * Được gọi khi khách quét QR tại bàn.
     * Luồng:
     * 1. Tìm bàn theo ID
     * 2. Xác thực qrCodeToken khớp với DB
     * 3. Cập nhật status bàn → OCCUPIED
     * 4. Publish Kafka event "table-connected" → order-service tạo DINE_IN Order
     *
     * @param tableId ID bàn
     * @param request chứa qrCodeToken từ QR
     * @return ConnectTableResponse với tableId, tableName, areaName
     * @throws ResourceNotFoundException nếu bàn không tồn tại
     * @throws IllegalArgumentException  nếu token QR không khớp
     */
    @Transactional
    public ConnectTableResponse connectTable(String tableId, ConnectTableRequest request) {
        RestaurantTable table = tableRepository.findById(tableId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với ID: " + tableId));

        // Xác thực token
        if (!request.qrCodeToken().equals(table.getQrCodeToken())) {
            throw new IllegalArgumentException("Mã QR không hợp lệ hoặc đã hết hạn");
        }

        // Kiểm tra trạng thái bàn — CHỈ cho phép kết nối nếu bàn đang AVAILABLE (Sẵn sàng)
        if (table.getStatus() != TableStatus.AVAILABLE) {
            String message = switch (table.getStatus()) {
                case OCCUPIED -> "Bàn " + table.getName() + " hiện đang có khách. Vui lòng chọn bàn khác hoặc liên hệ nhân viên.";
                case DIRTY -> "Bàn " + table.getName() + " đang được dọn dẹp. Vui lòng đợi hoặc liên hệ nhân viên.";
                case RESERVED -> "Bàn " + table.getName() + " đã được đặt trước. Vui lòng liên hệ nhân viên để check-in.";
                default -> "Bàn " + table.getName() + " hiện không thể kết nối qua QR.";
            };
            throw new DuplicateResourceException(message);
        }

        // Lấy tên khu vực
        String areaName = null;
        if (table.getAreaId() != null) {
            areaName = areaRepository.findById(table.getAreaId())
                    .map(Area::getName)
                    .orElse(null);
        }

        // Cập nhật trạng thái bàn → OCCUPIED và set thời gian bận (mặc định 2 tiếng)
        table.setStatus(TableStatus.OCCUPIED);
        table.setOccupiedUntil(LocalDateTime.now().plusHours(2));
        tableRepository.save(table);

        // Publish Kafka event → order-service sẽ tạo DINE_IN Order
        TableConnectedEvent event = TableConnectedEvent.builder()
                .tableId(table.getId())
                .tableName(table.getName())
                .areaName(areaName)
                .areaId(table.getAreaId())
                .qrCodeToken(table.getQrCodeToken())
                .connectedAt(LocalDateTime.now())
                .customerId(request.customerId())
                .customerName(request.customerName())
                .build();
        kafkaProducerService.publishTableConnected(event);

        return new ConnectTableResponse(
                table.getId(),
                table.getName(),
                areaName,
                "Kết nối bàn thành công!");
    }

    /**
     * TẠO LẠI MÃ QR CHO BÀN
     * Sinh token QR mới và cập nhật vào database
     * Dùng khi cần đổi mới mã QR (ví dụ: token cũ bị lộ, cần bảo mật lại)
     * 
     * @param id ID bàn cần tạo lại mã QR
     * @return TableResponse với qrCodeToken mới
     * @throws ResourceNotFoundException nếu không tìm thấy bàn
     */
    @Transactional
    public TableResponse regenerateQrCode(String id) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bàn với ID: " + id));

        // Sinh token QR mới
        String newQrToken = generateQrCodeToken();
        table.setQrCodeToken(newQrToken);

        table = tableRepository.save(table);
        return toResponse(table);
    }

    /**
     * KHỞI TẠO HÀNG LOẠT BÀN THEO LƯỚI (GRID LAYOUT)
     * Hữu ích khi setup khu vực mới: tạo nhanh nhiều bàn theo hàng/cột
     * 
     * @param areaId  ID khu vực
     * @param request DTO chứa thông tin lưới (số hàng, số cột, tiền tố tên, loại
     *                bàn, sức chứa mặc định,...)
     * @return Danh sách TableResponse của các bàn vừa tạo
     * @throws ResourceNotFoundException nếu khu vực/loại bàn không tồn tại
     */
    @Transactional
    public List<TableResponse> initializeGrid(String areaId, InitializeGridRequest request) {
        if (!areaRepository.existsById(areaId)) {
            throw new ResourceNotFoundException("Không tìm thấy khu vực với ID: " + areaId);
        }

        String resolvedCategoryId = getOrDefaultCategoryId(request.getCategoryId());

        List<RestaurantTable> tables = new ArrayList<>();
        int totalCount = request.getRows() * request.getCols();

        for (int i = 1; i <= totalCount; i++) {
            String tableName = String.valueOf(i); // Chỉ lưu số: "1", "2", "3"...

            RestaurantTable table = RestaurantTable.builder()
                    .name(tableName)
                    .categoryId(resolvedCategoryId)
                    .areaId(areaId)
                    .sortOrder(i) // Thứ tự theo vị trí trong lưới
                    .status(TableStatus.AVAILABLE)
                    .qrCodeToken(generateQrCodeToken())
                    .isActive(true)
                    .build();

            tables.add(table);
        }

        List<RestaurantTable> savedTables = tableRepository.saveAll(tables);
        return toResponseList(savedTables);
    }

    /**
     * LẤY THỐNG KÊ TỔNG QUAN VỀ BÀN
     * Dùng cho dashboard: tổng số bàn, phân bố trạng thái, tỷ lệ lấp đầy,...
     * 
     * @return AnalyticsSummaryResponse chứa dữ liệu tổng hợp
     */
    public AnalyticsSummaryResponse getAnalyticsSummary() {
        long totalTables = tableRepository.count();
        long totalAreas = areaRepository.count();
        long totalCategories = categoryRepository.count();

        // Đếm số bàn theo từng trạng thái
        java.util.Map<String, Long> byStatus = new java.util.HashMap<>();
        byStatus.put("AVAILABLE", tableRepository.countByStatusAndIsActiveTrue(TableStatus.AVAILABLE));
        byStatus.put("OCCUPIED", tableRepository.countByStatusAndIsActiveTrue(TableStatus.OCCUPIED));
        byStatus.put("RESERVED", tableRepository.countByStatusAndIsActiveTrue(TableStatus.RESERVED));
        byStatus.put("DIRTY", tableRepository.countByStatusAndIsActiveTrue(TableStatus.DIRTY));

        // Tính tỷ lệ lấp đầy trung bình (% bàn đang occupied)
        long occupiedTables = byStatus.getOrDefault("OCCUPIED", 0L);
        double averageOccupancyRate = totalTables > 0 ? (double) occupiedTables / totalTables * 100 : 0.0;

        return AnalyticsSummaryResponse.builder()
                .totalTables(totalTables)
                .byStatus(byStatus)
                .totalAreas(totalAreas)
                .totalCategories(totalCategories)
                .averageOccupancyRate(averageOccupancyRate)
                .build();
    }

    /**
     * Sinh token QR độc nhất cho bàn
     * Hiện dùng UUID rút gọn (16 ký tự đầu, không dấu gạch ngang)
     * 
     * @return String token QR (ví dụ: a1b2c3d4e5f6g7h8)
     */
    private String generateQrCodeToken() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    /**
     * Chuyển đổi entity RestaurantTable sang DTO TableResponse
     * Tự động lấy thêm tên khu vực và tên loại bàn (nếu có)
     * 
     * @param table Entity bàn từ database
     * @return TableResponse đã build đầy đủ
     */
    private TableResponse toResponse(RestaurantTable table) {
        String categoryName = null;
        String areaName = null;
        int capacity = 4; // Default capacity if not set

        if (table.getCategoryId() != null) {
            TableCategory category = categoryRepository.findById(table.getCategoryId()).orElse(null);
            if (category != null) {
                categoryName = category.getName();
                capacity = category.getDefaultCapacity();
            }
        }

        if (table.getAreaId() != null) {
            areaName = areaRepository.findById(table.getAreaId())
                    .map(Area::getName)
                    .orElse(null);
        }

        return TableResponse.from(table, categoryName, areaName, capacity);
    }
    
    /**
     * Tìm hoặc tạo mặc định Bàn thường
     */
    private String getOrDefaultCategoryId(String requestedId) {
        if (requestedId != null && !requestedId.trim().isEmpty()) {
            if (!categoryRepository.existsById(requestedId)) {
                throw new ResourceNotFoundException("Không tìm thấy loại bàn với ID: " + requestedId);
            }
            return requestedId;
        }
        
        // Cố gắng tìm loại "Bàn thường"
        TableCategory defaultCategory = categoryRepository.findByName("Bàn thường").orElse(null);
        if (defaultCategory != null) {
            return defaultCategory.getId();
        }
        
        // Nếu chưa có, tiến hành tạo mới
        TableCategory newDefaultCategory = TableCategory.builder()
                .name("Bàn thường")
                .description("Bàn tiêu chuẩn không tính phụ phí")
                .defaultCapacity(4)
                .surcharge(0.0)
                .isActive(true)
                .build();
        return categoryRepository.save(newDefaultCategory).getId();
    }

    /**
     * Chuyển đổi danh sách RestaurantTable sang Danh sách DTO TableResponse
     * Tối ưu hóa vấn đề N+1 Query bằng cách gom nhóm truy vấn Area và Category
     */
    private List<TableResponse> toResponseList(List<RestaurantTable> tables) {
        if (tables.isEmpty())
            return new ArrayList<>();

        java.util.Set<String> categoryIds = tables.stream()
                .map(RestaurantTable::getCategoryId)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());

        java.util.Set<String> areaIds = tables.stream()
                .map(RestaurantTable::getAreaId)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());

        java.util.Map<String, TableCategory> categoryMap = categoryIds.isEmpty() ? new java.util.HashMap<>()
                : categoryRepository.findAllById(categoryIds)
                        .stream().collect(Collectors.toMap(TableCategory::getId, category -> category));

        java.util.Map<String, String> areaMap = areaIds.isEmpty() ? new java.util.HashMap<>()
                : areaRepository.findAllById(areaIds)
                        .stream().collect(Collectors.toMap(Area::getId, Area::getName));

        return tables.stream()
                .map(table -> {
                    TableCategory category = table.getCategoryId() != null ? categoryMap.get(table.getCategoryId()) : null;
                    return TableResponse.from(
                            table,
                            category != null ? category.getName() : null,
                            table.getAreaId() != null ? areaMap.get(table.getAreaId()) : null,
                            category != null ? category.getDefaultCapacity() : 4);
                })
                .collect(Collectors.toList());
    }
}
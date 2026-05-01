package com.example.table_service.controller;

import com.example.table_service.dto.request.ConnectTableRequest;
import com.example.table_service.dto.request.CreateTableRequest;
import com.example.table_service.dto.request.InitializeGridRequest;
import com.example.table_service.dto.request.UpdateStatusRequest;
import com.example.table_service.dto.response.AnalyticsSummaryResponse;
import com.example.table_service.dto.response.ConnectTableResponse;
import com.example.table_service.dto.response.TableResponse;
import com.example.table_service.entity.enums.TableStatus;
import com.example.table_service.service.TableService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller chính xử lý tất cả các API liên quan đến **Quản lý bàn (RestaurantTable)**.
 * Tất cả endpoint đều nằm dưới prefix: /api/tables
 * 
 * Controller này cung cấp đầy đủ các chức năng:
 * - CRUD cơ bản cho từng bàn
 * - Lọc bàn theo khu vực / trạng thái
 * - Tìm bàn qua QR code (rất hữu ích cho khách quét mã tại bàn)
 * - Cập nhật trạng thái riêng (occupied, reserved, available,...)
 * - Khởi tạo hàng loạt bàn theo lưới (grid layout) cho một khu vực
 * - Thống kê tổng quan về bàn
 * 
 * Sử dụng DTO riêng để kiểm soát dữ liệu đầu vào/đầu ra, đảm bảo an toàn và rõ ràng.
 */
@RestController
@RequestMapping("/api/tables")
@RequiredArgsConstructor
@Tag(name = "Tables", description = "Quản lý bàn trong nhà hàng")  // Nhãn hiển thị trên Swagger UI
public class TableController {

    // Inject TableService qua constructor (Lombok @RequiredArgsConstructor)
    private final TableService tableService;

    /**
     * LẤY DANH SÁCH TẤT CẢ BÀN ĐANG HOẠT ĐỘNG
     * Chỉ trả về các bàn có isActive = true
     * 
     * @return Danh sách TableResponse
     */
    @Operation(summary = "Lấy danh sách bàn", description = "Lấy tất cả các bàn đang hoạt động")
    @GetMapping
    public ResponseEntity<List<TableResponse>> getAllTables() {
        return ResponseEntity.ok(tableService.getAllTables());
    }

    /**
     * LẤY DANH SÁCH BÀN THEO KHU VỰC
     * Hữu ích khi hiển thị sơ đồ bàn theo từng tầng/khu
     * 
     * @param areaId ID của khu vực (Area)
     * @return Danh sách bàn thuộc khu vực đó
     */
    @Operation(summary = "Lấy bàn theo khu vực", description = "Lấy danh sách bàn theo ID khu vực")
    @GetMapping("/area/{areaId}")
    public ResponseEntity<List<TableResponse>> getTablesByArea(@PathVariable String areaId) {
        return ResponseEntity.ok(tableService.getTablesByArea(areaId));
    }

    /**
     * LẤY DANH SÁCH BÀN THEO TRẠNG THÁI
     * Ví dụ: lấy tất cả bàn đang "AVAILABLE", "OCCUPIED", "RESERVED",...
     * 
     * @param status Trạng thái bàn (enum TableStatus)
     * @return Danh sách bàn có trạng thái tương ứng
     */
    @Operation(summary = "Lấy bàn theo trạng thái", description = "Lấy danh sách bàn theo trạng thái")
    @GetMapping("/status/{status}")
    public ResponseEntity<List<TableResponse>> getTablesByStatus(@PathVariable TableStatus status) {
        return ResponseEntity.ok(tableService.getTablesByStatus(status));
    }

    /**
     * LẤY CHI TIẾT MỘT BÀN THEO ID
     * 
     * @param id ID của bàn (thường là UUID dạng String)
     * @return TableResponse chứa thông tin chi tiết
     */
    @Operation(summary = "Lấy thông tin bàn", description = "Lấy thông tin chi tiết của một bàn theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<TableResponse> getTableById(@PathVariable String id) {
        return ResponseEntity.ok(tableService.getTableById(id));
    }

    /**
     * TÌM BÀN THEO MÃ QR (QR CODE TOKEN)
     * Endpoint này thường được gọi khi khách quét mã QR tại bàn
     * (ví dụ: để xem menu, gọi món, thanh toán,...)
     * 
     * @param qrCodeToken Token QR độc nhất của bàn
     * @return TableResponse của bàn tương ứng
     */
    @Operation(summary = "Lấy bàn theo mã QR", description = "Lấy thông tin bàn theo QR code token")
    @GetMapping("/qr/{qrCodeToken}")
    public ResponseEntity<TableResponse> getTableByQrCode(@PathVariable String qrCodeToken) {
        return ResponseEntity.ok(tableService.getTableByQrCode(qrCodeToken));
    }

    /**
     * TẠO MỘT BÀN MỚI
     * 
     * @param request DTO chứa thông tin bàn (tên, khu vực, loại bàn, sức chứa, hình dạng,...)
     * @return TableResponse của bàn vừa tạo + HTTP 201 Created
     */
    @Operation(summary = "Tạo bàn mới", description = "Tạo một bàn mới trong nhà hàng")
    @PostMapping
    public ResponseEntity<TableResponse> createTable(@Valid @RequestBody CreateTableRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(tableService.createTable(request));
    }

    /**
     * CẬP NHẬT THÔNG TIN BÀN
     * 
     * @param id ID bàn cần cập nhật
     * @param request DTO chứa thông tin cập nhật
     * @return TableResponse sau khi cập nhật + HTTP 200 OK
     */
    @Operation(summary = "Cập nhật bàn", description = "Cập nhật thông tin bàn theo ID")
    @PutMapping("/{id}")
    public ResponseEntity<TableResponse> updateTable(
            @PathVariable String id,
            @Valid @RequestBody CreateTableRequest request) {
        return ResponseEntity.ok(tableService.updateTable(id, request));
    }

    /**
     * CẬP NHẬT RIÊNG TRẠNG THÁI BÀN
     * Thường dùng khi nhân viên thay đổi trạng thái (check-in, check-out, dọn bàn,...)
     * Sử dụng PATCH để chỉ cập nhật một phần dữ liệu
     * 
     * @param id ID bàn
     * @param request DTO chỉ chứa trạng thái mới
     * @return TableResponse sau khi cập nhật trạng thái
     */
    @Operation(summary = "Cập nhật trạng thái bàn", description = "Cập nhật trạng thái của bàn")
    @PatchMapping("/{id}/status")
    public ResponseEntity<TableResponse> updateTableStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateStatusRequest request) {
        return ResponseEntity.ok(tableService.updateTableStatus(id, request));
    }

    /**
     * TẠO LẠI MÃ QR CHO BÀN
     * Tạo token QR mới cho bàn (ví dụ khi token cũ bị lộ hoặc muốn đổi mới)
     * 
     * @param id ID bàn cần tạo lại mã QR
     * @return TableResponse với qrCodeToken mới
     */
    @Operation(summary = "Tạo lại mã QR", description = "Tạo lại QR code token mới cho bàn")
    @PatchMapping("/{id}/regenerate-qr")
    public ResponseEntity<TableResponse> regenerateQrCode(@PathVariable String id) {
        return ResponseEntity.ok(tableService.regenerateQrCode(id));
    }

    /**
     * KẾT NỐI BÀN QUA QR CODE
     * Được gọi từ trang /scan-table khi khách quét QR tại bàn.
     * Luồng: xác thực token → cập nhật status OCCUPIED → publish Kafka event
     * → order-service tự động tạo DINE_IN Order
     *
     * @param tableId ID bàn (từ phần đầu của QR: {tableId}|{token})
     * @param request body chứa qrCodeToken (phần sau của QR)
     * @return ConnectTableResponse với tableId, tableName, areaName
     */
    @Operation(summary = "Kết nối bàn qua QR",
            description = "Khách quét QR → xác thực token → cập nhật OCCUPIED → tạo DINE_IN Order qua Kafka")
    @PostMapping("/{tableId}/connect")
    public ResponseEntity<ConnectTableResponse> connectTable(
            @PathVariable String tableId,
            @Valid @RequestBody ConnectTableRequest request) {
        return ResponseEntity.ok(tableService.connectTable(tableId, request));
    }

    /**
     * XÓA MỀM (SOFT DELETE) MỘT BÀN
     * Set isActive = false, giữ lại dữ liệu cho báo cáo/lịch sử
     * 
     * @param id ID bàn cần xóa
     * @return HTTP 204 No Content
     */
    @Operation(summary = "Xóa bàn", description = "Xóa mềm bàn theo ID")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTable(@PathVariable String id) {
        tableService.deleteTable(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * KHỞI TẠO HÀNG LOẠT BÀN THEO LƯỚI (GRID LAYOUT)
     * Hữu ích khi setup khu vực mới: tạo nhanh nhiều bàn theo hàng/cột
     * Ví dụ: 5 hàng × 4 cột = 20 bàn
     * 
     * @param areaId ID khu vực cần tạo bàn
     * @param request DTO chứa thông tin lưới (số hàng, số cột, tiền tố tên bàn, loại bàn mặc định,...)
     * @return Danh sách TableResponse của các bàn vừa tạo + HTTP 201 Created
     */
    @Operation(summary = "Khởi tạo lưới bàn", description = "Tạo nhiều bàn theo dạng lưới cho một khu vực")
    @PostMapping("/area/{areaId}/initialize")
    public ResponseEntity<List<TableResponse>> initializeGrid(
            @PathVariable String areaId,
            @Valid @RequestBody InitializeGridRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(tableService.initializeGrid(areaId, request));
    }

    /**
     * LẤY THỐNG KÊ TỔNG QUAN VỀ BÀN
     * Có thể bao gồm: tổng số bàn, số bàn trống/đang dùng, tỷ lệ sử dụng, bàn phổ biến,...
     * Dùng cho dashboard quản lý
     * 
     * @return AnalyticsSummaryResponse chứa dữ liệu thống kê
     */
    @Operation(summary = "Thống kê bàn", description = "Lấy thông tin thống kê tổng quan về các bàn")
    @GetMapping("/analytics/summary")
    public ResponseEntity<AnalyticsSummaryResponse> getAnalyticsSummary() {
        return ResponseEntity.ok(tableService.getAnalyticsSummary());
    }
}
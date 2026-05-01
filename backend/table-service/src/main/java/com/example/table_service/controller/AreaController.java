package com.example.table_service.controller;

import com.example.table_service.dto.request.CreateAreaRequest;
import com.example.table_service.dto.response.AreaAnalyticsResponse;
import com.example.table_service.dto.response.AreaResponse;
import com.example.table_service.service.AreaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller xử lý các API liên quan đến quản lý **Khu vực (Area)** trong nhà hàng.
 * Tất cả các endpoint đều nằm dưới prefix: /api/tables/areas
 * 
 * Sử dụng DTO riêng cho request/response để tách biệt entity và dữ liệu trao đổi với client.
 * Hỗ trợ upload hình ảnh (nếu có) cho khu vực thông qua multipart/form-data.
 */
@RestController
@RequestMapping("/api/tables/areas")
@RequiredArgsConstructor
@Tag(name = "Areas", description = "Quản lý khu vực nhà hàng")  // Nhãn hiển thị trên Swagger UI
public class AreaController {

    // Inject AreaService qua constructor (Lombok @RequiredArgsConstructor)
    private final AreaService areaService;

    /**
     * LẤY DANH SÁCH TẤT CẢ KHU VỰC ĐANG HOẠT ĐỘNG
     * 
     * @return Danh sách AreaResponse (chỉ các khu vực isActive = true)
     */
    @Operation(summary = "Lấy danh sách khu vực", description = "Lấy tất cả các khu vực đang hoạt động (hoặc tất cả nếu includeInactive=true)")
    @GetMapping
    public ResponseEntity<List<AreaResponse>> getAllAreas(@RequestParam(defaultValue = "false", required = false) boolean includeInactive) {
        return ResponseEntity.ok(areaService.getAllAreas(includeInactive));
    }

    /**
     * LẤY THỐNG KÊ & PHÂN TÍCH KHU VỰC (dùng cho dashboard)
     * Có thể bao gồm: số bàn theo khu vực, tỷ lệ sử dụng, doanh thu theo khu vực,...
     * 
     * @return Đối tượng AreaAnalyticsResponse chứa dữ liệu thống kê
     */
    @Operation(summary = "Lấy thống kê phân tích khu vực", description = "Lấy dữ liệu thống kê và phân tích cho dashboard")
    @GetMapping("/analytics")
    public ResponseEntity<AreaAnalyticsResponse> getAreaAnalytics() {
        return ResponseEntity.ok(areaService.getAnalytics());
    }

    /**
     * LẤY CHI TIẾT MỘT KHU VỰC THEO ID
     * 
     * @param id ID của khu vực (thường là UUID dạng String)
     * @return AreaResponse chứa thông tin chi tiết
     */
    @Operation(summary = "Lấy thông tin khu vực", description = "Lấy thông tin chi tiết của một khu vực theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<AreaResponse> getAreaById(@PathVariable String id) {
        return ResponseEntity.ok(areaService.getAreaById(id));
    }

    /**
     * TẠO KHU VỰC MỚI
     * Hỗ trợ upload hình ảnh đại diện cho khu vực (không bắt buộc)
     * 
     * @param request DTO chứa thông tin khu vực (tên, mô tả, thứ tự sắp xếp,...)
     * @param image File ảnh (multipart) - optional
     * @return AreaResponse của khu vực vừa tạo + HTTP 201 Created
     */
    @Operation(summary = "Tạo khu vực mới", description = "Tạo một khu vực mới trong nhà hàng")
    @PostMapping(consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AreaResponse> createArea(
            @Valid @ModelAttribute CreateAreaRequest request,
            @RequestPart(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(areaService.createArea(request, image));
    }

    /**
     * CẬP NHẬT THÔNG TIN KHU VỰC
     * Có thể cập nhật tên, mô tả, thứ tự, và thay đổi hình ảnh (nếu gửi file mới)
     * 
     * @param id ID khu vực cần cập nhật
     * @param request DTO chứa thông tin cập nhật
     * @param image File ảnh mới (optional) - nếu gửi sẽ thay thế ảnh cũ
     * @return AreaResponse sau khi cập nhật + HTTP 200 OK
     */
    @Operation(summary = "Cập nhật khu vực", description = "Cập nhật thông tin khu vực theo ID")
    @PutMapping(value = "/{id}", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AreaResponse> updateArea(
            @PathVariable String id,
            @Valid @ModelAttribute CreateAreaRequest request,
            @RequestPart(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ResponseEntity.ok(areaService.updateArea(id, request, image));
    }

    /**
     * XÓA MỀM (SOFT DELETE) KHU VỰC
     * Thường chỉ set isActive = false, không xóa vật lý khỏi database
     * (để giữ lịch sử và báo cáo)
     * 
     * @param id ID khu vực cần xóa
     * @return HTTP 204 No Content nếu thành công
     */
    @Operation(summary = "Xóa khu vực", description = "Xóa mềm khu vực theo ID")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteArea(@PathVariable String id) {
        areaService.deleteArea(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * MỞ KHÓA KHU VỰC
     * Đặt lại isActive = true
     * 
     * @param id ID khu vực cần mở khóa
     */
    @Operation(summary = "Mở khóa khu vực", description = "Kích hoạt lại khu vực đã xóa mềm")
    @PatchMapping("/{id}/unlock")
    public ResponseEntity<Void> unlockArea(@PathVariable String id) {
        areaService.unlockArea(id);
        return ResponseEntity.noContent().build();
    }
}
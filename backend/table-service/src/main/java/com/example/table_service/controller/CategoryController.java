package com.example.table_service.controller;

import com.example.table_service.dto.request.CreateCategoryRequest;
import com.example.table_service.dto.response.CategoryResponse;
import com.example.table_service.service.TableCategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller xử lý các API liên quan đến quản lý **Loại bàn (TableCategory)**.
 * Tất cả endpoint đều nằm dưới prefix: /api/tables/categories
 * 
 * Controller này cung cấp các chức năng CRUD cơ bản cho loại bàn:
 * - Lấy danh sách
 * - Lấy chi tiết
 * - Tạo mới
 * - Cập nhật
 * - Xóa mềm (soft delete)
 * 
 * Sử dụng DTO riêng để đảm bảo dữ liệu trao đổi rõ ràng, an toàn và không lộ entity.
 */
@RestController
@RequestMapping("/api/tables/categories")
@RequiredArgsConstructor
@Tag(name = "Categories", description = "Quản lý loại bàn")  // Nhãn hiển thị trên Swagger UI
public class CategoryController {

    // Inject TableCategoryService qua constructor (Lombok @RequiredArgsConstructor)
    private final TableCategoryService categoryService;

    /**
     * LẤY DANH SÁCH TẤT CẢ LOẠI BÀN ĐANG HOẠT ĐỘNG
     * Chỉ trả về các loại bàn có isActive = true
     * 
     * @return Danh sách CategoryResponse
     */
    @Operation(summary = "Lấy danh sách loại bàn", description = "Lấy tất cả các loại bàn đang hoạt động")
    @GetMapping
    public ResponseEntity<List<CategoryResponse>> getAllCategories() {
        return ResponseEntity.ok(categoryService.getAllCategories());
    }

    /**
     * LẤY CHI TIẾT MỘT LOẠI BÀN THEO ID
     * 
     * @param id ID của loại bàn (thường là UUID dạng String)
     * @return CategoryResponse chứa thông tin chi tiết
     */
    @Operation(summary = "Lấy thông tin loại bàn", description = "Lấy thông tin chi tiết của một loại bàn theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<CategoryResponse> getCategoryById(@PathVariable String id) {
        return ResponseEntity.ok(categoryService.getCategoryById(id));
    }

    /**
     * TẠO LOẠI BÀN MỚI
     * 
     * @param request DTO chứa thông tin loại bàn mới (tên, mô tả, sức chứa mặc định, phụ phí,...)
     * @return CategoryResponse của loại bàn vừa tạo + HTTP 201 Created
     */
    @Operation(summary = "Tạo loại bàn mới", description = "Tạo một loại bàn mới")
    @PostMapping
    public ResponseEntity<CategoryResponse> createCategory(@Valid @RequestBody CreateCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(categoryService.createCategory(request));
    }

    /**
     * CẬP NHẬT THÔNG TIN LOẠI BÀN
     * 
     * @param id ID của loại bàn cần cập nhật
     * @param request DTO chứa thông tin cập nhật (các trường không gửi sẽ giữ nguyên)
     * @return CategoryResponse sau khi cập nhật + HTTP 200 OK
     */
    @Operation(summary = "Cập nhật loại bàn", description = "Cập nhật thông tin loại bàn theo ID")
    @PutMapping("/{id}")
    public ResponseEntity<CategoryResponse> updateCategory(
            @PathVariable String id,
            @Valid @RequestBody CreateCategoryRequest request) {
        return ResponseEntity.ok(categoryService.updateCategory(id, request));
    }

    /**
     * XÓA MỀM (SOFT DELETE) LOẠI BÀN
     * Thường chỉ cập nhật isActive = false, không xóa vật lý bản ghi
     * (để bảo toàn dữ liệu lịch sử, báo cáo, và tránh lỗi foreign key)
     * 
     * @param id ID của loại bàn cần xóa
     * @return HTTP 204 No Content nếu thành công
     */
    @Operation(summary = "Xóa loại bàn", description = "Xóa mềm loại bàn theo ID")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable String id) {
        categoryService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }
}
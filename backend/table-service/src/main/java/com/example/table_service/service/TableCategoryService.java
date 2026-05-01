package com.example.table_service.service;

import com.example.table_service.dto.request.CreateCategoryRequest;
import com.example.table_service.dto.response.CategoryResponse;
import com.example.table_service.entity.TableCategory;
import com.example.table_service.exception.ResourceNotFoundException;
import com.example.table_service.repository.TableCategoryRepository;
import com.example.table_service.repository.TableRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service layer xử lý toàn bộ logic nghiệp vụ liên quan đến **Loại bàn (TableCategory)**.
 * 
 * Class này chịu trách nhiệm:
 * - CRUD cho loại bàn (tạo, đọc, cập nhật, xóa mềm)
 * - Tự động tính số lượng bàn đang sử dụng loại bàn này (tableCount) khi trả về response
 * - Đảm bảo tính nhất quán dữ liệu qua @Transactional
 * 
 * Tất cả các phương thức GET đều trả về DTO CategoryResponse (không lộ entity trực tiếp).
 */
@Service
@RequiredArgsConstructor
public class TableCategoryService {

    private final TableCategoryRepository categoryRepository;
    private final TableRepository tableRepository;  // Dùng để đếm số bàn thuộc loại này

    /**
     * LẤY DANH SÁCH TẤT CẢ LOẠI BÀN ĐANG HOẠT ĐỘNG
     * Không phân trang (giả định số lượng loại bàn không quá lớn)
     * 
     * @return Danh sách CategoryResponse, mỗi cái kèm số lượng bàn active
     */
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findByIsActiveTrue()
                .stream()
                .map(this::toResponse)  // Chuyển entity → DTO + tính tableCount
                .collect(Collectors.toList());
    }

    /**
     * LẤY CHI TIẾT MỘT LOẠI BÀN THEO ID
     * 
     * @param id ID của loại bàn (UUID dạng String)
     * @return CategoryResponse đầy đủ thông tin + số bàn đang dùng loại này
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    public CategoryResponse getCategoryById(String id) {
        TableCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại bàn với ID: " + id));
        return toResponse(category);
    }

    /**
     * TẠO LOẠI BÀN MỚI
     * 
     * @param request DTO chứa thông tin loại bàn (tên, mô tả, sức chứa mặc định, phụ phí, loại phụ phí)
     * @return CategoryResponse của loại bàn vừa tạo (với tableCount = 0)
     */
    @Transactional
    public CategoryResponse createCategory(CreateCategoryRequest request) {
        TableCategory category = TableCategory.builder()
                .name(request.getName())
                .description(request.getDescription())
                .defaultCapacity(request.getDefaultCapacity())     // Sức chứa mặc định (ví dụ: 4 người)
                .surcharge(request.getSurcharge())                 // Mức phụ phí (ví dụ: 20.0)
                .surchargeType(request.getSurchargeType())         // Loại phụ phí (PERCENTAGE hoặc FIXED)
                .isActive(true)
                .build();

        category = categoryRepository.save(category);
        return toResponse(category);
    }

    /**
     * CẬP NHẬT THÔNG TIN LOẠI BÀN
     * Các trường không gửi trong request sẽ giữ nguyên giá trị cũ
     * 
     * @param id ID loại bàn cần cập nhật
     * @param request DTO chứa thông tin cập nhật
     * @return CategoryResponse sau khi cập nhật (tableCount giữ nguyên)
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    @Transactional
    public CategoryResponse updateCategory(String id, CreateCategoryRequest request) {
        TableCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại bàn với ID: " + id));

        // Cập nhật các trường
        category.setName(request.getName());
        category.setDescription(request.getDescription());
        category.setDefaultCapacity(request.getDefaultCapacity());
        category.setSurcharge(request.getSurcharge());
        category.setSurchargeType(request.getSurchargeType());

        category = categoryRepository.save(category);
        return toResponse(category);
    }

    /**
     * XÓA MỀM LOẠI BÀN (SOFT DELETE)
     * Chỉ set isActive = false, không xóa vật lý
     * Lưu ý: Không kiểm tra xem còn bàn nào đang dùng loại này không
     * (nên có thể thêm validation nếu cần: nếu tableCount > 0 thì throw exception)
     * 
     * @param id ID loại bàn cần xóa
     * @throws ResourceNotFoundException nếu không tìm thấy
     */
    @Transactional
    public void deleteCategory(String id) {
        TableCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại bàn với ID: " + id));

        category.setActive(false);
        categoryRepository.save(category);
    }

    /**
     * Chuyển đổi entity TableCategory sang DTO CategoryResponse
     * Tự động tính thêm số lượng bàn active đang sử dụng loại bàn này
     * 
     * @param category Entity lấy từ database
     * @return CategoryResponse đã build đầy đủ
     */
    private CategoryResponse toResponse(TableCategory category) {
        // Đếm số bàn active thuộc loại này (dùng TableRepository)
        long tableCount = tableRepository.countByCategoryIdAndIsActiveTrue(category.getId());
        return CategoryResponse.from(category, tableCount);
    }
}
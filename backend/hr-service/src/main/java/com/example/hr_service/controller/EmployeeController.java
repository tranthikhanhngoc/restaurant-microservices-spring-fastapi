package com.example.hr_service.controller;

import com.example.hr_service.dto.CreateEmployeeRequest;
import com.example.hr_service.service.ClerkService;
import com.example.hr_service.entity.Employee;
import com.example.hr_service.repository.EmployeeRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/employees") // URL gốc: /api/hr-shifts/employees
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class EmployeeController {

    private final ClerkService clerkService;
    private final EmployeeRepository employeeRepository;
    private final Cloudinary cloudinary; // Inject Cloudinary đã cấu hình

    /**
     * Lấy danh sách nhân viên
     * GET /employees
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllEmployees() {
        // Lấy danh sách cơ bản từ Clerk
        List<Map<String, Object>> staffList = clerkService.getStaffUsers();

            staffList.stream().forEach(staff -> {
                staff.put("authUserId", String.valueOf(staff.get("id")));
            });

            return ResponseEntity.ok(staffList);
    }

    /**
     * Lấy profile nhân viên trực tiếp từ MongoDB theo authUserId.
     * Trả về object rỗng nếu không tìm thấy (frontend sẽ fallback sang Clerk avatar).
     */
    @GetMapping("/profile/{authUserId}")
    public ResponseEntity<?> getProfileByAuthId(@PathVariable String authUserId) {
        return employeeRepository.findByAuthUserId(authUserId)
                .map(emp -> ResponseEntity.ok(Map.of(
                        "authUserId", emp.getAuthUserId(),
                        "data", emp
                )))
                .orElse(ResponseEntity.ok(Map.of(
                        "authUserId", authUserId,
                        "data", Map.of()
                )));
    }

    /**
     * Tạo một nhân viên mới
     * POST /employees/create-with-clerk
     */
    @PostMapping("/create-with-clerk")
    public ResponseEntity<?> createEmployee(
            @RequestBody CreateEmployeeRequest request
    ) {
        clerkService.createClerkUser(request);
        return ResponseEntity.ok(
                Map.of("message", "Tạo nhân viên thành công!")
        );
    }

    /**
     * Thêm hàng loạt nhân viên
     * POST /employees/bulk-create
     */
    @PostMapping("/bulk-create")
    public ResponseEntity<?> bulkCreateEmployees(
            @RequestBody List<CreateEmployeeRequest> requests
    ) {
        clerkService.createBulkEmployees(requests);
        return ResponseEntity.ok(
                Map.of("message", "Đã xử lý thêm hàng loạt nhân viên!")
        );
    }

    /**
     * Lấy danh sách nhân viên (Endpoint cũ - giữ lại để tương thích ngược)
     * GET /employees/from-clerk
     */
    @GetMapping("/from-clerk")
    public ResponseEntity<List<Map<String, Object>>> getEmployeesFromClerk() {
        List<Map<String, Object>> staffList = clerkService.getStaffUsers();
        return ResponseEntity.ok(staffList);
    }

    /**
     * Xóa nhân viên
     * DELETE /employees/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteEmployee(
            @PathVariable String id
    ) {
        clerkService.deleteClerkUser(id);
        return ResponseEntity.ok(
                Map.of("message", "Đã xóa nhân viên thành công!")
        );
    }

}
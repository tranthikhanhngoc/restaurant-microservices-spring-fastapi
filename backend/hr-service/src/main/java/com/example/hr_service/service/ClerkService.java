package com.example.hr_service.service;

import com.example.hr_service.dto.CreateEmployeeRequest;
import com.example.hr_service.dto.ClerkUserResponse;
import com.example.hr_service.entity.Employee;
import com.example.hr_service.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.http.MediaType;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ClerkService {

    @Value("${clerk.secret-key}")
    private String clerkSecretKey;

    @Value("${clerk.api-url}")
    private String clerkApiUrl;

    private final RestClient restClient;
    private final EmployeeRepository employeeRepository;

    // Inject cả RestClient và Repository
    public ClerkService(RestClient.Builder builder, EmployeeRepository employeeRepository) {
        this.restClient = builder.build();
        this.employeeRepository = employeeRepository;
    }

    /**
     * TẠO 1 NHÂN VIÊN: Đồng bộ Clerk và MongoDB Atlas
     */
    public void createClerkUser(CreateEmployeeRequest request) {
        // 1. Chuẩn bị dữ liệu gửi lên Clerk
        String role = (request.getRole() != null) ? request.getRole().trim().toUpperCase() : "STAFF";
        String firstName = (request.getFirstName() != null) ? request.getFirstName().trim() : "";
        String lastName = (request.getLastName() != null) ? request.getLastName().trim() : "";

        Map<String, Object> body = new HashMap<>();
        body.put("first_name", firstName);
        body.put("last_name", lastName);
        // Đổi thành email_address (số ít) nhưng dùng List.of để đảm bảo serialization mảng JSON
        body.put("email_address", List.of(request.getEmail()));
        body.put("password", request.getPassword());
        
        Map<String, String> metadata = new HashMap<>();
        metadata.put("role", role);
        body.put("public_metadata", metadata);

        body.put("skip_password_checks", true);
        body.put("skip_password_requirement", false);

        try {
            // 2. Gọi API Clerk để tạo User
            // Sử dụng Map làm kiểu trả về để dễ dàng lấy trường "id"
            Map<String, Object> response = restClient.post()
                    .uri(clerkApiUrl + "/users")
                    .header("Authorization", "Bearer " + clerkSecretKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (response == null || !response.containsKey("id")) {
                throw new RuntimeException("Clerk không trả về ID người dùng.");
            }

            String clerkUserId = (String) response.get("id");

            // 3. Lưu thông tin xuống MongoDB Atlas
            Employee emp = new Employee();
            emp.setAuthUserId(clerkUserId); // Link tới Clerk ID
            emp.setFullName((firstName + " " + lastName).trim());
            emp.setEmail(request.getEmail());
            emp.setRole(role);
            emp.setJoinDate(LocalDate.now());
            emp.setActive(true);
            emp.setHourlyRate(request.getHourlyRate() != null ? request.getHourlyRate() : 0.0);
            
            employeeRepository.save(emp);

            System.out.println("Đã tạo thành công trên Clerk và MongoDB: " + clerkUserId);

        } catch (Exception e) {
            System.err.println("Lỗi quy trình tạo nhân viên: " + e.getMessage());
            throw new RuntimeException("Lỗi hệ thống: " + e.getMessage());
        }
    }

    /**
     * TẠO HÀNG LOẠT: Duyệt danh sách và gọi hàm tạo đơn lẻ
     */
    public void createBulkEmployees(List<CreateEmployeeRequest> requests) {
        for (CreateEmployeeRequest req : requests) {
            try {
                this.createClerkUser(req);
            } catch (Exception e) {
                // Log lỗi cho từng user nếu thất bại nhưng vẫn tiếp tục vòng lặp
                System.err.println("Thất bại khi tạo user bulk [" + req.getEmail() + "]: " + e.getMessage());
            }
        }
    }

    /**
     * LẤY DANH SÁCH: Lấy từ Clerk (có thể lọc theo Role)
     */
    public List<Map<String, Object>> getStaffUsers() {
        try {
            List<ClerkUserResponse> allUsers = restClient.get()
                    .uri(clerkApiUrl + "/users?limit=100")
                    .header("Authorization", "Bearer " + clerkSecretKey)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<ClerkUserResponse>>() {});

            if (allUsers == null) return Collections.emptyList();

            Set<String> validRoles = Set.of("RECEPTIONIST", "WAITER", "CHEF", "SHIPPER", "ADMIN");

            return allUsers.stream()
                    .filter(user -> {
                        Map<String, Object> metadata = user.getPublicMetadata();
                        if (metadata == null || !metadata.containsKey("role")) return false;
                        String role = String.valueOf(metadata.get("role")).trim().toUpperCase();
                        return validRoles.contains(role);
                    })
                    .map(user -> {
                        Map<String, Object> staff = new HashMap<>();
                        staff.put("id", user.getId());
                        staff.put("fullName", (user.getFirstName() + " " + user.getLastName()).trim());
                        
                        String email = "N/A";
                        if (user.getEmailAddresses() != null && !user.getEmailAddresses().isEmpty()) {
                            email = user.getEmailAddresses().get(0).getEmailAddress();
                        }
                        staff.put("email", email);
                        staff.put("role", user.getPublicMetadata().get("role"));
                        staff.put("isActive", true);
                        return staff;
                    })
                    .collect(Collectors.toList());

        } catch (Exception e) {
            throw new RuntimeException("Không thể lấy danh sách từ Clerk: " + e.getMessage());
        }
    }

    /**
     * KHÓA NHÂN VIÊN: Ban trên Clerk và Chuyển trạng thái trong MongoDB
     * Thay vì xóa vĩnh viễn để giữ lại lịch sử hồ sơ
     */
    public void deleteClerkUser(String userId) {
        try {
            // 1. Cố gắng Khóa (Ban) user trên Clerk Cloud
            try {
                restClient.post()
                        .uri(clerkApiUrl + "/users/" + userId + "/ban")
                        .header("Authorization", "Bearer " + clerkSecretKey)
                        .retrieve()
                        .toBodilessEntity();
                System.out.println("Đã Khóa (Ban) thành công trên Clerk User ID: " + userId);
            } catch (Exception clerkEx) {
                // Nếu Clerk trả về lỗi, ta vẫn ghi nhận và tiếp tục xử lý ở DB
                System.err.println("Cảnh báo: Không thể khóa user " + userId + " trên Clerk: " + clerkEx.getMessage());
            }

            // 2. Luôn chuyển trạng thái isActive = false trong MongoDB để lưu hồ sơ và đồng bộ UI
            employeeRepository.findByAuthUserId(userId).ifPresentOrElse(emp -> {
                emp.setActive(false);
                employeeRepository.save(emp);
                System.out.println("Đã cập nhật trạng thái Inactive cho nhân viên trong MongoDB (id=" + emp.getId() + ")");
            }, () -> {
                System.err.println("Không tìm thấy nhân viên trong MongoDB với authUserId: " + userId);
            });

        } catch (Exception e) {
            System.err.println("Lỗi nghiêm trọng khi khóa nhân viên: " + e.getMessage());
            throw new RuntimeException("Lỗi hệ thống khi khóa nhân viên: " + e.getMessage());
        }
    }
}
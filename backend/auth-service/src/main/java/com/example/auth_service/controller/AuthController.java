package com.example.auth_service.controller;

import com.example.auth_service.dto.request.RegisterRequestDto;
import com.example.auth_service.dto.response.UserResponseDto;
import com.example.auth_service.entity.Role;
import com.example.auth_service.entity.User;
import com.example.auth_service.repository.UserRepository;
import com.mongodb.client.result.DeleteResult;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final MongoTemplate mongoTemplate;

    @Value("${clerk.secretKey}")
    private String clerkSecretKey;

    // ========================================================================
    // HEALTH CHECK ENDPOINT (PUBLIC - DÙng KIỂM TRA SERVICE HOẠT ĐỘNG)
    // ========================================================================
    @GetMapping("/public/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "service", "auth-service",
            "timestamp", System.currentTimeMillis()
        ));
    }

    // ========================================================================
    // 1. API ĐĂNG KÝ (SỬA ĐỂ LƯU FULL NAME VÀO USERNAME)
    // ========================================================================
    @PostMapping("/internal/register")
    public ResponseEntity<?> registerInternal(@RequestBody RegisterRequestDto request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            return ResponseEntity.status(400).body("Email đã tồn tại!");
        }
        try {
            // Xác định role: nếu có input thì dùng, ngược lại mặc định là CUSTOMER
            String roleValue = (request.getRole() != null && !request.getRole().trim().isEmpty()) 
                    ? request.getRole().trim().toUpperCase() 
                    : "CUSTOMER";
            
            // Tạo user bên Clerk
            String clerkId = createClerkUser(request.getEmail(), "Default@123", request.getFullName(), roleValue);
            
            // Lưu user vào DB nội bộ
            User newUser = User.builder()
                    .clerkId(clerkId)
                    .email(request.getEmail())
                    
                    // --- SỬA Ở ĐÂY: LẤY FULL NAME TỪ ADMIN PAGE GỬI LÊN ---
                    .username(request.getFullName()) 
                    // ------------------------------------------------------

                    .role(Collections.singletonList(Role.valueOf(roleValue))) 
                    .isActive(true)
                    .build();

            User savedUser = userRepository.save(newUser);
            
            return ResponseEntity.ok(UserResponseDto.builder()
                    .id(savedUser.getId())
                    .email(savedUser.getEmail())
                    .fullName(savedUser.getUsername()) // Trả về username (đã là họ tên)
                    .role(roleValue)
                    .build());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Lỗi tạo User: " + e.getMessage());
        }
    }

    // ========================================================================
    // CÁC HÀM KHÁC GIỮ NGUYÊN
    // ========================================================================
    @GetMapping("/internal/users/role/{roleName}")
    public ResponseEntity<List<UserResponseDto>> getUsersByRole(@PathVariable String roleName) {
        // Lưu ý: Đảm bảo Repository của bạn hỗ trợ tìm theo String hoặc chuyển sang Enum ở đây nếu cần
        List<User> users = userRepository.findByRoleContaining(roleName.toUpperCase());

        List<UserResponseDto> response = users.stream().map(user -> UserResponseDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getUsername()) // Lấy username (bây giờ đã là họ tên đầy đủ)
                .role(roleName)
                .build()).toList();

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/internal/users/{id}")
    public ResponseEntity<?> deleteInternalUser(@PathVariable String id) {
        String cleanId = id.trim();
        System.out.println(">>> [AUTH] START HARD DELETE: " + cleanId);

        var userOptional = userRepository.findById(cleanId);
        if (userOptional.isPresent()) {
            String clerkId = userOptional.get().getClerkId();
            if (clerkId != null && !clerkId.isEmpty()) {
                try {
                    deleteClerkUser(clerkId);
                    System.out.println(">>> [AUTH] ✅ Clerk deleted.");
                } catch (Exception e) { System.out.println(">>> [AUTH] ⚠️ Clerk skip: " + e.getMessage()); }
            }
        }

        try {
            Query query1 = new Query(Criteria.where("_id").is(cleanId));
            DeleteResult result1 = mongoTemplate.remove(query1, User.class);

            if (result1.getDeletedCount() == 0) {
                try {
                    org.bson.types.ObjectId objectId = new org.bson.types.ObjectId(cleanId);
                    Query query2 = new Query(Criteria.where("_id").is(objectId));
                    mongoTemplate.remove(query2, User.class);
                } catch (IllegalArgumentException ex) {}
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Delete Failed: " + e.getMessage());
        }
        return ResponseEntity.ok("Process Completed");
    }

    private String createClerkUser(String email, String password, String fullName, String role) {
        String url = "https://api.clerk.com/v1/users";
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(clerkSecretKey);
        headers.setContentType(MediaType.APPLICATION_JSON);
        Map<String, Object> body = new HashMap<>();
        body.put("email_address", Collections.singletonList(email));
        body.put("password", password);
        body.put("first_name", fullName);
        body.put("skip_password_checks", true);
        body.put("skip_password_requirement", true);
        Map<String, String> metadata = new HashMap<>();
        metadata.put("role", role); 
        body.put("public_metadata", metadata);
        RestTemplate restTemplate = new RestTemplate();
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        try {
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            Map<String, Object> responseBody = response.getBody();
            if (responseBody != null && responseBody.containsKey("id")) return responseBody.get("id").toString();
            throw new RuntimeException("Clerk không trả về ID");
        } catch (HttpClientErrorException e) { throw new RuntimeException("Lỗi Clerk API: " + e.getResponseBodyAsString()); } 
        catch (Exception e) { throw new RuntimeException("Lỗi kết nối Clerk: " + e.getMessage()); }
    }

    private void deleteClerkUser(String clerkId) {
        String url = "https://api.clerk.com/v1/users/" + clerkId;
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(clerkSecretKey);
        HttpEntity<String> entity = new HttpEntity<>(headers);
        new RestTemplate().exchange(url, HttpMethod.DELETE, entity, String.class);
    }
}
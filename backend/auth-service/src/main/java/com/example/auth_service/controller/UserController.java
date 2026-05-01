package com.example.auth_service.controller;

import com.example.auth_service.dto.request.UserProfileRequest;
import com.example.auth_service.entity.User;
import com.example.auth_service.repository.UserRepository;
import com.example.auth_service.repository.UserProfileRepository;
import com.example.auth_service.entity.UserProfile;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import com.example.auth_service.dto.UserEvent;
import org.springframework.kafka.core.KafkaTemplate;
import java.util.UUID;
import java.util.ArrayList;
import java.util.Map;
import java.util.HashMap;
import java.util.Optional;
@RestController
@RequestMapping("/api/users") // Đường dẫn chung cho user
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private KafkaTemplate<String, Object> kafkaTemplate;

    // API: Cập nhật thông tin profile (SĐT và Thêm địa chỉ mới)
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@AuthenticationPrincipal Jwt jwt, 
                                           @RequestBody UserProfileRequest request) {
        
        // 1. Lấy User từ Token
        String clerkId = jwt.getSubject();
        User user = userRepository.findByClerkId(clerkId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy User!"));

        // 2. Cập nhật Số điện thoại (nếu có gửi lên)
        if (request.getPhoneNumber() != null && !request.getPhoneNumber().isEmpty()) {
            user.setPhoneNumber(request.getPhoneNumber());
        }
        if (user.getAddresses() == null) {
        user.setAddresses(new ArrayList<>());
        }
        // 3. Xử lý thêm địa chỉ mới vào danh sách (Nếu có gửi thông tin địa chỉ)
        if (request.getStreet() != null) {
            User.Address newAddress = User.Address.builder()
                    .id(UUID.randomUUID().toString()) // Tạo ID ngẫu nhiên cho địa chỉ
                    .recipientName(request.getRecipientName())
                    .phoneNumber(request.getPhoneNumber()) // Lấy luôn sđt chính hoặc thêm trường riêng
                    .street(request.getStreet())
                    .ward(request.getWard())
                    .district(request.getDistrict())
                    .city(request.getCity())
                    .isDefault(request.getIsDefault() != null ? request.getIsDefault() : false)
                    .build();

            // Thêm vào danh sách hiện có
            user.getAddresses().add(newAddress);
        }
        
        // 4. Lưu vào Database
        User savedUser = userRepository.save(user);

        // 5. Bắn sự kiện Kafka sang các service khác (Order, Reservation...)
        UserEvent event = UserEvent.builder()
                .id(savedUser.getClerkId()) // Dùng ClerkId làm định danh thống nhất giữa các service
                .fullName(savedUser.getUsername()) // Lưu họ tên trong username
                .email(savedUser.getEmail())
                .phone(savedUser.getPhoneNumber())
                .role(savedUser.getRole() != null && !savedUser.getRole().isEmpty() 
                        ? savedUser.getRole().get(0).name() : "CUSTOMER")
                .addresses(savedUser.getAddresses())
                .action("UPDATE")
                .build();
        
        kafkaTemplate.send("user-events", event);

        return ResponseEntity.ok("Cập nhật hồ sơ thành công!");
    }
    
    // API: Lấy thông tin user hiện tại (để hiển thị lên form sửa)
    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        String clerkId = jwt.getSubject();
        User user = userRepository.findByClerkId(clerkId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        Optional<UserProfile> profileOpt = userProfileRepository.findByUserId(clerkId);
        
        Map<String, Object> response = new HashMap<>();
        response.put("id", user.getId());
        response.put("clerkId", user.getClerkId());
        response.put("username", user.getUsername());
        response.put("email", user.getEmail());
        response.put("role", user.getRole());
        response.put("phoneNumber", user.getPhoneNumber());
        response.put("addresses", user.getAddresses());
        response.put("isActive", user.getIsActive());
        
        if (profileOpt.isPresent()) {
            response.put("totalSpent", profileOpt.get().getTotalSpent());
            response.put("currentTier", profileOpt.get().getCurrentTier());
            response.put("avatarUrl", profileOpt.get().getAvatarUrl());
        } else {
            response.put("totalSpent", 0.0);
            response.put("currentTier", "BRONZE");
            response.put("avatarUrl", "");
        }
        
        return ResponseEntity.ok(response);
    }
}
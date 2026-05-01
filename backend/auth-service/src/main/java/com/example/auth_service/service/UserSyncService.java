package com.example.auth_service.service;

import com.example.auth_service.entity.Role;
import com.example.auth_service.entity.User;
import com.example.auth_service.entity.UserProfile;
import com.example.auth_service.repository.UserRepository;
import com.example.auth_service.repository.UserProfileRepository;
import com.example.auth_service.dto.UserEvent;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.kafka.core.KafkaTemplate;

import java.util.Collections;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserSyncService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final MongoTemplate mongoTemplate;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    // Khởi tạo ObjectMapper để parse JSON từ Webhook
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public void syncUserFromClerk(String payload) {
        try {
            // ====== LOG DATABASE INFO ======
            String dbName = mongoTemplate.getDb().getName();
            log.info("========================================");
            log.info("[DB-INFO] MongoDB Database Name: {}", dbName);
            log.info("[DB-INFO] MongoDB Connection: {}", mongoTemplate.getDb().getName());
            log.info("[DB-INFO] Collection đang dùng: {}", mongoTemplate.getCollectionName(User.class));
            log.info("[DB-INFO] Tổng số users hiện có: {}", userRepository.count());
            log.info("========================================");

            JsonNode rootNode = objectMapper.readTree(payload);
            String eventType = rootNode.get("type").asText();
            JsonNode dataNode = rootNode.get("data");

            log.info("[SYNC] Event type: {}", eventType);

            // 1. Xử lý xóa User
            if ("user.deleted".equals(eventType)) {
                String clerkId = dataNode.get("id").asText();
                userRepository.deleteByClerkId(clerkId);
                
                // Publish DELETE event tới Kafka
                UserEvent event = UserEvent.builder()
                        .id(clerkId)
                        .action("DELETE")
                        .build();
                kafkaTemplate.send("user-events", event);
                
                log.info("[SYNC] Đã xóa user clerkId={} khỏi DB={}", clerkId, dbName);
                return;
            }

            // 2. Xử lý Tạo/Cập nhật User
            String clerkId = dataNode.get("id").asText();
            String email = dataNode.get("email_addresses").get(0).get("email_address").asText();
            String avatarUrl = dataNode.has("image_url") && !dataNode.get("image_url").isNull() 
                    ? dataNode.get("image_url").asText() : "";

            // --- LOGIC MỚI: LẤY HỌ TÊN ĐẦY ĐỦ ---
            String firstName = dataNode.has("first_name") && !dataNode.get("first_name").isNull() 
                    ? dataNode.get("first_name").asText() : "";
            String lastName = dataNode.has("last_name") && !dataNode.get("last_name").isNull() 
                    ? dataNode.get("last_name").asText() : "";
            
            // Ghép chuỗi và loại bỏ khoảng trắng thừa
            String fullName = (firstName + " " + lastName).trim();
            
            // Nếu người dùng không đặt tên, dùng tạm email làm tên
            if (fullName.isEmpty()) {
                fullName = email;
            }
            // ------------------------------------

            // --- LOGIC LẤY ROLE TỪ CLERK METADATA ---
            String roleTemp = "CUSTOMER"; // Mặc định là CUSTOMER
            if (dataNode.has("public_metadata") && dataNode.get("public_metadata").has("role")) {
                String roleFromMetadata = dataNode.get("public_metadata").get("role").asText();
                if (roleFromMetadata != null && !roleFromMetadata.trim().isEmpty()) {
                    roleTemp = roleFromMetadata.trim().toUpperCase();
                }
            }
            final String roleValue = roleTemp;
            // ----------------------------------------

            log.info("[SYNC] Processing: clerkId={}, email={}, fullName={}, role={}", clerkId, email, fullName, roleValue);

            User user = userRepository.findByClerkId(clerkId)
                    .orElseGet(() -> userRepository.findByEmail(email)
                    .orElse(User.builder()
                            .clerkId(clerkId)
                            .email(email)
                            .role(Collections.singletonList(Role.valueOf(roleValue)))
                            .isActive(true)
                            .build()));

            boolean isNewUser = (user.getId() == null);
            log.info("[SYNC] User {} (isNew={})", clerkId, isNewUser);

            // Cập nhật thông tin mới nhất
            user.setClerkId(clerkId);
            user.setEmail(email);
            
            // QUAN TRỌNG: Lưu Họ Tên vào trường Username
            user.setUsername(fullName);
            
            // Cập nhật role từ Clerk metadata
            user.setRole(Collections.singletonList(Role.valueOf(roleValue)));

            // ====== LOG TRƯỚC KHI SAVE ======
            log.info("[SYNC] >>> TRƯỚC KHI SAVE:");
            log.info("[SYNC]     id={}", user.getId());
            log.info("[SYNC]     clerkId={}", user.getClerkId());
            log.info("[SYNC]     email={}", user.getEmail());
            log.info("[SYNC]     username={}", user.getUsername());
            log.info("[SYNC]     role={}", user.getRole());
            log.info("[SYNC]     isActive={}", user.getIsActive());

            User savedUser = userRepository.save(user);

            // ====== LOG SAU KHI SAVE ======
            log.info("[SYNC] <<< SAU KHI SAVE THÀNH CÔNG:");
            log.info("[SYNC]     MongoDB ID: {}", savedUser.getId());
            log.info("[SYNC]     Saved vào DB: {}", dbName);
            log.info("[SYNC]     Collection: {}", mongoTemplate.getCollectionName(User.class));
            log.info("[SYNC]     Tổng users sau save: {}", userRepository.count());
            log.info("========================================");

            // Publish CREATE/UPDATE event tới Kafka
            UserEvent event = UserEvent.builder()
                    .id(clerkId)
                    .fullName(fullName)
                    .email(email)
                    .role(roleValue)
                    .avatarUrl(avatarUrl)
                    .action(isNewUser ? "CREATE" : "UPDATE")
                    .build();
            kafkaTemplate.send("user-events", event);
            log.info("[SYNC] Đã gửi thông báo Kafka event {} cho user id={}", event.getAction(), clerkId);

            // ====== CẬP NHẬT USER PROFILE (LƯU AVATAR) ======
            UserProfile profile = userProfileRepository.findByUserId(clerkId)
                    .orElse(UserProfile.builder()
                            .userId(clerkId)
                            .build());
            
            profile.setAvatarUrl(avatarUrl);
            userProfileRepository.save(profile);
            log.info("[SYNC] Đã cập nhật UserProfile (avatar) cho user id={}", clerkId);

            // ====== VERIFY: ĐỌC LẠI TỪ DB ĐỂ XÁC NHẬN ======
            userRepository.findById(savedUser.getId()).ifPresentOrElse(
                verifiedUser -> {
                    log.info("[VERIFY] ✅ Đọc lại từ DB thành công!");
                    log.info("[VERIFY]     id={}", verifiedUser.getId());
                    log.info("[VERIFY]     clerkId={}", verifiedUser.getClerkId());
                    log.info("[VERIFY]     email={}", verifiedUser.getEmail());
                    log.info("[VERIFY]     username={}", verifiedUser.getUsername());
                },
                () -> log.error("[VERIFY] ❌ KHÔNG TÌM THẤY user sau khi save! ID={}", savedUser.getId())
            );

        } catch (Exception e) {
            log.error("[SYNC] ❌ Lỗi xử lý: {}", e.getMessage(), e);
        }
    }
}

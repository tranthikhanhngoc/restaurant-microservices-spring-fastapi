package com.example.auth_service.kafka;

import com.example.auth_service.entity.UserProfile;
import com.example.auth_service.repository.UserProfileRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderEventConsumer {

    private final UserProfileRepository userProfileRepository;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "order_paid", groupId = "auth-service-group")
    public void consumeOrderPaidEvent(String message) {
        log.info("Received order_paid event: {}", message);
        try {
            JsonNode event = objectMapper.readTree(message);
            String userId = event.path("userId").asText(null);
            double amount = event.path("totalAmount").asDouble(0.0);

            if (userId == null || userId.isEmpty() || amount <= 0) {
                log.warn("Invalid order_paid event data: {}", message);
                return;
            }

            Optional<UserProfile> profileOpt = userProfileRepository.findByUserId(userId);
            UserProfile profile;
            if (profileOpt.isPresent()) {
                profile = profileOpt.get();
            } else {
                profile = UserProfile.builder()
                        .userId(userId)
                        .totalSpent(0.0)
                        .currentTier("BRONZE")
                        .build();
                log.info("Created missing UserProfile for user: {}", userId);
            }
            
            // Cập nhật tổng chi tiêu
            double newTotalSpent = (profile.getTotalSpent() != null ? profile.getTotalSpent() : 0.0) + amount;
            profile.setTotalSpent(newTotalSpent);

            // Tính toán hạng thành viên
            String newTier = calculateTier(newTotalSpent);
            profile.setCurrentTier(newTier);

            userProfileRepository.save(profile);
            log.info("Updated UserProfile {} - Total Spent: {}, New Tier: {}", userId, newTotalSpent, newTier);

        } catch (Exception e) {
            log.error("Error processing order_paid event: {}", e.getMessage(), e);
        }
    }

    private String calculateTier(double totalSpent) {
        if (totalSpent >= 20000000) return "DIAMOND"; // >= 20tr
        if (totalSpent >= 10000000) return "GOLD";    // >= 10tr
        if (totalSpent >= 5000000)  return "SILVER";  // >= 5tr
        return "BRONZE";                              // Mặc định
    }
}

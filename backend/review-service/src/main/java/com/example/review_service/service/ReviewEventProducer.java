package com.example.review_service.service;

import com.example.review_service.dto.NotificationEvent;
import com.example.review_service.entity.Review;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewEventProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private static final String TOPIC = "notification-events";

    /**
     * Thông báo cho ADMIN khi có đánh giá mới.
     */
    public void publishReviewCreated(Review review) {
        Map<String, String> metadata = new HashMap<>();
        metadata.put("menuItemId", review.getMenuItemId());
        metadata.put("reviewId", review.getId());

        NotificationEvent event = NotificationEvent.builder()
                .type("REVIEW_CREATED")
                .targetRole("ADMIN")
                .targetId(review.getMenuItemId())
                .title("Đánh giá mới từ khách hàng")
                .message("Khách hàng " + review.getUserName() + " vừa để lại đánh giá " + review.getRating() + " sao.")
                .metadata(metadata)
                .build();

        try {
            kafkaTemplate.send(TOPIC, review.getId(), event);
            log.info("📤 Published Notification REVIEW_CREATED for menuItemId {}", review.getMenuItemId());
        } catch (Exception e) {
            log.error("❌ Failed to publish notification REVIEW_CREATED: {}", e.getMessage());
        }
    }

    /**
     * Thông báo cho USER khi nhà hàng phản hồi đánh giá.
     */
    public void publishReviewReplied(Review review) {
        if (review.getUserId() == null)
            return;

        Map<String, String> metadata = new HashMap<>();
        metadata.put("menuItemId", review.getMenuItemId());
        metadata.put("reviewId", review.getId());

        NotificationEvent event = NotificationEvent.builder()
                .type("REVIEW_REPLIED")
                .targetRole("USER")
                .userId(review.getUserId())
                .targetId(review.getMenuItemId())
                .title("Nhà hàng đã phản hồi đánh giá")
                .message("Phản hồi: \"" + review.getAdminReply() + "\"")
                .metadata(metadata)
                .build();

        try {
            kafkaTemplate.send(TOPIC, review.getId(), event);
            log.info("📤 Published Notification REVIEW_REPLIED to user {} for review {}", review.getUserId(),
                    review.getId());
        } catch (Exception e) {
            log.error("❌ Failed to publish notification REVIEW_REPLIED: {}", e.getMessage());
        }
    }
}

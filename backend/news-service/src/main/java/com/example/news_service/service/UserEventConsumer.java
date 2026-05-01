package com.example.news_service.service;

import com.example.news_service.dto.UserEvent;
import com.example.news_service.entity.UserCache;
import com.example.news_service.repository.UserCacheRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserEventConsumer {

    private final UserCacheRepository userCacheRepository;

    @KafkaListener(topics = "user-events", groupId = "news-group")
    public void consumeUserEvent(UserEvent event) {
        log.info("[KAFKA][news-service] Nhận event {}: id={}, fullName={}, role={}",
                event.getAction(), event.getId(), event.getFullName(), event.getRole());

        if ("DELETE".equals(event.getAction())) {
            userCacheRepository.deleteById(event.getId());
            log.info("[KAFKA][news-service] Đã xóa cache user id={}", event.getId());
        } else {
            // CREATE hoặc UPDATE
            userCacheRepository.findById(event.getId()).ifPresentOrElse(
                existingUser -> {
                    existingUser.setFullName(event.getFullName());
                    existingUser.setRole(event.getRole());
                    existingUser.setAvatarUrl(event.getAvatarUrl());
                    existingUser.setLastActive(Instant.now());
                    userCacheRepository.save(existingUser);
                    log.info("[KAFKA][news-service] Đã cập nhật cache user id={}", event.getId());
                },
                () -> {
                    UserCache newUser = UserCache.builder()
                            .id(event.getId())
                            .fullName(event.getFullName())
                            .role(event.getRole())
                            .avatarUrl(event.getAvatarUrl())
                            .lastActive(Instant.now())
                            .build();
                    userCacheRepository.save(newUser);
                    log.info("[KAFKA][news-service] Đã tạo cache mới cho user id={}", event.getId());
                }
            );
        }
    }
}

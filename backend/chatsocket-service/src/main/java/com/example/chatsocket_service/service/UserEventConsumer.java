package com.example.chatsocket_service.service;

import com.example.chatsocket_service.dto.UserEvent;
import com.example.chatsocket_service.model.UserCache;
import com.example.chatsocket_service.repository.UserCacheRepository;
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

    @KafkaListener(topics = "user-events", groupId = "chatsocket-group")
    public void consumeUserEvent(UserEvent event) {
        log.info("[KAFKA] Nhận được event {}: id={}, fullName={}, role={}", 
            event.getAction(), event.getId(), event.getFullName(), event.getRole());

        if ("DELETE".equals(event.getAction())) {
            userCacheRepository.deleteById(event.getId());
            log.info("[KAFKA] Đã xóa cache cho user id={}", event.getId());
        } else {
            // TẠO MỚI hoặc CẬP NHẬT
            userCacheRepository.findById(event.getId()).ifPresentOrElse(
                existingUser -> {
                    existingUser.setFullName(event.getFullName());
                    existingUser.setRole(event.getRole());
                    existingUser.setAvatarUrl(event.getAvatarUrl());
                    userCacheRepository.save(existingUser);
                    log.info("[KAFKA] Đã cập nhật cache cho user id={}", event.getId());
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
                    log.info("[KAFKA] Đã tạo cache mới cho user id={}", event.getId());
                }
            );
        }
    }
}

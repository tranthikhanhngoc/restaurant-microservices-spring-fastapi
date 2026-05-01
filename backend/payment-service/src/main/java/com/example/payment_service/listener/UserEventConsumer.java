package com.example.payment_service.listener;

import com.example.payment_service.dto.UserEvent;
import com.example.payment_service.entity.UserCache;
import com.example.payment_service.repository.UserCacheRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class UserEventConsumer {

    private final UserCacheRepository userCacheRepository;

    @KafkaListener(topics = "user-events", groupId = "payment-service-group")
    public void consumeUserEvent(UserEvent event) {
        log.info("Received user event for User ID: {} with action: {}", event.getId(), event.getAction());

        if ("DELETE".equals(event.getAction())) {
            userCacheRepository.deleteById(event.getId());
            log.info("Deleted UserCache for ID: {}", event.getId());
        } else {
            // CREATE or UPDATE
            UserCache userCache = userCacheRepository.findById(event.getId())
                    .orElse(UserCache.builder().id(event.getId()).build());

            userCache.setFullName(event.getFullName());
            userCache.setPhone(event.getPhone());
            userCache.setEmail(event.getEmail());
            userCache.setRole(event.getRole());
            userCache.setAvatarUrl(event.getAvatarUrl());

            userCacheRepository.save(userCache);
            log.info("Saved UserCache for ID: {}", event.getId());
        }
    }
}

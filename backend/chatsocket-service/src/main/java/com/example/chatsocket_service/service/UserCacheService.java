package com.example.chatsocket_service.service;

import com.example.chatsocket_service.model.UserCache;
import com.example.chatsocket_service.repository.UserCacheRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserCacheService {

    private final UserCacheRepository userCacheRepository;

    /**
     * Cập nhật hoặc thêm mới thông tin người dùng vào users_cache.
     * Được gọi khi người dùng kết nối với WebSocket.
     */
    public UserCache saveOrUpdate(UserCache user) {
        user.setLastActive(Instant.now());
        return userCacheRepository.save(user);
    }

    public Optional<UserCache> findById(String userId) {
        return userCacheRepository.findById(userId);
    }

    public List<UserCache> findByRole(String role) {
        return userCacheRepository.findByRole(role);
    }

    public void updateLastActive(String userId) {
        userCacheRepository.findById(userId).ifPresent(user -> {
            user.setLastActive(Instant.now());
            userCacheRepository.save(user);
        });
    }
}

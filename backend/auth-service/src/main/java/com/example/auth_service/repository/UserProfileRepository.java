package com.example.auth_service.repository;


import java.util.Optional;

// Thư viện hỗ trợ thao tác với MongoDB
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.example.auth_service.entity.UserProfile;

@Repository // Đánh dấu đây là tầng truy xuất dữ liệu (Data Access Layer)
public interface UserProfileRepository extends MongoRepository<UserProfile, String> {
    /**
     * Tìm hồ sơ người dùng dựa trên userId
     * Trả về Optional để tránh lỗi NullPointer nếu không tìm thấy
     */
    Optional<UserProfile> findByUserId(String userId);


    /**
     * Xóa hồ sơ người dùng dựa trên userId
     * Thường dùng khi tài khoản chính bị xóa
     */
    void deleteByUserId(String userId);
    
}

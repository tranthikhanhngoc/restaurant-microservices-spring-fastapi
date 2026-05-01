package com.example.auth_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.example.auth_service.entity.User;
//import com.example.auth_service.entity.UserProfile;

@Repository
public interface UserRepository extends MongoRepository<User, String> {
    /**
     * MongoRepository cung cấp sẵn các hàm: save(), delete(), findAll(), findById().
     * User: Đối tượng quản lý.
     * String: Kiểu dữ liệu của khóa chính (@Id).
     */

    /**
     * Tìm kiếm người dùng dựa vào Username
     * Trả về Optional giúp kiểm tra tài khoản có tồn tại hay không một cách an toàn
     */
    Optional<User> findByUsername(String username);
    List<User> findByRoleContaining(String role);
    // Optional<UserProfile> findByUserId(String userId);
    Optional<User> findByClerkId(String clerkId); // THÊM DÒNG NÀY
    Optional<User> findByEmail(String email);
    void deleteByClerkId(String clerkId);
    boolean existsByUsername(String username);

    boolean existsByEmail(String email);
    
}

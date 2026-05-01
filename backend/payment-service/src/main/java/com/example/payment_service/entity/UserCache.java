package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Bản sao thu nhỏ từ Auth Service
 * Phục vụ truy vấn nội bộ (Local Read), tránh gọi API liên dịch vụ
 * Đồng bộ qua Kafka topic: user-events
 */
@Document(collection = "users_cache")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserCache {

    @Id
    private String id;          // = userId từ Auth Service

    private String fullName;    // Tên đầy đủ

    private String phone;       // Số điện thoại

    private String email;       // Email

    private String role;        // CUSTOMER, STAFF, ADMIN

    private String avatarUrl;   // Hình đại diện

    @LastModifiedDate
    private LocalDateTime updatedAt;
}

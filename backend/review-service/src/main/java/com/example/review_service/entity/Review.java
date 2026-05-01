package com.example.review_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "reviews")
public class Review {
    @Id
    private String id;
    private String menuItemId; // ID của món ăn (tham chiếu từ menu-service)
    private String userId; // Clerk user ID
    private String userName; // Tên hiển thị của người dùng
    private String userAvatar; // URL avatar
    private int rating; // 1-5 sao
    private String comment; // Lời đánh giá
    private List<String> images; // Danh sách URL ảnh (upload qua Cloudinary)
    private String adminReply; // Nội dung trả lời của Admin
    private LocalDateTime adminReplyAt; // Thời gian trả lời
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

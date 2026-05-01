package com.example.review_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewRequest {
    private String menuItemId;
    private String userId;
    private String userName;
    private String userAvatar;
    private int rating; // 1-5
    private String comment;
    private List<String> images; // URL ảnh sau khi upload
}

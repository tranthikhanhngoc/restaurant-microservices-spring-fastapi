package com.example.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.example.auth_service.entity.User;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserEvent {
    private String id;
    private String fullName;
    private String email;
    private String phone;
    private String role;
    private String avatarUrl;
    private List<User.Address> addresses; // Thêm danh sách địa chỉ
    private String action; // CREATE, UPDATE, DELETE
}

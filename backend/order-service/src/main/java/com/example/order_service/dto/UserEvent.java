package com.example.order_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserEvent {
    private String id;        // Clerk User ID
    private String fullName;
    private String phone;
    private String email;
    private String role;
    private String avatarUrl;
    private List<AddressEvent> addresses; // Nhận danh sách địa chỉ
    private String action;    // CREATE, UPDATE, DELETE

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AddressEvent {
        private String id;
        private String recipientName;
        private String phoneNumber;
        private String street;
        private String ward;
        private String district;
        private String city;
        private Boolean isDefault;
    }
}

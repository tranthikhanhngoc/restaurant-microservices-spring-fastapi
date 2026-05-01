package com.example.auth_service.dto.request;

import lombok.Data;

@Data
public class UserProfileRequest {
    private String phoneNumber;
    
    // Các thông tin địa chỉ (Frontend gửi lên)
    private String recipientName;
    private String street;
    private String ward;
    private String district;
    private String city;
    private Boolean isDefault;
}
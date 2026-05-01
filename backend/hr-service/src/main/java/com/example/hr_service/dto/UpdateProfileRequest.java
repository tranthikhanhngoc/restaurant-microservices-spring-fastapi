package com.example.hr_service.dto;

import lombok.Data;

@Data
public class UpdateProfileRequest {
    private String address;
    private String avatarUrl;
}
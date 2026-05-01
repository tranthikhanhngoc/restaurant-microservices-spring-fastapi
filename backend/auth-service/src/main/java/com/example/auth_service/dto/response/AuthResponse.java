package com.example.auth_service.dto.response;

import java.util.List;

import com.example.auth_service.entity.Role;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String token;

    @Builder.Default
    private String tokenType = "Bearer";    

    private String userId;
    private String username;
    private String email;
    private String fullName;
    private List<Role> roles;
}

package com.example.auth_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponseDto {
    private String id;
    private String email;
    private String fullName;
    private String role; // Ví dụ: "RECEPTIONIST", "CHEF", "CUSTOMER"
    // Lưu ý: Tuyệt đối KHÔNG trả về password ở đây
}
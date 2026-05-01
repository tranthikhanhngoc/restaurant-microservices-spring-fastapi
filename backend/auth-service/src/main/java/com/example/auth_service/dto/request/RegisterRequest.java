// package com.example.auth_service.dto.request;

// import jakarta.validation.constraints.Email;
// import jakarta.validation.constraints.NotBlank;
// import jakarta.validation.constraints.Size;
// import lombok.AllArgsConstructor;
// import lombok.Builder;
// import lombok.Data;
// import lombok.NoArgsConstructor;

// @Data
// @Builder
// @NoArgsConstructor
// @AllArgsConstructor
// public class RegisterRequest {

//     @NotBlank(message = "Username không được để trống")
//     @Size(min = 3, max = 50, message = "Username phải từ 3 đến 50 ký tự")
//     private String username;

//     @NotBlank(message = "Email không được để trống")
//     @Email(message = "Email không hợp lệ")
//     private String email;

//     @NotBlank(message = "Mật khẩu không được để trống")
//     @Size(min = 6,  message = "Mật khẩu phải từ 6 ký tự trở lên")
//     private String password;

//     @NotBlank(message = "Full name không được để trống")
//     private String fullName;

//     private String phone;
//     private String address;
// }

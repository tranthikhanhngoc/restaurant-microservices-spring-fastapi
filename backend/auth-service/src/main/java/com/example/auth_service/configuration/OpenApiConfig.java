package com.example.auth_service.configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình OpenAPI (Swagger) cho dự án
 */
@Configuration // Đánh dấu đây là lớp cấu hình hệ thống
public class OpenApiConfig {

    @Bean // Spring sẽ quản lý đối tượng OpenAPI này như một Bean
    public OpenAPI customOpenAPI() {
        // Tên của cơ chế bảo mật (đặt tùy ý)
        final String securitySchemeName = "bearerAuth";
        
        return new OpenAPI()
                // 1. Cấu hình thông tin chung của API (Metadata)
                .info(new Info()
                        .title("Auth Service API") // Tiêu đề trang tài liệu
                        .description("JWT Authentication API for user registration and login") // Mô tả ngắn
                        .version("1.0.0") // Phiên bản API
                        .contact(new Contact() // Thông tin liên hệ
                                .name("Auth Service")
                                .email("tranthikhanhngoc.nt19@gmail.com")))
                
                // 2. Yêu cầu mọi API mặc định đều cần Token bảo mật (Security Requirement)
                .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
                
                // 3. Cấu hình định dạng của Token (Security Scheme)
                .components(new Components()
                        .addSecuritySchemes(securitySchemeName,
                                new SecurityScheme()
                                        .name(securitySchemeName)
                                        .type(SecurityScheme.Type.HTTP) // Loại bảo mật qua HTTP
                                        .scheme("bearer") // Sử dụng cơ chế Bearer Token
                                        .bearerFormat("JWT") // Định dạng của Token là JWT
                                        .description("Enter JWT token"))); // Hướng dẫn nhập token
    }
}
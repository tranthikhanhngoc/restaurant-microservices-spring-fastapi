package com.example.table_service.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Cấu hình Swagger/OpenAPI 3 cho ứng dụng Spring Boot
 * Class này định nghĩa metadata của API (tên, phiên bản, mô tả, thông tin liên hệ, license)
 * và server mặc định (thường là localhost khi dev) để hiển thị trên giao diện Swagger UI.
 * 
 * Khi truy cập /swagger-ui.html hoặc /v3/api-docs, thông tin này sẽ được hiển thị.
 */
@Configuration
public class SwaggerConfig {

    // Lấy port server từ file cấu hình (mặc định là 8082 nếu không khai báo)
    // Giúp Swagger tự động tạo URL đúng khi chạy local
    @Value("${server.port:8082}")
    private String serverPort;

    /**
     * Bean OpenAPI - Spring Boot sẽ tự động sử dụng bean này để cấu hình Swagger/OpenAPI
     * 
     * @return Đối tượng OpenAPI chứa toàn bộ thông tin metadata và server
     */
    @Bean
    public OpenAPI tableServiceOpenAPI() {

        // Định nghĩa server development (localhost)
        Server devServer = new Server();
        devServer.setUrl("http://localhost:" + serverPort);           // URL server local
        devServer.setDescription("Development Server");               // Mô tả hiển thị trên Swagger UI

        // Thông tin liên hệ (hiển thị ở phần Contact trong Swagger UI)
        Contact contact = new Contact();
        contact.setName("Restaurant Management System");              // Tên chủ sở hữu / nhóm phát triển
        contact.setEmail("contact@restaurant.com");                   // Email liên hệ

        // Thông tin giấy phép (license) của API
        License license = new License()
                .name("MIT License")                                  // Tên license
                .url("https://opensource.org/licenses/MIT");          // Link đến nội dung license

        // Thông tin tổng quan về API (phần chính hiển thị trên trang Swagger)
        Info info = new Info()
                .title("Table Service API")                           // Tiêu đề API
                .version("1.0.0")                                     // Phiên bản hiện tại
                .description("REST API for managing restaurant tables, areas, and categories") // Mô tả ngắn gọn
                .contact(contact)                                     // Liên kết với phần contact
                .license(license);                                    // Liên kết với license

        // Trả về đối tượng OpenAPI hoàn chỉnh
        return new OpenAPI()
                .info(info)                                           // Gắn thông tin API
                .servers(List.of(devServer));                         // Danh sách server (hiện chỉ có dev)
    }
}
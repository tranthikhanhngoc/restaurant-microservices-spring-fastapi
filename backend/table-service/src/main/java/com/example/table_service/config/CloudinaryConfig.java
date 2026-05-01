package com.example.table_service.config;

import com.cloudinary.Cloudinary;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.Map;

/**
 * Cấu hình Cloudinary - dịch vụ lưu trữ và quản lý hình ảnh/ media trên cloud
 * Class này tạo ra một Bean Cloudinary để các service khác có thể inject và sử dụng
 */
@Configuration
public class CloudinaryConfig {

    // Lấy thông tin cloud name từ file cấu hình (application.properties / application.yml)
    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    // Lấy API Key từ file cấu hình
    @Value("${cloudinary.api-key}")
    private String apiKey;

    // Lấy API Secret từ file cấu hình
    // Lưu ý: Đây là thông tin nhạy cảm, không nên commit trực tiếp vào source code
    @Value("${cloudinary.api-secret}")
    private String apiSecret;

    /**
     * Tạo và cung cấp Bean Cloudinary cho toàn bộ Spring Context
     * Bean này sẽ được inject vào các service khi cần upload / xử lý file media
     *
     * @return instance Cloudinary đã được cấu hình sẵn
     */
    @Bean
    public Cloudinary cloudinary() {
        // Tạo map chứa các thông tin xác thực cần thiết để kết nối Cloudinary
        Map<String, String> config = new HashMap<>();
        
        // Đặt tên cloud (mỗi tài khoản Cloudinary có một cloud name riêng)
        config.put("cloud_name", cloudName);
        
        // Khóa API dùng để xác thực các request
        config.put("api_key", apiKey);
        
        // Bí mật API - dùng để ký request (rất nhạy cảm)
        config.put("api_secret", apiSecret);

        // Khởi tạo đối tượng Cloudinary với cấu hình đã chuẩn bị
        return new Cloudinary(config);
    }
}
package com.example.menu_service.config;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình Cloudinary để hỗ trợ việc tải và quản lý hình ảnh món ăn.
 * Dữ liệu cấu hình dựa trên thông tin tài khoản Cloudinary của bạn.
 */
@Configuration
public class CloudinaryConfig {

    @Bean
    public Cloudinary cloudinary() {
        return new Cloudinary(ObjectUtils.asMap(
            "cloud_name", "dydyvfnf8",
            "api_key", "941482573732216",
            "api_secret", "rl9m7x9QD0oFYhHx659foEW3n7A",
            "secure", true // Khuyến nghị sử dụng HTTPS cho các URL hình ảnh
        ));
    }
}
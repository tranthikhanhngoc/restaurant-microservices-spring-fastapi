package com.example.table_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.Arrays;
import java.util.List;

/**
 * Cấu hình CORS (Cross-Origin Resource Sharing) toàn cục cho ứng dụng Spring Boot
 * Mục đích: Cho phép frontend (React, Vue, mobile, v.v.) chạy trên domain/port khác
 * có thể gọi API backend mà không bị trình duyệt chặn.
 * 
 * Class này tạo ra một Bean CorsFilter được Spring Security/ WebMvc tự động áp dụng
 * cho tất cả các request.
 */
@Configuration
public class CorsConfig {

    /**
     * Bean CorsFilter - sẽ được Spring thêm vào chuỗi filter của ứng dụng
     * 
     * @return CorsFilter đã được cấu hình chi tiết
     */
    @Bean
    public CorsFilter corsFilter() {
        // Đối tượng chứa các quy tắc CORS
        CorsConfiguration config = new CorsConfiguration();

        // Cho phép tất cả các origin (domain) - thường dùng trong môi trường dev
        // Lưu ý: "*" + allowCredentials(true) sẽ bị browser từ chối vì lý do bảo mật
        // Khi deploy production nên thay bằng danh sách domain cụ thể, ví dụ:
        // config.setAllowedOriginPatterns(List.of("https://yourdomain.com", "https://admin.yourdomain.com"));
        config.setAllowedOriginPatterns(List.of("*"));

        // Các HTTP method được phép gọi từ frontend
        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

        // Các header được phép gửi lên từ client
        config.setAllowedHeaders(Arrays.asList(
                "Authorization",      // Token JWT hoặc Bearer
                "Content-Type",       // application/json, multipart/form-data,...
                "Accept",
                "Origin",
                "X-Requested-With"
        ));

        // Cho phép gửi cookie / credentials (rất quan trọng khi dùng JWT trong cookie hoặc httpOnly cookie)
        config.setAllowCredentials(true);

        // Các header mà browser được phép đọc từ response (ví dụ: đọc token từ header Authorization)
        config.setExposedHeaders(List.of("Authorization"));

        // Thời gian cache preflight request (OPTIONS) - đơn vị giây
        // 3600s = 1 giờ → giảm số lượng request OPTIONS gửi lên server
        config.setMaxAge(3600L);

        // Áp dụng cấu hình CORS này cho tất cả các đường dẫn trong ứng dụng
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        // Trả về filter thực tế để Spring đưa vào chuỗi filter
        return new CorsFilter(source);
    }
}
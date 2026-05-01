package com.example.apigateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Cấu hình CORS tập trung cho API Gateway.
 * Đọc danh sách origins từ biến môi trường CORS_ALLOWED_ORIGINS (dấu phẩy phân cách).
 * Cách tiếp cận này thay thế cấu hình YAML để tránh lỗi parse chuỗi thành List.
 */
@Configuration // Sử dụng cấu hình Java
public class CorsConfig {

    // Đọc danh sách từ env var, fallback localhost khi dev
    @Value("${cors.allowed-origins:http://localhost:5173,http://localhost:3000,http://localhost:4173,https://api.ngoccreative.com,https://certifiedflavor.ngoccreative.com}")
    private String allowedOriginsRaw;

    @Bean
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration config = new CorsConfiguration();

        // Tách chuỗi bằng dấu phẩy thành danh sách origins
        List<String> origins = Arrays.asList(allowedOriginsRaw.split(","));
        config.setAllowedOrigins(origins);

        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return new CorsWebFilter(source);
    }
}

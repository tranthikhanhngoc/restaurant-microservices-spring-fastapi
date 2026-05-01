package com.example.hr_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            // Kích hoạt CORS
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable()) 
            .authorizeHttpRequests(auth -> auth
                // QUAN TRỌNG: Cho phép tất cả các method OPTIONS (pre-flight) đi qua mà không cần Token
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // Endpoint tạo nhân viên - cho phép không cần JWT (admin UI tự bảo vệ)
                // Paths tương đối với context-path /api/hr-shifts
                .requestMatchers(HttpMethod.POST, "/employees/create-with-clerk").permitAll()
                .requestMatchers(HttpMethod.POST, "/employees/bulk-create").permitAll()
                // Endpoint chấm công công khai - không cần đăng nhập (nhân viên tự quét QR)
                .requestMatchers(HttpMethod.PATCH, "/schedules/*/checkin-public").permitAll()
                // Các request khác cần Token
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        
        // Dùng allowedOriginPatterns("*") thay vì allowedOrigins để linh hoạt hơn
        // Lưu ý: Chỉ dùng pattern "*" khi dev, production nên set domain cụ thể
        configuration.setAllowedOriginPatterns(List.of("*")); // Chấp nhận cả localhost, 127.0.0.1...
        
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true); // Cho phép gửi Token/Cookie

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
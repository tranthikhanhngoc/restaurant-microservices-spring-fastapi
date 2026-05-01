package com.example.discovery_server;

// Nạp các thư viện cần thiết
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

@SpringBootApplication // Đánh dấu đây là ứng dụng Spring Boot
@EnableEurekaServer    // Kích hoạt chức năng Server quản lý (đăng ký) các microservices
public class DiscoveryServerApplication {

    public static void main(String[] args) {
        // Khởi chạy ứng dụng
        SpringApplication.run(DiscoveryServerApplication.class, args);
    }
}

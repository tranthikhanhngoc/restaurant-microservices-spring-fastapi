package com.example.order_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * Cấu hình WebClient để gọi các service khác
 */
@Configuration
public class WebClientConfig {
    
    @Value("${menu.service.url:http://localhost:8013}")
    private String menuServiceUrl;
    
    @Value("${table.service.url:http://localhost:8017}")
    private String tableServiceUrl;
    
    /**
     * WebClient để gọi Menu Service
     */
    @Bean
    public WebClient menuServiceClient() {
        return WebClient.builder()
                .baseUrl(menuServiceUrl)
                .build();
    }
    
    /**
     * WebClient để gọi Table Service
     */
    @Bean
    public WebClient tableServiceClient() {
        return WebClient.builder()
                .baseUrl(tableServiceUrl)
                .build();
    }
}

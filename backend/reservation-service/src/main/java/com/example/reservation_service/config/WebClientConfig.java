package com.example.reservation_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {
    @Value("${table.service.url:http://localhost:8017}")
    private String tableServiceUrl;

    @Bean
    public WebClient tableServiceClient() {
        return WebClient.builder()
                .baseUrl(tableServiceUrl)
                .build();
    }

    @Value("${order.service.url:http://localhost:8014}")
    private String orderServiceUrl;

    @Bean
    public WebClient orderServiceClient() {
        return WebClient.builder()
                .baseUrl(orderServiceUrl)
                .build();
    }
}

package com.example.order_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Cấu hình WebSocket với STOMP cho real-time shared cart
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    
    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Enable simple memory-based message broker
        // Clients sẽ subscribe vào các destination có prefix /topic
        config.enableSimpleBroker("/topic");
        
        // Prefix cho các message gửi từ client đến server
        config.setApplicationDestinationPrefixes("/app");
    }
    
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // WebSocket endpoint mà client sẽ connect tới
        registry.addEndpoint("/ws/orders")
                .setAllowedOriginPatterns("*")
                .withSockJS();
        
        // Thêm endpoint không có SockJS fallback
        registry.addEndpoint("/ws/orders")
                .setAllowedOriginPatterns("*");
    }
}

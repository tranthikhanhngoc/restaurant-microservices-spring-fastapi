package com.example.table_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Cấu hình WebSocket với STOMP cho real-time table status updates.
 * Client subscribe vào /topic/tables để nhận cập nhật trạng thái bàn.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Client subscribe vào các destination có prefix /topic
        config.enableSimpleBroker("/topic");
        // Prefix cho message gửi từ client đến server
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // WebSocket endpoint - có SockJS fallback và hỗ trợ CORS
        registry.addEndpoint("/ws/tables")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }
}

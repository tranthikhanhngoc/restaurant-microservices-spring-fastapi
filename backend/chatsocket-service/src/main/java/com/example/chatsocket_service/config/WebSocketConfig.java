package com.example.chatsocket_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration // Spring Context
@EnableWebSocketMessageBroker // WebSocket với Message Broker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS(); // dự phòng 
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.setApplicationDestinationPrefixes("/app");
        // Kích hoạt một "Simple Broker" (bộ điều phối tin nhắn đơn giản) chạy trên RAM
        // Các địa chỉ bắt đầu bằng các tiền tố này sẽ được dùng để Server gửi tin nhắn ngược lại cho Client
        // - /topic: Thường dùng cho cơ chế Pub/Sub (tất cả mọi người đều nhận được - Broadcast)
        // - /queue: Thường dùng cho gửi tin nhắn cá nhân (1-1)
        registry.enableSimpleBroker("/topic", "/queue");
    }
}

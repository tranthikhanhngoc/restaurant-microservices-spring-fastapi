package com.example.shipping_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Cấu hình WebSocket cho tính năng theo dõi GPS thời gian thực
 * 
 * Sử dụng STOMP (Simple Text Oriented Messaging Protocol) để:
 * - Tài xế gửi vị trí GPS lên server
 * - Server phát sóng (broadcast) vị trí đến khách hàng đang theo dõi
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    /**
     * Cấu hình Message Broker
     * - /topic: Kênh để client đăng ký nhận dữ liệu (subscribe)
     * - /app: Prefix cho client gửi dữ liệu lên server (publish)
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Client sẽ subscribe tại các đường dẫn bắt đầu bằng /topic
        // Ví dụ: /topic/order/123 để nhận vị trí đơn hàng 123
        config.enableSimpleBroker("/topic");
        
        // Client gửi message đến server với prefix /app
        // Ví dụ: /app/update-location/123 để cập nhật vị trí đơn hàng 123
        config.setApplicationDestinationPrefixes("/app");
    }

    /**
     * Đăng ký endpoint WebSocket
     * Client sẽ kết nối đến /ws-tracking để thiết lập kết nối WebSocket
     * withSockJS() cho phép fallback nếu trình duyệt không hỗ trợ WebSocket
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/api/shipping/ws-tracking")
                .setAllowedOriginPatterns("*") // Cho phép tất cả origin (config lại khi production)
                .withSockJS(); // Fallback cho các trình duyệt cũ
    }
}

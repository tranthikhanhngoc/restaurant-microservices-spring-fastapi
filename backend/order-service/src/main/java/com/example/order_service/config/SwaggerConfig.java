package com.example.order_service.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Cấu hình Swagger/OpenAPI documentation
 */
@Configuration
public class SwaggerConfig {
    
    @Value("${server.port:8018}")
    private String serverPort;
    
    @Bean
    public OpenAPI orderServiceOpenAPI() {
        Server localServer = new Server()
                .url("http://localhost:" + serverPort)
                .description("Local Development Server");
        
        Contact contact = new Contact()
                .name("Khánh Ngọc")
                .email("khanhngoc@example.com");
        
        Info info = new Info()
                .title("Order Service API")
                .version("1.0.0")
                .description("""
                        **Order Service** - Quản lý đơn hàng cho hệ thống nhà hàng
                        
                        ## Tính năng chính:
                        - **Delivery Orders**: Đặt hàng giao tận nơi
                        - **Dine-in Orders**: Đặt món tại quán với QR code
                        - **Staff-assisted Orders**: Nhân viên đặt hộ khách
                        - **Table Host Model**: Quản lý bàn với Host và PIN
                        - **Shared Cart**: Giỏ hàng chung cho khách cùng bàn
                        - **Real-time Updates**: WebSocket cho cập nhật thời gian thực
                        
                        ## Luồng xử lý:
                        1. **Delivery**: Cart → Commit → Payment → Kitchen → Shipping
                        2. **Dine-in**: QR Scan → Session → Shared Cart → Host Commit → Staff Confirm → Kitchen
                        3. **Staff Assist**: Staff Select Table → Add Items → Auto-Accept → Kitchen
                        """)
                .contact(contact);
        
        return new OpenAPI()
                .info(info)
                .servers(List.of(localServer));
    }
}

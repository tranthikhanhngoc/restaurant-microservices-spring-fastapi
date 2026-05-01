package com.example.payment_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "vnpay")
public class VnPayConfig {
    private String vnpTmnCode;
    private String vnpHashSecret;
    private String vnpUrl;
    private String vnpReturnUrl;
}

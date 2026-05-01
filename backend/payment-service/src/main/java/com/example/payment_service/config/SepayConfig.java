package com.example.payment_service.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "sepay")
@Data
public class SepayConfig {
    private String accountNo;
    private String bankCode;
    private String accountName;
    private String qrBaseUrl;
    private String apiKey;
}

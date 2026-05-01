package com.example.review_service.config;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CloudinaryConfig {

    @Bean
    public Cloudinary cloudinary() {
        return new Cloudinary(ObjectUtils.asMap(
                "cloud_name", "dydyvfnf8",
                "api_key", "941482573732216",
                "api_secret", "rl9m7x9QD0oFYhHx659foEW3n7A",
                "secure", true));
    }
}

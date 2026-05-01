package com.example.shipping_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

/**
 * MongoDB Configuration
 * Enable auditing for @CreatedDate and @LastModifiedDate
 */
@Configuration
@EnableMongoAuditing
public class MongoConfig {
}

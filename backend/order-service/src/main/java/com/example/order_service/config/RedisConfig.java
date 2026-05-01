package com.example.order_service.config;

import com.example.order_service.model.Cart;
import com.example.order_service.model.TableSession;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.StringRedisSerializer;

/**
 * Cấu hình Redis cho Session và Cart management
 */
@Configuration
public class RedisConfig {
    
    @Value("${spring.data.redis.host:localhost}")
    private String redisHost;
    
    @Value("${spring.data.redis.port:6379}")
    private int redisPort;
    
    @Bean
    public RedisConnectionFactory redisConnectionFactory() {
        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration();
        config.setHostName(redisHost);
        config.setPort(redisPort);
        return new LettuceConnectionFactory(config);
    }
    
    private ObjectMapper redisObjectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        mapper.activateDefaultTyping(
                mapper.getPolymorphicTypeValidator(),
                ObjectMapper.DefaultTyping.NON_FINAL,
                JsonTypeInfo.As.PROPERTY
        );
        return mapper;
    }
    
    /**
     * Template cho Table Session
     */
    @Bean
    public RedisTemplate<String, TableSession> tableSessionRedisTemplate(
            RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, TableSession> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);
        template.setKeySerializer(new StringRedisSerializer());
        
        org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer<TableSession> serializer = 
            new org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer<>(TableSession.class);
        // FIXME: Jackson2JsonRedisSerializer now needs ObjectMapper via constructor or setter if available
        // Unfortunately, in newer Spring Data Redis, you pass ObjectMapper to generic one, but for Jackson2JsonRedisSerializer it might use the default.
        // Let's use GenericJackson2JsonRedisSerializer with specific typing disabled, or just make sure ObjectMapper is set
        serializer.setObjectMapper(redisObjectMapper());
            
        template.setValueSerializer(serializer);
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(serializer);
        template.afterPropertiesSet();
        return template;
    }
    
    /**
     * Template cho Cart
     */
    @Bean
    public RedisTemplate<String, Cart> cartRedisTemplate(
            RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, Cart> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);
        template.setKeySerializer(new StringRedisSerializer());
        
        org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer<Cart> serializer = 
            new org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer<>(Cart.class);
        serializer.setObjectMapper(redisObjectMapper());
            
        template.setValueSerializer(serializer);
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(serializer);
        template.afterPropertiesSet();
        return template;
    }
    
    /**
     * Generic template
     */
    @Bean
    public RedisTemplate<String, Object> redisTemplate(
            RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);
        template.setKeySerializer(new StringRedisSerializer());
        
        org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer serializer = 
            new org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer(redisObjectMapper());
            
        template.setValueSerializer(serializer);
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(serializer);
        template.afterPropertiesSet();
        return template;
    }
}

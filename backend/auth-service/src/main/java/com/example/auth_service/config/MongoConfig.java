// package com.example.auth_service.config;

// import com.mongodb.ConnectionString;
// import com.mongodb.MongoClientSettings;
// import com.mongodb.client.MongoClient;
// import com.mongodb.client.MongoClients;
// import org.springframework.context.annotation.Bean;
// import org.springframework.context.annotation.Configuration;
// import org.springframework.data.mongodb.core.MongoTemplate;

// @Configuration
// public class MongoConfig {

//     @Bean
//     public MongoClient mongoClient() {
//         // HARD CODE: Ép buộc kết nối vào đúng địa chỉ này
//         ConnectionString connectionString = new ConnectionString("mongodb://localhost:27017/service_authdb");
        
//         MongoClientSettings mongoClientSettings = MongoClientSettings.builder()
//                 .applyConnectionString(connectionString)
//                 .build();
        
//         return MongoClients.create(mongoClientSettings);
//     }

//     @Bean
//     public MongoTemplate mongoTemplate() {
//         return new MongoTemplate(mongoClient(), "service_authdb");
//     }
// }
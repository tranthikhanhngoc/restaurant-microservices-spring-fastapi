// Gói chứa thư mục dự án 
package com.example.auth_service;


// Import thư viện từ spring framework
// 1. Thư viện khởi chạy ứng dụng Spring Boot
import org.springframework.boot.SpringApplication; 
import org.springframework.boot.CommandLineRunner;

// 2. Cấu hình annotation để đánh dấu đây là ứng dụng Spring Boot tự động cấu hình
import org.springframework.boot.autoconfigure.SpringBootApplication;

// 3. Kích hoạt kiểm soát dữ liệu tự động MongoDB
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.context.annotation.Bean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.example.auth_service.repository.UserRepository;

@SpringBootApplication 
//tìm các file có đánh dấu @RestController, @Service, @Repository
//tự động khởi tạo (instantiate) các class này và kết nối chúng lại với nhau (Dependency Injection).
@EnableMongoAuditing
public class AuthServiceApplication {

	private static final Logger log = LoggerFactory.getLogger(AuthServiceApplication.class);

	public static void main(String[] args) {
		SpringApplication.run(AuthServiceApplication.class, args); // Phương thức khởi chạy ứng dụng Spring Boot:sẽ tạo ra một Spring Context
	}

	@Bean
	CommandLineRunner logDbInfo(MongoTemplate mongoTemplate, UserRepository userRepository) {
		return args -> {
			String dbName = mongoTemplate.getDb().getName();
			log.info("╔══════════════════════════════════════════════════╗");
			log.info("║       AUTH SERVICE - DATABASE INFO               ║");
			log.info("╠══════════════════════════════════════════════════╣");
			log.info("║ Database Name : {}", dbName);
			log.info("║ Collections   : {}", mongoTemplate.getCollectionNames());
			log.info("║ Users count   : {}", userRepository.count());
			log.info("╚══════════════════════════════════════════════════╝");
		};
	}

}



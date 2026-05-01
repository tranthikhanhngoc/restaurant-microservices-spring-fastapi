package com.example.order_service.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;

/**
 * Cấu hình MongoDB với Auditing.
 *
 * Dùng ApplicationRunner (chạy SAU khi Spring context khởi động hoàn toàn) để:
 *   1. Drop index cũ `order_number` / `order_number_1` (còn sót từ phiên schema cũ)
 *   2. Tạo lại index đúng trên `order_code` với sparse=true (tránh null duplicate)
 */
@Configuration
@EnableMongoAuditing
@Slf4j
public class MongoConfig implements ApplicationRunner {

    private final MongoTemplate mongoTemplate;

    public MongoConfig(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        fixOrderIndexes();
    }

    private void fixOrderIndexes() {
        try {
            var indexOps = mongoTemplate.indexOps("orders");

            // Drop bất kỳ index nào tên chứa "order_number" (legacy schema)
            indexOps.getIndexInfo().forEach(info -> {
                String name = info.getName();
                if (name != null && name.toLowerCase().contains("order_number")) {
                    try {
                        indexOps.dropIndex(name);
                        log.warn("[MongoConfig] Dropped obsolete index '{}' from orders", name);
                    } catch (Exception ex) {
                        log.error("[MongoConfig] Could not drop index '{}': {}", name, ex.getMessage());
                    }
                }
            });

            // Tạo index đúng: order_code unique + sparse (bỏ qua null)
            indexOps.ensureIndex(
                new Index()
                    .on("order_code", Sort.Direction.ASC)
                    .unique()
                    .sparse()
                    .named("order_code_unique_sparse")
            );

            log.info("[MongoConfig] ✓ orders indexes OK");

        } catch (Exception e) {
            log.error("[MongoConfig] Error fixing indexes: {}", e.getMessage());
        }
    }
}

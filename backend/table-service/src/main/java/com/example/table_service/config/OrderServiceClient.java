package com.example.table_service.config;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

/**
 * REST Client giao tiếp với order-service để lấy dữ liệu thống kê (revenue, trends, radar...)
 * order-service cần expose API tương ứng.
 */
@FeignClient(name = "order-service", url = "${order-service.url:http://localhost:8081}", fallback = OrderServiceClientFallback.class)
public interface OrderServiceClient {

    @GetMapping("/api/orders/analytics/areas")
    AreaAnalyticsDto getAreaAnalytics(@RequestParam("areaIds") List<String> areaIds);
}

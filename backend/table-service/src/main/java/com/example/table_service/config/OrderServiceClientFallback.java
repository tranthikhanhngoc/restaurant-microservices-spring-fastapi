package com.example.table_service.config;

import org.springframework.stereotype.Component;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Component
class OrderServiceClientFallback implements OrderServiceClient {
    @Override
    public AreaAnalyticsDto getAreaAnalytics(List<String> areaIds) {
        // Fallback khi order-service không gọi được (down hoặc timeout)
        return AreaAnalyticsDto.builder()
                .totalRevenue("0")
                .revenueData(Collections.emptyList())
                .trends(Collections.emptyList())
                .hourlyOccupancy(Collections.emptyMap())
                .radarData(Collections.emptyList())
                .build();
    }
}

package com.example.table_service.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class AnalyticsSummaryResponse {
    
    private long totalTables;
    private Map<String, Long> byStatus;
    private long totalAreas;
    private long totalCategories;
    private double averageOccupancyRate;
    private AreaOccupancy bestPerformingArea;
    private AreaOccupancy lowestPerformingArea;
    
    @Data
    @Builder
    public static class AreaOccupancy {
        private String id;
        private String name;
        private double occupancyRate;
    }
}

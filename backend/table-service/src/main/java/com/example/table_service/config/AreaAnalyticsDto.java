package com.example.table_service.config;

import com.example.table_service.dto.response.AreaAnalyticsResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AreaAnalyticsDto {
    private String totalRevenue;
    private Map<String, Map<String, Integer>> hourlyOccupancy;
    private List<AreaAnalyticsResponse.TrendData> trends;
    private List<AreaAnalyticsResponse.RadarMetrics> radarData;
    private List<AreaAnalyticsResponse.RevenueData> revenueData;
}

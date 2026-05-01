package com.example.order_service.dto.response.report;

import lombok.Builder;
import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class AdminReportResponse {
    private double totalRevenue;
    private int totalOrders;
    private int totalItemsSold;
    private double averageOrderValue;

    // Doanh thu tổng (không giới hạn ngày)
    private double totalRevenueAllTime;

    private List<ChartData> revenueOverTime;
    private Map<String, Double> revenueByType; // TAKEAWAY, DINE_IN, DELIVERY

    // Top món bán chạy (sắp xếp giảm dần theo quantity)
    private List<ItemReportDto> topSellingItems;
}

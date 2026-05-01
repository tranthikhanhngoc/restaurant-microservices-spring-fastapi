package com.example.order_service.dto.response.report;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class WaiterReportResponse {
    private double totalRevenue;
    private int totalItemsServed;
    private int totalRoundsServed;
    private List<ItemReportDto> itemsServed;
}

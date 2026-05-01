package com.example.order_service.dto.response.report;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class ChefReportResponse {
    private int totalItemsCooked;
    private int totalCompletedOrders;
    private String mostCookedDishName;
    private int mostCookedDishQuantity;
    private List<ItemReportDto> itemsCooked;
}

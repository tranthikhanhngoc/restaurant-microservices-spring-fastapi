package com.example.order_service.dto.response.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ItemReportDto {
    private String menuItemId;
    private String name;
    private int quantity;
    private double revenueGenerated;
}

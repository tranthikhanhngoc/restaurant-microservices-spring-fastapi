package com.example.order_service.dto.response.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShipperReportResponse {
    private int totalOrdersDelivered;
    private int totalOrdersFailed;
    private double totalShippingFees;
    // You can add more metrics here like averageDeliveryTime if needed
}

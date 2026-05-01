package com.example.order_service.dto.response.report;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ReceptionistReportResponse {
    private double totalRevenueHandled;
    private int totalOrdersHandled;
    
    private int totalCheckIns;       // Số lượt check-in khách (reservation)
    private int totalCreatedOrders;  // Số đơn tạo trực tiếp tại quầy 
    private int totalCanceledOrders; // Số đơn đã hủy
    private int totalServicedTurns;  // Số lượt phục vụ (xác nhận đơn online/round)
}

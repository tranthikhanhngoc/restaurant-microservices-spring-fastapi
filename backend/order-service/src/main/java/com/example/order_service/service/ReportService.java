package com.example.order_service.service;

import com.example.order_service.dto.response.report.*;
import com.example.order_service.entity.enums.PaymentStatus;
import com.example.order_service.entity.enums.OrderStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationExpression;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportService {

    private final MongoTemplate mongoTemplate;
    private final ReservationClientService reservationClientService;

    /**
     * Báo cáo phục vụ (Waiter): dựa trên từng orderRound mà họ phục vụ.
     */
    public WaiterReportResponse getWaiterReport(String staffId, LocalDateTime startDate, LocalDateTime endDate) {
        // Match order has rounds served by this staff within date range
        Criteria criteria = new Criteria();
        List<Criteria> andCriteria = new ArrayList<>();
        
        andCriteria.add(Criteria.where("order_status").in("COMPLETED", "CLOSED")); // Only finished orders
        
        if (startDate != null && endDate != null) {
            andCriteria.add(Criteria.where("created_at").gte(startDate).lte(endDate));
        }

        criteria.andOperator(andCriteria.toArray(new Criteria[0]));

        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.unwind("order_rounds"),
                Aggregation.match(Criteria.where("order_rounds.served_by.staffId").is(staffId)),
                Aggregation.unwind("order_rounds.items"),
                // Only non-cancelled items
                Aggregation.match(Criteria.where("order_rounds.items.itemStatus").ne("CANCELLED")),
                Aggregation.project()
                        .and("order_rounds.items.menuItemId").as("menuItemId")
                        .and("order_rounds.items.name").as("name")
                        .and("order_rounds.items.quantity").as("quantity")
                        .and(ctx -> new Document("$multiply", java.util.Arrays.asList(
                                new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$order_rounds.items.quantity", 0))),
                                new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$order_rounds.items.unitPrice", 0)))
                        ))).as("itemRevenue"),
                Aggregation.group("menuItemId")
                        .first("name").as("name")
                        .sum("quantity").as("totalQuantity")
                        .sum("itemRevenue").as("revenueGenerated")
        );

        AggregationResults<Map> results = mongoTemplate.aggregate(agg, "orders", Map.class);
        
        double totalRevenue = 0;
        int totalItemsServed = 0;
        List<ItemReportDto> items = new ArrayList<>();
        
        for (Map result : results.getMappedResults()) {
            String menuId = (String) result.get("_id");
            String name = (String) result.get("name");
            int quantity = result.get("totalQuantity") != null ? ((Number) result.get("totalQuantity")).intValue() : 0;
            double rev = result.get("revenueGenerated") != null ? ((Number) result.get("revenueGenerated")).doubleValue() : 0.0;
            
            totalRevenue += rev;
            totalItemsServed += quantity;
            items.add(new ItemReportDto(menuId, name, quantity, rev));
        }

        // 2. Calculate unique rounds served
        Criteria roundCriteria = Criteria.where("order_rounds.servedBy.id").is(staffId);
        if (startDate != null && endDate != null) {
            roundCriteria = roundCriteria.and("created_at").gte(startDate).lte(endDate);
        }

        Aggregation roundAgg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("order_status").in("COMPLETED", "CLOSED")),
                Aggregation.unwind("order_rounds"),
                Aggregation.match(roundCriteria),
                Aggregation.group("orderCode", "order_rounds.roundId")
        );
        AggregationResults<Map> roundResults = mongoTemplate.aggregate(roundAgg, "orders", Map.class);
        int totalRoundsServed = roundResults.getMappedResults().size();

        return WaiterReportResponse.builder()
                .totalRevenue(totalRevenue)
                .totalItemsServed(totalItemsServed)
                .totalRoundsServed(totalRoundsServed)
                .itemsServed(items)
                .build();
    }

    /**
     * Báo cáo Bếp (Chef)
     */
    public ChefReportResponse getChefReport(String staffId, LocalDateTime startDate, LocalDateTime endDate) {
        Criteria criteria = new Criteria();
        List<Criteria> andCriteria = new ArrayList<>();
        
        if (startDate != null && endDate != null) {
            andCriteria.add(Criteria.where("created_at").gte(startDate).lte(endDate));
        }
        if (!andCriteria.isEmpty()) {
            criteria.andOperator(andCriteria.toArray(new Criteria[0]));
        }

        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.unwind("order_rounds"),
                Aggregation.match(Criteria.where("order_rounds.chef.staffId").is(staffId)),
                Aggregation.unwind("order_rounds.items"),
                Aggregation.match(Criteria.where("order_rounds.items.itemStatus").in("READY", "SERVED")),
                Aggregation.group("order_rounds.items.menuItemId")
                        .first("order_rounds.items.name").as("name")
                        .sum("order_rounds.items.quantity").as("totalQuantity")
        );

        AggregationResults<Map> results = mongoTemplate.aggregate(agg, "orders", Map.class);
        
        int totalItemsCooked = 0;
        List<ItemReportDto> items = new ArrayList<>();
        String mostCookedDishName = "N/A";
        int mostCookedDishQuantity = 0;
        
        for (Map result : results.getMappedResults()) {
            String menuId = (String) result.get("_id");
            String name = (String) result.get("name");
            int quantity = result.get("totalQuantity") != null ? ((Number) result.get("totalQuantity")).intValue() : 0;
            
            totalItemsCooked += quantity;
            items.add(new ItemReportDto(menuId, name, quantity, 0));
            
            if (quantity > mostCookedDishQuantity) {
                mostCookedDishQuantity = quantity;
                mostCookedDishName = name;
            }
        }

        return ChefReportResponse.builder()
                .totalItemsCooked(totalItemsCooked)
                .mostCookedDishName(mostCookedDishName)
                .mostCookedDishQuantity(mostCookedDishQuantity)
                .itemsCooked(items)
                .build();
    }

    /**
     * Báo cáo Lễ tân (Receptionist)
     */
    public ReceptionistReportResponse getReceptionistReport(String staffId, LocalDateTime startDate, LocalDateTime endDate) {
        Criteria payCriteria = Criteria.where("payment_status").is(PaymentStatus.PAID);
        if (startDate != null && endDate != null) {
            payCriteria = payCriteria.and("created_at").gte(startDate).lte(endDate);
        }

        Aggregation payAgg = Aggregation.newAggregation(
                Aggregation.match(payCriteria),
                Aggregation.project()
                        .and(ctx -> new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$pricing.totalAmount", 0)))).as("amount"),
                Aggregation.group()
                        .sum("amount").as("totalRevenue")
                        .count().as("totalOrders")
        );
        AggregationResults<Map> payResults = mongoTemplate.aggregate(payAgg, "orders", Map.class);
        
        double totalRev = 0;
        int totalOrders = 0;
        if (!payResults.getMappedResults().isEmpty()) {
            Map result = payResults.getMappedResults().get(0);
            totalRev = ((Number) result.getOrDefault("totalRevenue", 0)).doubleValue();
            totalOrders = ((Number) result.getOrDefault("totalOrders", 0)).intValue();
        }

        long checkIns = reservationClientService.getCheckInCount(staffId, startDate, endDate);

        return ReceptionistReportResponse.builder()
                .totalRevenueHandled(totalRev)
                .totalOrdersHandled(totalOrders)
                .totalCheckIns((int) checkIns)
                .build();
    }

    /**
     * Báo cáo Shipper
     */
    public ShipperReportResponse getShipperReport(String staffId, LocalDateTime startDate, LocalDateTime endDate) {
        Criteria successCriteria = Criteria.where("restaurant_details.shipperId").is(staffId)
                .and("order_status").in("DELIVERED", "COMPLETED");
        if (startDate != null && endDate != null) {
            successCriteria = successCriteria.and("updated_at").gte(startDate).lte(endDate);
        }

        Aggregation feeAgg = Aggregation.newAggregation(
                Aggregation.match(successCriteria),
                Aggregation.group()
                        .sum(ctx -> new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$shipping_details.shippingFee", 0)))).as("totalFees")
                        .count().as("totalDelivered")
        );
        AggregationResults<Map> feeResults = mongoTemplate.aggregate(feeAgg, "orders", Map.class);
        
        double totalFees = 0;
        int totalDelivered = 0;
        if (!feeResults.getMappedResults().isEmpty()) {
            Map result = feeResults.getMappedResults().get(0);
            totalFees = ((Number) result.getOrDefault("totalFees", 0)).doubleValue();
            totalDelivered = ((Number) result.getOrDefault("totalDelivered", 0)).intValue();
        }

        return ShipperReportResponse.builder()
                .totalOrdersDelivered(totalDelivered)
                .totalShippingFees(totalFees)
                .build();
    }

    /**
     * Báo cáo Admin tổng quan
     */
    public AdminReportResponse getAdminReport(LocalDateTime startDate, LocalDateTime endDate, String groupBy) {
        Criteria criteria = new Criteria().orOperator(
                Criteria.where("payment_status").is(PaymentStatus.PAID),
                Criteria.where("order_status").in(OrderStatus.PAID, OrderStatus.COMPLETED, OrderStatus.CLOSED, OrderStatus.DELIVERED)
        );
        if (startDate != null && endDate != null) {
            criteria = criteria.and("created_at").gte(startDate).lte(endDate);
        }

        String dateFormat = "%Y-%m-%d";
        if ("MONTH".equalsIgnoreCase(groupBy)) {
            dateFormat = "%Y-%m";
        } else if ("YEAR".equalsIgnoreCase(groupBy)) {
            dateFormat = "%Y";
        }

        final String finalDateFormat = dateFormat;
        AggregationExpression dateToStringExpr = ctx -> new Document("$dateToString",
                new Document("format", finalDateFormat)
                        .append("date", new Document("$ifNull", java.util.Arrays.asList("$created_at", new java.util.Date(0))))
                        .append("timezone", "+07:00")
        );

        Aggregation timeAgg = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.project()
                        .and(dateToStringExpr).as("dateLabel")
                        .and(ctx -> new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$pricing.totalAmount", 0)))).as("amount"),
                Aggregation.group("dateLabel")
                        .sum("amount").as("revenue"),
                Aggregation.sort(Sort.Direction.ASC, "_id")
        );

        AggregationResults<Map> timeResults = mongoTemplate.aggregate(timeAgg, "orders", Map.class);
        List<ChartData> chartDataList = new ArrayList<>();
        double totalRev = 0;
        for (Map row : timeResults.getMappedResults()) {
            String label = (String) row.get("_id");
            if (label == null) continue;
            double rev = row.get("revenue") != null ? ((Number) row.get("revenue")).doubleValue() : 0.0;
            chartDataList.add(new ChartData(label, rev));
            totalRev += rev;
        }

        Aggregation typeAgg = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.project("order_type")
                        .and(ctx -> new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$pricing.totalAmount", 0)))).as("amount"),
                Aggregation.group("order_type")
                        .sum("amount").as("revenue")
                        .count().as("count")
        );
        AggregationResults<Map> typeResults = mongoTemplate.aggregate(typeAgg, "orders", Map.class);
        Map<String, Double> revenueByType = new HashMap<>();
        int totalOrders = 0;
        for (Map row : typeResults.getMappedResults()) {
            String type = (String) row.get("_id");
            if (type == null) continue;
            double rev = row.get("revenue") != null ? ((Number) row.get("revenue")).doubleValue() : 0.0;
            int count = row.get("count") != null ? ((Number) row.get("count")).intValue() : 0;
            revenueByType.put(type, rev);
            totalOrders += count;
        }

        Aggregation topItemsAgg = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.unwind("order_rounds"),
                Aggregation.unwind("order_rounds.items"),
                Aggregation.match(Criteria.where("order_rounds.items.itemStatus").ne("CANCELLED")),
                Aggregation.project()
                        .and("order_rounds.items.menuItemId").as("menuItemId")
                        .and("order_rounds.items.name").as("name")
                        .and("order_rounds.items.quantity").as("quantity")
                        .and(ctx -> new Document("$multiply", java.util.Arrays.asList(
                                new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$order_rounds.items.quantity", 0))),
                                new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$order_rounds.items.unitPrice", 0)))
                        ))).as("itemRevenue"),
                Aggregation.group("menuItemId")
                        .first("name").as("name")
                        .sum("quantity").as("totalQuantity")
                        .sum("itemRevenue").as("revenueGenerated"),
                Aggregation.sort(Sort.Direction.DESC, "totalQuantity")
        );
        AggregationResults<Map> topItemsResults = mongoTemplate.aggregate(topItemsAgg, "orders", Map.class);
        List<ItemReportDto> topSellingItems = new ArrayList<>();
        for (Map row : topItemsResults.getMappedResults()) {
            String menuId = (String) row.get("_id");
            String name = (String) row.get("name");
            int qty = row.get("totalQuantity") != null ? ((Number) row.get("totalQuantity")).intValue() : 0;
            double revenue = row.get("revenueGenerated") != null ? ((Number) row.get("revenueGenerated")).doubleValue() : 0.0;
            topSellingItems.add(new ItemReportDto(menuId, name, qty, revenue));
        }

        Aggregation allTimeAgg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("payment_status").is(PaymentStatus.PAID)),
                Aggregation.project()
                        .and(ctx -> new Document("$toDouble", new Document("$ifNull", java.util.Arrays.asList("$pricing.totalAmount", 0)))).as("amount"),
                Aggregation.group()
                        .sum("amount").as("total")
        );
        AggregationResults<Map> allTimeResults = mongoTemplate.aggregate(allTimeAgg, "orders", Map.class);
        double totalRevenueAllTime = 0;
        if (!allTimeResults.getMappedResults().isEmpty()) {
            totalRevenueAllTime = ((Number) allTimeResults.getMappedResults().get(0).getOrDefault("total", 0)).doubleValue();
        }

        int totalItemsSold = topSellingItems.stream().mapToInt(ItemReportDto::getQuantity).sum();

        return AdminReportResponse.builder()
                .totalRevenue(totalRev)
                .totalOrders(totalOrders)
                .totalItemsSold(totalItemsSold)
                .averageOrderValue(totalOrders > 0 ? totalRev / totalOrders : 0)
                .totalRevenueAllTime(totalRevenueAllTime)
                .revenueOverTime(chartDataList)
                .revenueByType(revenueByType)
                .topSellingItems(topSellingItems)
                .build();
    }
}

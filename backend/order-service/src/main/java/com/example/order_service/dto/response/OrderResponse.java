package com.example.order_service.dto.response;

import com.example.order_service.entity.*;
import com.example.order_service.entity.enums.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Response cho đơn hàng
 *
 * - DINE_IN: dùng trường orderRounds (nested lượt gọi món)
 * - DELIVERY/TAKEAWAY: dùng trường items (flat list)
 */
public record OrderResponse(
        String id,
        String orderCode,
        OrderSource source,
        OrderType orderType,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        OrderStatus orderStatus,
        CustomerInfo customer,
        RestaurantDetails restaurantDetails,
        ShippingDetails shippingDetails,

        /** Danh sách các lượt gọi món — CHỈ cho DINE_IN */
        List<OrderRound> orderRounds,

        /** Danh sách món phẳng — CHỈ cho DELIVERY/TAKEAWAY */
        List<OrderItemResponse> items,

        OrderPricing pricing,
        RefundDetails refundDetails,
        String note,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}

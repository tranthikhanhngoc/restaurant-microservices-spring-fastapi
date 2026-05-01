package com.example.order_service.entity;

import com.example.order_service.entity.enums.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Entity chính cho Đơn hàng
 * Hỗ trợ 3 loại: DELIVERY, DINE_IN, TAKEAWAY
 *
 * DINE_IN sử dụng cấu trúc nested orderRounds để phản ánh:
 * "gọi nhiều lượt" — mỗi lượt có trạng thái riêng, phục vụ riêng.
 */
@Document(collection = "orders")
@CompoundIndexes({
        @CompoundIndex(name = "status_created_idx", def = "{'order_status': 1, 'created_at': -1}"),
        @CompoundIndex(name = "table_status_idx", def = "{'restaurant_details.tableId': 1, 'order_status': 1}"),
        @CompoundIndex(name = "customer_idx", def = "{'customer.userId': 1}")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    private String id;

    /**
     * Mã đơn hàng hiển thị cho khách (VD: ORD-20260228-X72)
     * sparse=true: bỏ qua document có giá trị null thay vì báo lỗi duplicate
     */
    @Indexed(unique = true, sparse = true)
    @Field("order_code")
    private String orderCode;

    /**
     * Nguồn đặt hàng: WEB_ONLINE | IN_RESTAURANT
     */
    private OrderSource source;

    /**
     * Loại đơn hàng: DELIVERY | DINE_IN | TAKEAWAY
     */
    @Field("order_type")
    private OrderType orderType;

    /**
     * Phương thức thanh toán
     */
    @Field("payment_method")
    private PaymentMethod paymentMethod;

    /**
     * Trạng thái thanh toán
     */
    @Field("payment_status")
    @Builder.Default
    private PaymentStatus paymentStatus = PaymentStatus.UNPAID;

    /**
     * Trạng thái đơn hàng tổng thể
     * DINE_IN: OPEN (khách đang ngồi) → PAYMENT_REQUESTED → COMPLETED
     * Từng lượt gọi món có trạng thái riêng trong orderRounds[].status
     */
    @Field("order_status")
    private OrderStatus orderStatus;

    // ==================== THÔNG TIN KHÁCH HÀNG ====================

    private CustomerInfo customer;

    // ==================== THÔNG TIN NHÀ HÀNG ====================

    /**
     * Chi tiết nhà hàng (embedded) — Dùng cho Dine-in
     */
    @Field("restaurant_details")
    private RestaurantDetails restaurantDetails;

    // ==================== THÔNG TIN VẬN CHUYỂN ====================

    /**
     * Chi tiết vận chuyển (embedded) — Dùng cho Delivery
     */
    @Field("shipping_details")
    private ShippingDetails shippingDetails;

    // ==================== DINE_IN: CÁC LƯỢT GỌI MÓN ====================

    /**
     * Danh sách các lượt gọi món.
     * - DINE_IN: nhiều lượt, mỗi lượt có trạng thái riêng
     * - DELIVERY/TAKEAWAY: 1 lượt duy nhất (roundId=1) chứa toàn bộ items
     *
     * Dùng $push để thêm lượt mới thay vì update toàn bộ document.
     */
    @Field("order_rounds")
    @Builder.Default
    private List<OrderRound> orderRounds = new ArrayList<>();

    // ==================== GIÁ TIỀN ====================

    /**
     * Thông tin giá tiền (tính tổng của TẤT CẢ orderRounds hoặc items)
     */
    private OrderPricing pricing;

    // ==================== HOÀN TIỀN ====================

    /**
     * Thông tin hoàn tiền (chỉ áp dụng khi paymentStatus = PAID và có món bị hủy)
     */
    @Field("refund_details")
    private RefundDetails refundDetails;

    // ==================== GHI CHÚ ====================

    private String note;
    
    @Field("cancelled_by_staff_id")
    private String cancelledByStaffId; // ID nhân viên thực hiện hủy đơn

    // ==================== AUDIT ====================

    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Field("updated_at")
    private LocalDateTime updatedAt;

    /**
     * Kiểm tra điều kiện có thể thanh toán.
     * Chỉ cho phép thanh toán nếu tất cả các lượt con đã hoàn thành.
     */
    public boolean canPay() {
        if (orderRounds == null || orderRounds.isEmpty()) {
            return false;
        }
        return orderRounds.stream().allMatch(round -> round.getStatus() == RoundStatus.COMPLETED);
    }
}
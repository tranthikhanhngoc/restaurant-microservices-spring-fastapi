package com.example.order_service.entity;

import com.example.order_service.entity.enums.ItemStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Thông tin món ăn trong một lượt gọi món (OrderRound)
 * Snapshot giá và tên tại thời điểm đặt để tránh ảnh hưởng khi Menu thay đổi
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderItem {

    private String menuItemId;     // Reference to Menu Service item ID

    private String name;           // Snapshot tên món tại thời điểm đặt

    private BigDecimal unitPrice;  // Snapshot giá tại thời điểm đặt

    private int quantity;          // Số lượng

    private String note;           // Ghi chú từng món (ví dụ: "Không hành", "Thêm mắm tôm")

    /**
     * Trạng thái từng món: PENDING_CONFIRM → COOKING → READY → SERVED
     * Dùng khi 1 lượt có món ra trước, món ra sau
     */
    @Builder.Default
    private ItemStatus itemStatus = ItemStatus.PENDING_CONFIRM;

    /**
     * Thời gian thêm món (snapshot từ CartItem)
     */
    private LocalDateTime addedAt;

    /**
     * Lý do bếp từ chối nấu món này (chỉ có giá trị khi itemStatus = CANCELLED)
     */
    private String cancelReason;

    /**
     * Tính tổng tiền cho item này
     */
    public BigDecimal getSubtotal() {
        if (unitPrice == null) return BigDecimal.ZERO;
        return unitPrice.multiply(BigDecimal.valueOf(quantity));
    }
}

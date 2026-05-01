package com.example.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Event nhận từ Kafka topic "table-connected".
 * Được publish bởi table-service khi khách quét QR và kết nối bàn thành công.
 * Order-service consume event này để tự động tạo DINE_IN Order.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TableConnectedEvent {

    /** ID của bàn (MongoDB ObjectId dạng String) */
    private String tableId;

    /** Tên/số bàn hiển thị (ví dụ: "5", "VIP 01") */
    private String tableName;

    /** Tên khu vực */
    private String areaName;

    /** ID khu vực */
    private String areaId;

    /** Token QR đã được dùng để xác thực (dùng để tham chiếu nếu cần) */
    private String qrCodeToken;

    /** Thời điểm kết nối bàn */
    private LocalDateTime connectedAt;

    /** ID khách hàng (nếu có) */
    private String customerId;

    /** Tên khách hàng (nếu có) */
    private String customerName;
}

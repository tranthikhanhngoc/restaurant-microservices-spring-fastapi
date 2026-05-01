package com.example.order_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;

/**
 * Hóa đơn bán hàng — Collection: invoices
 *
 * Chỉ lưu thông tin thuần về hóa đơn (tracking in ấn) + tham chiếu đến Order.
 * Mọi dữ liệu về khách hàng, sản phẩm, tổng tiền... đều đọc từ Order khi cần.
 *
 * Mỗi lần khách nhấn "In hóa đơn":
 *   - Lần đầu: tạo invoice mới, printCount = 1
 *   - Lần sau:  tăng printCount, cập nhật lastPrintedAt
 */
@Document(collection = "invoices")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Invoice {

    @Id
    private String id;

    /** Số hóa đơn tự sinh, VD: INV-20260327-3842 */
    @Indexed(unique = true)
    @Field("invoice_number")
    private String invoiceNumber;

    /** Khóa ngoại đến Order (1-1) */
    @Indexed(unique = true)
    @Field("order_id")
    private String orderId;

    // ─── Tracking in ───────────────────────────────────────────
    @Field("is_printed")
    @Builder.Default
    private boolean isPrinted = false;

    @Field("print_count")
    @Builder.Default
    private int printCount = 0;

    @Field("last_printed_at")
    private LocalDateTime lastPrintedAt;

    // ─── Audit ─────────────────────────────────────────────────
    @CreatedDate
    @Field("issued_at")
    private LocalDateTime issuedAt;
}

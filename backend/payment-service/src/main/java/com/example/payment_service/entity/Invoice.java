package com.example.payment_service.entity;

import com.example.payment_service.entity.enums.InvoiceStatusEnum;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Entity Hóa đơn đỏ (Snapshot vĩnh viễn)
 * Collection: invoices
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "invoices")
public class Invoice {
    
    @Id
    private String id;                       // Số hóa đơn (INV-...)
    
    @Indexed
    private String paymentId;                // Khóa ngoại trỏ về payment
    
    @Indexed
    private String orderId;                  // Khóa ngoại orderId để truy vấn nhanh
    
    private InvoiceStatusEnum status;        // ISSUED | CANCELLED
    
    // 1. DỮ LIỆU TÀI CHÍNH
    private FinancialSnapshot financialSnapshot;
    
    // 2. THÔNG TIN XUẤT HÓA ĐƠN
    private IssuanceInfo issuanceInfo;
}

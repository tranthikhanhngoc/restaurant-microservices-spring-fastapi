package com.example.payment_service.entity;

import com.example.payment_service.entity.enums.PaymentMethodEnum;
import com.example.payment_service.entity.enums.PaymentStatusEnum;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Entity thanh toán
 * Collection: payments
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "payments")
public class Payment {
    
    @Id
    private String id;                           // Mã giao dịch (PAY-...)
    
    @Indexed
    private String orderId;                      // Liên kết Order Service
    
    @Indexed
    private String userId;                       // ID người trả tiền
    
    // 1. THÔNG TIN GIAO DỊCH
    private double amount;                       // Tổng số tiền thực tế phải thu
    private Double orderAmount;                  // Tiền đơn hàng (tiền món)
    private Double shippingFee;                  // Phí vận chuyển
    private Double walletAmountUsed;             // Số dư ví đã được áp dụng
    private String currency;                     // VND
    private PaymentMethodEnum method;            // MOMO | VNPAY | CASH | BANK_TRANSFER | COD
    private PaymentStatusEnum status;            // PENDING | SUCCESS | FAILED | EXPIRED | REFUNDED
    
    // 2. CHI TIẾT THANH TOÁN ONLINE (Nếu có)
    private GatewayDetails gatewayDetails;
    
    // 3. THÔNG TIN XÁC NHẬN (Cho thanh toán tại quầy)
    private Confirmation confirmation;

    // 4. THÔNG TIN VÍ (Nạp tiền hoặc có dùng tiền ví để thanh toán)
    // walletInfo.walletId          => ID của document Wallet
    // walletInfo.walletTransactionId => ID WalletTransaction để UI tra cứu trực tiếp, không cần query phụ
    private WalletInfo walletInfo;
    
    // 5. LỊCH SỬ TRẠNG THÁI
    @Builder.Default
    private List<StatusHistory> history = new ArrayList<>();
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
}

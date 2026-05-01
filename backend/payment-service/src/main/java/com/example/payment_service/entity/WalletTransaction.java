package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "wallet_transactions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WalletTransaction {
    @Id
    private String id;
    
    @Indexed
    private String walletId;
    
    @Indexed
    private String userId;
    
    private Double amount;
    
    private String transactionType; // TOPUP, PAYMENT, REFUND
    
    private String referenceId; // orderId hoặc paymentId liên quan
    
    private String description;
    
    @CreatedDate
    private LocalDateTime createdAt;
}

package com.example.payment_service.repository;

import com.example.payment_service.entity.Payment;
import com.example.payment_service.entity.enums.PaymentMethodEnum;
import com.example.payment_service.entity.enums.PaymentStatusEnum;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends MongoRepository<Payment, String> {
    
    Optional<Payment> findByOrderId(String orderId);

    Optional<Payment> findFirstByOrderIdOrderByCreatedAtDesc(String orderId);
    
    // Tìm kiếm thông qua nested object gatewayDetails
    Optional<Payment> findByGatewayDetailsTransactionId(String transactionId);
    
    List<Payment> findByStatus(PaymentStatusEnum status);
    
    List<Payment> findByMethod(PaymentMethodEnum method);
}

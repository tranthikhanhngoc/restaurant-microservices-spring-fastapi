package com.example.payment_service.repository;

import com.example.payment_service.entity.Invoice;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends MongoRepository<Invoice, String> {
    Optional<Invoice> findByPaymentId(String paymentId);
    List<Invoice> findByOrderId(String orderId);
}

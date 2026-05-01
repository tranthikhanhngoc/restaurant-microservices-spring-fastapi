package com.example.payment_service.service;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.entity.Payment;

import java.util.List;
import java.util.Optional;

/**
 * Service interface for payment operations.
 */
public interface PaymentService {
    
    /**
     * Create a new payment using the appropriate strategy.
     */
    PaymentResponse createPayment(PaymentRequest request);
    
    /**
     * Find payment by ID.
     */
    Optional<Payment> findById(String id);
    
    /**
     * Find payment by order ID.
     */
    Optional<Payment> findByOrderId(String orderId);
    
    /**
     * Update payment status by gateway transactionId (for VNPay callbacks).
     */
    Payment updatePaymentStatus(String transactionId, String status);

    /**
     * Update payment status by orderId (for SePay webhook).
     */
    Payment updatePaymentByOrderId(String orderId, String status);

    /**
     * Get all payments.
     */
    List<Payment> findAll();

    /**
     * Retry publishing Kafka payment-success event for a specific orderId.
     * Used to fix orders stuck at UNPAID after a payment already succeeded.
     */
    Payment retryPaymentEvent(String orderId);
}

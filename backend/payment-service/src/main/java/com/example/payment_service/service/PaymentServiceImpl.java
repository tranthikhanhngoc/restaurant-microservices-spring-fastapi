package com.example.payment_service.service;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.entity.*;
import com.example.payment_service.entity.enums.PaymentMethodEnum;
import com.example.payment_service.entity.enums.PaymentStatusEnum;
import com.example.payment_service.kafka.PaymentEventProducer;
import com.example.payment_service.repository.PaymentRepository;
import com.example.payment_service.service.WalletService;
import com.example.payment_service.strategy.PaymentStrategy;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentEventProducer paymentEventProducer;
    private final WalletService walletService;
    private final List<PaymentStrategy> strategies;
    private final Map<String, PaymentStrategy> strategyMap = new HashMap<>();

    @PostConstruct
    public void init() {
        for (PaymentStrategy strategy : strategies) {
            strategyMap.put(strategy.getPaymentMethod().toUpperCase(), strategy);
            log.info("Registered payment strategy: {}", strategy.getPaymentMethod());
        }
    }

    @Override
    public PaymentResponse createPayment(PaymentRequest request) {
        String method = request.getMethod().toUpperCase();
        PaymentStrategy strategy = strategyMap.get(method);
        if (strategy == null) {
            throw new IllegalArgumentException("Phương thức thanh toán không hỗ trợ: " + method);
        }

        PaymentResponse response = strategy.processPayment(request);

        Optional<Payment> existingPaymentOpt = paymentRepository
                .findFirstByOrderIdOrderByCreatedAtDesc(request.getOrderId());

        Payment payment;
        if (existingPaymentOpt.isPresent()) {
            payment = existingPaymentOpt.get();

            // Cập nhật thông tin giao dịch (flat fields)
            payment.setAmount(request.getAmount());
            payment.setCurrency("VND");
            payment.setMethod(toPaymentMethodEnum(method));
            payment.setOrderAmount(request.getOrderAmount());
            payment.setShippingFee(request.getShippingFee());
            payment.setWalletAmountUsed(request.getWalletAmountUsed());
            if (request.getUserId() != null) {
                payment.setUserId(request.getUserId());
            }

            // Cập nhật gateway details
            GatewayDetails gateway = payment.getGatewayDetails();
            if (gateway == null) {
                gateway = new GatewayDetails();
            }
            gateway.setTransactionId(response.getTransactionId());
            gateway.setPaymentUrl(response.getPaymentUrl());
            payment.setGatewayDetails(gateway);

            // Cập nhật trạng thái & ghi lịch sử
            PaymentStatusEnum newStatus = toPaymentStatusEnum(response.getStatus());
            payment.setStatus(newStatus);
            addStatusHistory(payment, newStatus);
            payment.setUpdatedAt(LocalDateTime.now());

            log.info("Updating existing payment for order {}: method={}, status={}",
                    request.getOrderId(), method, response.getStatus());
        } else {
            PaymentStatusEnum initialStatus = toPaymentStatusEnum(response.getStatus());

            GatewayDetails gateway = GatewayDetails.builder()
                    .transactionId(response.getTransactionId())
                    .paymentUrl(response.getPaymentUrl())
                    .build();

            List<StatusHistory> history = new ArrayList<>();
            history.add(StatusHistory.builder()
                    .status(initialStatus)
                    .time(LocalDateTime.now())
                    .build());

            payment = Payment.builder()
                    .orderId(request.getOrderId())
                    .userId(request.getUserId())
                    .amount(request.getAmount())
                    .orderAmount(request.getOrderAmount())
                    .shippingFee(request.getShippingFee())
                    .walletAmountUsed(request.getWalletAmountUsed())
                    .currency("VND")
                    .method(toPaymentMethodEnum(method))
                    .status(initialStatus)
                    .gatewayDetails(gateway)
                    .history(history)
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();
            log.info("Created new payment for order {}: method={}, status={}",
                    request.getOrderId(), method, response.getStatus());
        }

        paymentRepository.save(payment);

        if (PaymentStatusEnum.SUCCESS.equals(payment.getStatus())) {
            publishPaymentSuccessEvent(payment);
        }

        return response;
    }

    @Override
    public Optional<Payment> findById(String id) {
        return paymentRepository.findById(id);
    }

    @Override
    public Optional<Payment> findByOrderId(String orderId) {
        return paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(orderId);
    }

    @Override
    public Payment updatePaymentStatus(String transactionId, String status) {
        // Query deeply via gatewayDetails.transactionId
        Payment payment = paymentRepository.findByGatewayDetailsTransactionId(transactionId)
                .orElseThrow(
                        () -> new IllegalArgumentException("Payment not found for transactionId: " + transactionId));

        PaymentStatusEnum newStatus = toPaymentStatusEnum(status);
        payment.setStatus(newStatus);
        payment.setUpdatedAt(LocalDateTime.now());

        // Ghi lịch sử trạng thái
        addStatusHistory(payment, newStatus);

        log.info("Updated payment {} status to {}", transactionId, status);
        Payment saved = paymentRepository.save(payment);

        if (PaymentStatusEnum.SUCCESS.equals(saved.getStatus())) {
            publishPaymentSuccessEvent(saved);
        }

        return saved;
    }

    @Override
    public Payment updatePaymentByOrderId(String orderId, String status) {
        Payment payment = paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found for orderId: " + orderId));

        PaymentStatusEnum newStatus = toPaymentStatusEnum(status);
        payment.setStatus(newStatus);
        payment.setUpdatedAt(LocalDateTime.now());

        addStatusHistory(payment, newStatus);

        log.info("Updated payment for order {} status to {}", orderId, status);
        Payment saved = paymentRepository.save(payment);

        if (PaymentStatusEnum.SUCCESS.equals(saved.getStatus())) {
            publishPaymentSuccessEvent(saved);
        }

        return saved;
    }

    @Override
    public List<Payment> findAll() {
        return paymentRepository.findAll();
    }

    @Override
    public Payment retryPaymentEvent(String orderId) {
        Payment payment = paymentRepository.findFirstByOrderIdOrderByCreatedAtDesc(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found for orderId: " + orderId));

        if (!PaymentStatusEnum.SUCCESS.equals(payment.getStatus())) {
            throw new IllegalStateException(
                    "Cannot retry event: payment is not SUCCESS (current status: " + payment.getStatus() + ")");
        }

        log.info("🔄 Retrying Kafka payment-success event for orderId={}, paymentId={}",
                orderId, payment.getId());
        publishPaymentSuccessEvent(payment);
        return payment;
    }

    private void publishPaymentSuccessEvent(Payment payment) {
        if (payment.getOrderId() != null && payment.getOrderId().startsWith("TOPUP")) {
            try {
                // Lấy userId trực tiếp từ Payment object (đã lưu ở bước khởi tạo)
                String userId = payment.getUserId();
                if (userId == null) {
                    log.error("Invalid TOPUP payment: userId is null for paymentId: {}", payment.getId());
                    return;
                }

                // Idempotency: kiểm tra xem đã xử lý topup cho payment này chưa
                boolean alreadyProcessed = walletService.getTransactions(userId).stream()
                        .anyMatch(tx -> payment.getId().equals(tx.getReferenceId()));
                if (alreadyProcessed) {
                    log.info("Topup already processed for payment {}, skipping", payment.getId());
                    return;
                }

                // Nạp tiền và nhận WalletTransaction vừa tạo
                WalletTransaction walletTx =
                        walletService.addBalance(userId, payment.getAmount(), payment.getId(),
                                "Nạp tiền vào ví qua " + payment.getMethod());

                // Tạo WalletInfo liên kết Payment → WalletTransaction
                Wallet wallet = walletService.getWallet(userId);
                WalletInfo walletInfo = WalletInfo.builder()
                                .walletId(wallet.getId())
                                .walletTransactionId(walletTx.getId())
                                .previousBalance(wallet.getBalance() - payment.getAmount())
                                .newBalance(wallet.getBalance())
                                .build();
                payment.setWalletInfo(walletInfo);
                paymentRepository.save(payment);

                log.info("Top-up successful for user: {}, amount: {}, walletTxId: {}",
                        userId, payment.getAmount(), walletTx.getId());
            } catch (Exception e) {
                log.error("Failed to process topup for payment {}: {}", payment.getId(), e.getMessage());
            }
            return;
        }

        // Deduct wallet if used
        if (payment.getWalletAmountUsed() != null && payment.getWalletAmountUsed() > 0 && payment.getUserId() != null) {
            try {
                boolean alreadyDeducted = walletService.getTransactions(payment.getUserId()).stream()
                        .anyMatch(tx -> payment.getId().equals(tx.getReferenceId()) && tx.getDescription() != null && tx.getDescription().startsWith("Thanh"));
                if (!alreadyDeducted) {
                    walletService.deductBalance(payment.getUserId(), payment.getWalletAmountUsed(),
                            payment.getId(), "Thanh toán giao dịch " + payment.getOrderId());
                } else {
                    log.info("Wallet deduction already processed for payment {}, skipping", payment.getId());
                }
            } catch (Exception e) {
                log.error("Lỗi khi trừ tiền ví cho đơn {}: {}", payment.getOrderId(), e.getMessage());
            }
        }

        try {
            paymentEventProducer.publishPaymentSuccess(payment);
        } catch (Exception e) {
            log.error("Failed to publish payment success event for order {}: {}",
                    payment.getOrderId(), e.getMessage());
        }
    }

    /**
     * Thêm một entry vào lịch sử trạng thái
     */
    private void addStatusHistory(Payment payment, PaymentStatusEnum status) {
        if (payment.getHistory() == null) {
            payment.setHistory(new ArrayList<>());
        }
        payment.getHistory().add(StatusHistory.builder()
                .status(status)
                .time(LocalDateTime.now())
                .build());
    }

    /**
     * Convert String method to PaymentMethodEnum safely.
     */
    private PaymentMethodEnum toPaymentMethodEnum(String method) {
        if (method == null)
            throw new IllegalArgumentException("Payment method is required");
        return PaymentMethodEnum.valueOf(method.toUpperCase());
    }

    /**
     * Convert String status to PaymentStatusEnum safely
     */
    private PaymentStatusEnum toPaymentStatusEnum(String status) {
        if (status == null)
            return PaymentStatusEnum.PENDING;
        try {
            return PaymentStatusEnum.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            // "CREATED" map to PENDING for Sepay logic
            if (status.equalsIgnoreCase("CREATED")) {
                return PaymentStatusEnum.PENDING;
            }
            return PaymentStatusEnum.PENDING;
        }
    }
}

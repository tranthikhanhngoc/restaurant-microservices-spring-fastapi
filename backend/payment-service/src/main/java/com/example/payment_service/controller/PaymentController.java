package com.example.payment_service.controller;

import com.example.payment_service.config.AuthHeaderFilter;
import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.entity.Payment;
import com.example.payment_service.service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;
    private final com.example.payment_service.config.SepayConfig sepayConfig;

    // Tạo thanh toán mới (Hỗ trợ COD, VNPAY, SEPAY)
    @PostMapping
    public ResponseEntity<PaymentResponse> createPayment(@Valid @RequestBody PaymentRequest request) {
        log.info("Tạo thanh toán: Đơn hàng {}, Phương thức {}", request.getOrderId(), request.getMethod());
        return ResponseEntity.ok(paymentService.createPayment(request));
    }

    // Lấy thông tin thanh toán qua ID
    @GetMapping("/{id}")
    public ResponseEntity<Payment> getPaymentById(@PathVariable String id) {
        return paymentService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Lấy thông tin thanh toán theo mã đơn hàng (orderId)
    @GetMapping("/order/{orderId}")
    public ResponseEntity<Payment> getPaymentByOrderId(@PathVariable String orderId) {
        return paymentService.findByOrderId(orderId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Liệt kê toàn bộ giao dịch thanh toán - ADMIN, STAFF & RECEPTIONIST
    @GetMapping
    public ResponseEntity<?> getAllPayments(HttpServletRequest request) {
        if (!AuthHeaderFilter.hasAnyRole(request, "ADMIN", "STAFF", "RECEPTIONIST")) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden", "message", "Chỉ ADMIN, STAFF hoặc RECEPTIONIST mới có thể xem tất cả giao dịch."));
        }
        return ResponseEntity.ok(paymentService.findAll());
    }

    // Xử lý callback từ VNPay sau khi khách thanh toán xong
    @GetMapping("/vnpay/callback")
    public ResponseEntity<Map<String, Object>> vnpayCallback(
            @RequestParam(name = "vnp_TxnRef") String txnRef,
            @RequestParam(name = "vnp_ResponseCode") String responseCode,
            @RequestParam(name = "vnp_TransactionNo", required = false) String transactionNo) {

        log.info("VNPay Callback: Mã GD={}, Mã phản hồi={}", txnRef, responseCode);

        String status = "00".equals(responseCode) ? "SUCCESS" : "FAILED";
        String message = "SUCCESS".equals(status) ? "Thành công" : "Thất bại (" + responseCode + ")";

        // Extract real Order ID (format: ORDERID_TIMESTAMP)
        String orderId = txnRef;
        if (txnRef.contains("_")) {
            orderId = txnRef.substring(0, txnRef.lastIndexOf("_"));
        }

        try {
            paymentService.updatePaymentStatus(txnRef, status);
        } catch (Exception e) {
            log.error("Lỗi cập nhật VNPay: {}", e.getMessage());
        }

        return ResponseEntity.ok(Map.of("status", status, "message", message, "orderId", orderId));
    }

    // Xử lý Webhook từ SePay khi nhận được tiền qua chuyển khoản QR
    @PostMapping("/sepay/webhook")
    public ResponseEntity<Map<String, Object>> sepayCallback(
            @RequestBody Map<String, Object> payload,
            @RequestHeader(value = "Authorization", required = false) String authorization) {

        try {
            log.info("Webhook SePay Raw Payload: {}", payload);
            log.info("Webhook SePay Auth Header: {}", authorization);

            // 1. Xác thực API Key
            String apiKey = sepayConfig.getApiKey();
            if (authorization == null || !authorization.startsWith("Apikey ")
                    || authorization.length() < 8
                    || !authorization.substring(7).trim().equals(apiKey)) {
                log.error("SePay Webhook: Invalid API Key. Received: {}", authorization);
                return ResponseEntity.status(403).body(Map.of("success", false, "message", "Invalid API Key"));
            }

            // 2. Lấy nội dung chuyển khoản an toàn
            String description = "";
            Object contentObj = payload.get("content");
            Object descObj    = payload.get("description");
            if (contentObj instanceof String) {
                description = (String) contentObj;
            } else if (descObj instanceof String) {
                description = (String) descObj;
            }
            log.info("SePay extracted description/content: '{}'", description);

            // 3. Parse OrderID
            // orderId có thể là MongoDB ObjectId hex (24 ký tự a-f0-9) hoặc số thuần — hỗ trợ cả hai
            String orderId = null;
            if (description != null && !description.isEmpty()) {
                // Ưu tiên: Tìm chuỗi số, chữ, hoặc dấu gạch dưới ngay sau DH hoặc TEST
                // Ví dụ: DH69cf3c471ae6486d1a86fccc, DHTOPUP_user_123_456, TEST1234
                java.util.regex.Matcher matcher = java.util.regex.Pattern
                        .compile("(?:DH|TEST)([A-Za-z0-9_]+)")
                        .matcher(description);
                if (matcher.find()) {
                    orderId = matcher.group(1);
                } else {
                    // Fallback 2: bất kỳ chuỗi hex 24 ký tự nào trong description
                    java.util.regex.Matcher matcherAny = java.util.regex.Pattern
                            .compile("([a-fA-F0-9]{24})")
                            .matcher(description);
                    if (matcherAny.find()) {
                        orderId = matcherAny.group(1);
                    }
                }
            }
            log.info("SePay parsed OrderID: '{}'", orderId);

            // 4. Cập nhật trạng thái payment qua service (đảm bảo Kafka event được publish)
            if (orderId != null) {
                try {
                    paymentService.updatePaymentByOrderId(orderId, "SUCCESS");
                    log.info("SePay: Đã xác nhận thanh toán cho đơn hàng {}", orderId);
                } catch (Exception ex) {
                    log.warn("SePay: Không tìm thấy payment cho orderId '{}': {}", orderId, ex.getMessage());
                }
            } else {
                log.warn("SePay: Không parse được OrderID từ nội dung '{}'", description);
            }

            // Luôn trả 200 OK để SePay không retry
            return ResponseEntity.ok(Map.of("success", true, "message", "OK"));

        } catch (Exception e) {
            log.error("SePay Webhook: Exception xử lý webhook", e);
            return ResponseEntity.ok(Map.of("success", true, "message", "Processed with error (logged)"));
        }
    }

    // Xác nhận đã nhận tiền mặt (COD) - CHỈ STAFF hoặc ADMIN
    @PostMapping("/cod/confirm/{orderId}")
    public ResponseEntity<?> confirmCodPayment(@PathVariable String orderId, HttpServletRequest request) {
        if (!AuthHeaderFilter.hasAnyRole(request, "ADMIN", "STAFF")) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden", "message", "Chỉ STAFF hoặc ADMIN mới có thể xác nhận COD."));
        }
        log.info("Xác nhận COD: Đơn hàng {} bởi userId={}", orderId, AuthHeaderFilter.getCurrentUserId(request));
        return ResponseEntity.ok(paymentService.updatePaymentStatus("COD_" + orderId, "SUCCESS"));
    }

    /**
     * Retry Kafka payment-success event cho order đã thanh toán nhưng order vẫn UNPAID.
     * Dùng khi order-service bị restart và miss event.
     *
     * POST /api/payments/retry-event/{orderId}
     */
    @PostMapping("/retry-event/{orderId}")
    public ResponseEntity<Map<String, Object>> retryPaymentEvent(@PathVariable String orderId, HttpServletRequest request) {
        // CHỈ ADMIN mới được retry Kafka event
        if (!AuthHeaderFilter.isAdmin(request)) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden", "message", "Chỉ ADMIN mới có thể thực hiện thao tác này."));
        }
        log.info("🔄 Retry Kafka event request for orderId={} by userId={}", orderId, AuthHeaderFilter.getCurrentUserId(request));
        try {
            Payment payment = paymentService.retryPaymentEvent(orderId);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Kafka event đã được re-publish thành công",
                    "orderId", orderId,
                    "paymentId", payment.getId(),
                    "paymentStatus", payment.getStatus().name()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(400).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Force cập nhật payment thành SUCCESS và bắn Kafka event ngay lập tức.
     * Dùng trong trường hợp VNPAY/SEPAY webhook không cập nhật được payment.
     *
     * POST /api/payments/force-paid/{orderId}
     */
    @PostMapping("/force-paid/{orderId}")
    public ResponseEntity<Map<String, Object>> forceMarkPaid(@PathVariable String orderId, HttpServletRequest request) {
        // CHỈ ADMIN mới được force mark paid (thao tác cực kỳ nguy hiểm)
        if (!AuthHeaderFilter.isAdmin(request)) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden", "message", "Chỉ ADMIN mới có thể thực hiện thao tác này."));
        }
        log.info("💳 Force mark payment as paid for orderId={} by userId={}", orderId, AuthHeaderFilter.getCurrentUserId(request));
        try {
            Payment payment = paymentService.updatePaymentByOrderId(orderId, "SUCCESS");
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Payment đã được cập nhật thành SUCCESS và Kafka event đã được publish",
                    "orderId", orderId,
                    "paymentId", payment.getId(),
                    "paymentStatus", payment.getStatus().name()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }
}
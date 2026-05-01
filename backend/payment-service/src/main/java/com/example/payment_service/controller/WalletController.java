package com.example.payment_service.controller;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.entity.Wallet;
import com.example.payment_service.entity.WalletTransaction;
import com.example.payment_service.service.PaymentService;
import com.example.payment_service.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments/wallet")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(originPatterns = "*")
public class WalletController {

    private final WalletService walletService;
    private final PaymentService paymentService;

    @GetMapping("/{userId}")
    public ResponseEntity<Wallet> getWallet(@PathVariable String userId) {
        try {
            log.info("GET /wallet/{} called", userId);
            Wallet wallet = walletService.getWallet(userId);
            log.info("Wallet found/created: {}", wallet);
            return ResponseEntity.ok(wallet);
        } catch (Exception e) {
            log.error("ERROR in getWallet for userId={}: {}", userId, e.getMessage(), e);
            throw e;
        }
    }

    @GetMapping("/{userId}/history")
    public ResponseEntity<List<WalletTransaction>> getHistory(@PathVariable String userId) {
        try {
            log.info("GET /wallet/{}/history called", userId);
            List<WalletTransaction> txs = walletService.getTransactions(userId);
            log.info("Found {} transactions for userId={}", txs.size(), userId);
            return ResponseEntity.ok(txs);
        } catch (Exception e) {
            log.error("ERROR in getHistory for userId={}: {}", userId, e.getMessage(), e);
            throw e;
        }
    }

    @PostMapping("/topup")
    public ResponseEntity<PaymentResponse> topupWallet(@RequestBody Map<String, Object> payload) {
        String userId = (String) payload.get("userId");
        Double amount = Double.valueOf(payload.get("amount").toString());
        String method = (String) payload.get("method"); // VNPAY, MOMO
        
        // Loại bỏ mọi ký tự đặc biệt khỏi userId để mã giao dịch chỉ chứa chữ và số.
        // Lý do: Các ngân hàng thường xóa bỏ dấu gạch dưới (_) trong nội dung chuyển khoản.
        String safeUserId = userId.replaceAll("[^a-zA-Z0-9]", "");
        String dummyOrderId = "TOPUP" + safeUserId + System.currentTimeMillis();
        
        log.info("Khởi tạo nạp tiền ví: user {}, amount {}, method {}", userId, amount, method);

        PaymentRequest req = new PaymentRequest();
        req.setOrderId(dummyOrderId);
        req.setUserId(userId);
        req.setAmount(amount);
        req.setMethod(method);
        req.setCustomerName("Topup User " + userId);
        req.setDescription("Nạp tiền vào ví");

        PaymentResponse response = paymentService.createPayment(req);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/all")
    public ResponseEntity<List<Wallet>> getAllWallets() {
        log.info("GET /api/payments/wallet/all called (ADMIN)");
        return ResponseEntity.ok(walletService.getAllWallets());
    }
}

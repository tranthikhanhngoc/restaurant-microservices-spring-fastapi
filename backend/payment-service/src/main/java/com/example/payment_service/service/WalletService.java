package com.example.payment_service.service;

import com.example.payment_service.entity.Wallet;
import com.example.payment_service.entity.WalletTransaction;

import java.util.List;

public interface WalletService {
    Wallet getWallet(String userId);
    List<WalletTransaction> getTransactions(String userId);

    /**
     * Cộng tiền vào ví và trả về WalletTransaction vừa tạo.
     * Caller (PaymentServiceImpl) sẽ dùng transaction.getId() để lưu vào Payment.walletInfo.
     */
    WalletTransaction addBalance(String userId, Double amount, String referenceId, String description);

    Wallet deductBalance(String userId, Double amount, String referenceId, String description);
    List<Wallet> getAllWallets();
}

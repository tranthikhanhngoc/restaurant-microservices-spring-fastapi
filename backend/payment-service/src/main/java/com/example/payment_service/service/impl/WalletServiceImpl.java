package com.example.payment_service.service.impl;

import com.example.payment_service.entity.Wallet;
import com.example.payment_service.entity.WalletTransaction;
import com.example.payment_service.repository.WalletRepository;
import com.example.payment_service.repository.WalletTransactionRepository;
import com.example.payment_service.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletServiceImpl implements WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;

    @Override
    public Wallet getWallet(String userId) {
        return walletRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Wallet newWallet = Wallet.builder()
                            .userId(userId)
                            .balance(0.0)
                            .currency("VND")
                            .build();
                    return walletRepository.save(newWallet);
                });
    }

    @Override
    public List<WalletTransaction> getTransactions(String userId) {
        return walletTransactionRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Override
    public WalletTransaction addBalance(String userId, Double amount, String referenceId, String description) {
        Wallet wallet = getWallet(userId);
        Double previousBalance = wallet.getBalance();
        wallet.setBalance(previousBalance + amount);
        wallet = walletRepository.save(wallet);

        String txType = description.toLowerCase().contains("refund") ? "REFUND" : "TOPUP";
        WalletTransaction tx = WalletTransaction.builder()
                .walletId(wallet.getId())
                .userId(userId)
                .amount(amount)
                .transactionType(txType)
                .referenceId(referenceId)
                .description(description)
                .build();
        WalletTransaction savedTx = walletTransactionRepository.save(tx);

        log.info("Added {} to wallet for user {} (tx={}). Balance: {} -> {}",
                amount, userId, savedTx.getId(), previousBalance, wallet.getBalance());
        return savedTx;
    }

    @Override
    public Wallet deductBalance(String userId, Double amount, String referenceId, String description) {
        Wallet wallet = getWallet(userId);
        if (wallet.getBalance() < amount) {
            throw new IllegalArgumentException("Số dư trong ví không đủ để thanh toán");
        }
        wallet.setBalance(wallet.getBalance() - amount);
        wallet = walletRepository.save(wallet);

        WalletTransaction tx = WalletTransaction.builder()
                .walletId(wallet.getId())
                .userId(userId)
                .amount(-amount)
                .transactionType("PAYMENT")
                .referenceId(referenceId)
                .description(description)
                .build();
        walletTransactionRepository.save(tx);
        
        log.info("Deducted {} from wallet for user {}. New balance: {}", amount, userId, wallet.getBalance());
        return wallet;
    }

    @Override
    public List<Wallet> getAllWallets() {
        return walletRepository.findAll();
    }
}

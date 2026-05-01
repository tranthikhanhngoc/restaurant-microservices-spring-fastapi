package com.example.payment_service.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Embedded object chứa thông tin liên kết giữa một Payment (nạp tiền hoặc thanh toán bằng ví)
 * và Wallet / WalletTransaction tương ứng.
 *
 * Được nhúng trực tiếp vào Payment entity để UI có thể
 * truy vết chính xác giao dịch ví mà không cần query phụ.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WalletInfo {

    /** ID của document Wallet (collection wallets) */
    private String walletId;

    /**
     * ID của WalletTransaction được tạo ra khi nạp/trừ tiền ví.
     * Đây là liên kết cứng (foreign-key logic) tới collection wallet_transactions.
     */
    private String walletTransactionId;

    /** Số dư ví trước khi giao dịch này xảy ra */
    private Double previousBalance;

    /** Số dư ví sau khi giao dịch này xảy ra */
    private Double newBalance;
}

package com.example.payment_service.strategy;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;

// Interface chiến lược cho các phương thức thanh toán khác nhau.
// Mỗi phương thức thanh toán (COD, VNPay, Sepay) triển khai interface này.
public interface PaymentStrategy {
    
    /**
     * Xử lý thanh toán theo logic của phương thức thanh toán cụ thể.
     * @param request Yêu cầu thanh toán chứa thông tin đơn hàng và thanh toán
     * @return PaymentResponse chứa trạng thái, thông báo và URL thanh toán (nếu có)
     */
    PaymentResponse processPayment(PaymentRequest request);
    
    /**
     * Trả về mã định danh phương thức thanh toán.
     * Được sử dụng để ánh xạ các chiến lược với các phương thức thanh toán.
     * @return Tên phương thức thanh toán (ví dụ: "COD", "VNPAY", "SEPAY")
     */
    String getPaymentMethod();
}

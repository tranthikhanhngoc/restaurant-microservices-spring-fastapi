package com.example.payment_service.strategy.impl;

import com.example.payment_service.dto.request.PaymentRequest;
import com.example.payment_service.dto.response.PaymentResponse;
import com.example.payment_service.strategy.PaymentStrategy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;

@Component
public class VnPayPaymentStrategy implements PaymentStrategy {

    @Value("${vnpay.vnp_TmnCode:DEMO}")
    private String vnp_TmnCode;

    @Value("${vnpay.vnp_HashSecret:DEMOSECRET}")
    private String vnp_HashSecret;

    @Value("${vnpay.vnp_Url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String vnp_Url;

    @Value("${vnpay.vnp_ReturnUrl:http://localhost:5173/payment-return}")
    private String vnp_ReturnUrl;
@Override
    public PaymentResponse processPayment(PaymentRequest request) {
        try {
            // Validation key giữ nguyên ...

            String vnp_Version = "2.1.0";
            String vnp_Command = "pay";
            String orderType = "250000";
            String vnp_IpAddr = "127.0.0.1";

            String vnp_OrderInfo = "Thanh toán đơn hàng " + request.getOrderId();

            Calendar cld = Calendar.getInstance(TimeZone.getTimeZone("Asia/Ho_Chi_Minh"));
            SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
            formatter.setTimeZone(TimeZone.getTimeZone("Asia/Ho_Chi_Minh"));
            String vnp_CreateDate = formatter.format(cld.getTime());

            cld.add(Calendar.MINUTE, 15);
            String vnp_ExpireDate = formatter.format(cld.getTime());

            // === FIX CHÍNH: Tạo vnp_TxnRef unique bằng UUID ===
            String vnp_TxnRef = request.getOrderId() + "_" + UUID.randomUUID();

            // === OPTIONAL: Kiểm tra idempotent (nếu bạn có repository) ===
            // Optional<PaymentEntity> existing = paymentRepository.findByOrderIdAndMethodAndStatus(
            //         request.getOrderId(), "VNPAY", "CREATED");
            // if (existing.isPresent() && existing.get().getPaymentUrl() != null) {
            //     // Trả về URL cũ nếu đã tồn tại
            //     return PaymentResponse.builder()
            //             .status("CREATED")
            //             .message("Đã tồn tại link thanh toán")
            //             .paymentUrl(existing.get().getPaymentUrl())
            //             .orderId(request.getOrderId())
            //             .transactionId(existing.get().getTransactionId())
            //             .build();
            // }

            Map<String, String> vnp_Params = new TreeMap<>();
            vnp_Params.put("vnp_Version", vnp_Version);
            vnp_Params.put("vnp_Command", vnp_Command);
            vnp_Params.put("vnp_TmnCode", vnp_TmnCode);
            vnp_Params.put("vnp_Amount", String.valueOf((long) (request.getAmount() * 100)));
            vnp_Params.put("vnp_CurrCode", "VND");
            vnp_Params.put("vnp_TxnRef", vnp_TxnRef);
            vnp_Params.put("vnp_OrderInfo", vnp_OrderInfo);
            vnp_Params.put("vnp_OrderType", orderType);
            vnp_Params.put("vnp_Locale", "vn");
            // Nếu là TOPUP, đổi return URL sang /profile thay vì /payment-return
            String actualReturnUrl = vnp_ReturnUrl;
            if (request.getOrderId() != null && request.getOrderId().startsWith("TOPUP_")) {
                // Lấy base URL từ config (vd: http://localhost:5173) rồi thêm /profile
                String baseUrl = vnp_ReturnUrl.substring(0, vnp_ReturnUrl.lastIndexOf('/'));
                actualReturnUrl = baseUrl + "/profile";
            }

            vnp_Params.put("vnp_ReturnUrl", actualReturnUrl);
            vnp_Params.put("vnp_IpAddr", vnp_IpAddr);
            vnp_Params.put("vnp_CreateDate", vnp_CreateDate);
            vnp_Params.put("vnp_ExpireDate", vnp_ExpireDate);

            // Build hash data và query (giữ nguyên như phiên bản trước)
            StringBuilder data = new StringBuilder();
            Iterator<Map.Entry<String, String>> itr = vnp_Params.entrySet().iterator();
            while (itr.hasNext()) {
                Map.Entry<String, String> entry = itr.next();
                String fieldName = entry.getKey();
                String fieldValue = entry.getValue();
                if (fieldValue != null && !fieldValue.isEmpty()) {
                    String encodedValue = URLEncoder.encode(fieldValue, StandardCharsets.UTF_8);
                    data.append(fieldName).append('=').append(encodedValue);
                    if (itr.hasNext()) {
                        data.append('&');
                    }
                }
            }

            String signData = data.toString();
            String vnp_SecureHash = hmacSHA512(vnp_HashSecret, signData);

            String paymentUrl = vnp_Url + "?" + signData + "&vnp_SecureHash=" + vnp_SecureHash;

            return PaymentResponse.builder()
                    .status("CREATED")
                    .message("Redirect đến VNPay để thanh toán")
                    .paymentUrl(paymentUrl)
                    .orderId(request.getOrderId())
                    .transactionId(vnp_TxnRef)
                    .build();

        } catch (Exception e) {
            return PaymentResponse.builder()
                    .status("ERROR")
                    .message("Lỗi tạo link VNPay: " + e.getMessage())
                    .orderId(request.getOrderId())
                    .build();
        }
    }
    @Override
    public String getPaymentMethod() {
        return "VNPAY";
    }

    private String hmacSHA512(String key, String data) {
        try {
            Mac hmac512 = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKey = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
            hmac512.init(secretKey);
            byte[] hash = hmac512.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder result = new StringBuilder();
            for (byte b : hash) {
                result.append(String.format("%02x", b));
            }
            return result.toString();
        } catch (Exception e) {
            throw new RuntimeException("Error generating HMAC SHA512", e);
        }
    }
}
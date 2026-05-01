import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PaymentTestPage from '../pages/PaymentTestPage';
import PaymentSelectPage from '../pages/PaymentSelectPage';
import PaymentSepayPage from '../pages/PaymentSepayPage';
import PaymentVnpayPage from '../pages/PaymentVnpayPage';
import PaymentCodPage from '../pages/PaymentCodPage';
import PaymentCompletePage from '../pages/PaymentCompletePage';

const PaymentRouter = () => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
            <Routes>
                {/* Trang test thanh toán - không cần order service */}
                <Route index element={<PaymentTestPage />} />

                {/* Trang chọn phương thức thanh toán */}
                <Route path=":orderId" element={<PaymentSelectPage />} />

                {/* Trang thanh toán SePay (QR) */}
                <Route path=":orderId/sepay" element={<PaymentSepayPage />} />

                {/* Trang thanh toán VNPay */}
                <Route path=":orderId/vnpay" element={<PaymentVnpayPage />} />

                {/* Trang thanh toán COD */}
                <Route path=":orderId/cod" element={<PaymentCodPage />} />

                {/* Trang hoàn tất thanh toán */}
                <Route path=":orderId/complete" element={<PaymentCompletePage />} />

                {/* Mặc định chuyển về trang test */}
                <Route path="*" element={<Navigate to="/payment" replace />} />
            </Routes>
        </div>
    );
};

export default PaymentRouter;

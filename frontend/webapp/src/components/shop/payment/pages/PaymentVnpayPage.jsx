import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { CreditCard, ExternalLink } from 'lucide-react';
import paymentAPI from '../../../../services/paymentAPI';

// DEMO MODE - không cần backend
const DEMO_MODE = false;

const PaymentVnpayPage = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    // Lưu returnUrl vào sessionStorage nếu có (phục vụ cho redirect sau khi callback)
    useEffect(() => {
        const returnUrl = new URLSearchParams(location.search).get('returnUrl');
        if (returnUrl) {
            sessionStorage.setItem('payment_return_url', returnUrl);
        }
    }, [location.search]);

    const amount = location.state?.amount || new URLSearchParams(location.search).get('amount') || 550000;

    const [paymentData, setPaymentData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [status, setStatus] = useState('PENDING');

    // Tạo thanh toán khi mount
    useEffect(() => {
        const createPayment = async () => {
            try {
                if (DEMO_MODE) {
                    // Demo mode - generate mock VNPay URL
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    setPaymentData({
                        paymentUrl: `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=${amount * 100}&vnp_TxnRef=${orderId}&vnp_OrderInfo=Thanh+toan+${orderId}`,
                        transactionId: 'VNPAY_DEMO_' + Date.now()
                    });
                } else {
                    // Real API call
                    const response = await paymentAPI.createPayment({
                        orderId,
                        amount: parseFloat(amount),
                        method: 'VNPAY',
                    });
                    setPaymentData(response);

                    // Auto redirect to VNPay
                    if (response && response.paymentUrl) {
                        window.location.href = response.paymentUrl;
                    }
                }
            } catch (err) {
                console.error('Lỗi tạo thanh toán VNPay:', err);
                setError('Không thể tạo giao dịch VNPay. Vui lòng thử lại.');
            } finally {
                setLoading(false);
            }
        };

        createPayment();
    }, [orderId, amount]);

    // Demo: Nút giả lập thanh toán thành công
    const handleSimulateSuccess = () => {
        setStatus('SUCCESS');
        setTimeout(() => {
            navigate(`/payment/${orderId}/complete`, {
                state: { amount, method: 'VNPAY' }
            });
        }, 1500);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-600 dark:text-gray-300">Đang chuyển hướng đến VNPay...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-6 text-center max-w-md">
                    <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
                    <button
                        onClick={() => navigate(`/payment/${orderId}`)}
                        className="text-red-600 hover:underline"
                    >
                        Thử phương thức khác
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden p-8">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-2xl mb-4">
                        <CreditCard className="w-8 h-8 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Thanh toán VNPay</h2>
                    <p className="text-gray-500 dark:text-gray-400">
                        Đơn hàng <span className="font-semibold text-fuchsia-600">#{orderId}</span>
                    </p>
                </div>

                {/* Amount */}
                <div className="text-center mb-8 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Số tiền thanh toán</p>
                    <p className="text-3xl font-bold text-purple-600">{Number(amount).toLocaleString('vi-VN')} VND</p>
                </div>

                {/* VNPay Button */}
                {DEMO_MODE ? (
                    <button
                        onClick={handleSimulateSuccess}
                        className="block w-full py-4 px-6 bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white text-center font-bold rounded-xl hover:from-purple-600 hover:to-fuchsia-700 transition-all shadow-lg hover:shadow-xl mb-4"
                    >
                        <span className="flex items-center justify-center gap-2">
                            Thanh toán qua VNPay (Demo)
                                                        <ExternalLink className="w-5 h-5" />
                        </span>
                    </button>
                ) : (
                    <a
                        href={paymentData?.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full py-4 px-6 bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white text-center font-bold rounded-xl hover:from-purple-600 hover:to-fuchsia-700 transition-all shadow-lg hover:shadow-xl mb-4"
                    >
                        <span className="flex items-center justify-center gap-2">
                            Tiếp tục thanh toán
                                                        <ExternalLink className="w-5 h-5" />
                        </span>
                    </a>
                )}

                {/* Info */}
                <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-6">
                    Đang chuyển hướng đến cổng thanh toán VNPay...
                </p>

                {/* Status */}
                <div className="flex items-center justify-center gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                    <span className="text-sm text-yellow-600 dark:text-yellow-400">Đang khởi tạo giao dịch...</span>
                </div>

                {/* Back Button */}
                <div className="text-center mt-6">
                    <button
                        onClick={() => navigate(`/payment/${orderId}`)}
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                    >
                        ← Chọn phương thức khác
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PaymentVnpayPage;

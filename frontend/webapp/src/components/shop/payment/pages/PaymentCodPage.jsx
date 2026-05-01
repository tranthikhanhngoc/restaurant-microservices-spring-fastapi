import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Check, AlertTriangle } from 'lucide-react';
// import paymentAPI from '../../../../services/paymentAPI';

// DEMO MODE - không cần backend
const DEMO_MODE = true;

const PaymentCodPage = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const amount = location.state?.amount || new URLSearchParams(location.search).get('amount') || 0;

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    // Tạo thanh toán COD khi mount
    useEffect(() => {
        const createPayment = async () => {
            try {
                if (DEMO_MODE) {
                    // Demo mode - simulate success
                    await new Promise(resolve => setTimeout(resolve, 1500));
                    setSuccess(true);
                    setTimeout(() => {
                        navigate(`/payment/${orderId}/complete`, {
                            state: { amount, method: 'COD' }
                        });
                    }, 2000);
                } else {
                    // Real API call
                    // await paymentAPI.createPayment({
                    //     orderId,
                    //     amount: parseFloat(amount),
                    //     method: 'COD',
                    // });
                    setSuccess(true);
                    setTimeout(() => {
                        navigate(`/payment/${orderId}/complete`, {
                            state: { amount, method: 'COD' }
                        });
                    }, 2000);
                }
            } catch (err) {
                console.error('Lỗi tạo thanh toán COD:', err);
                setError('Không thể tạo đơn hàng COD. Vui lòng thử lại.');
            } finally {
                setLoading(false);
            }
        };

        createPayment();
    }, [orderId, amount, navigate]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-600 dark:text-gray-300">Đang xử lý đơn hàng...</p>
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
                        Thử lại
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden p-8 text-center">
                {/* Success Icon */}
                <div className="mb-6">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full">
                        <Check className="w-10 h-10 text-green-500" />
                    </div>
                </div>

                {/* Title */}
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Đặt hàng thành công!</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                    Đơn hàng <span className="font-semibold text-fuchsia-600">#{orderId}</span> đã được ghi nhận.
                </p>

                {/* Amount */}
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl mb-6">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Số tiền cần thanh toán khi nhận hàng</p>
                    <p className="text-3xl font-bold text-green-600">{Number(amount).toLocaleString('vi-VN')} VND</p>
                </div>

                {/* Info */}
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-amber-700 dark:text-amber-400 text-left">
                            Vui lòng chuẩn bị đúng số tiền khi nhận hàng để quá trình giao hàng được thuận lợi.
                        </p>
                    </div>
                </div>

                {/* Redirect message */}
                <p className="text-sm text-gray-400 mt-6">Đang chuyển hướng...</p>
            </div>
        </div>
    );
};

export default PaymentCodPage;

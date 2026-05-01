import React, { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { XCircle, ChevronLeft, Check } from 'lucide-react';
import PaymentMethodSelector from './PaymentMethodSelector';
import PaymentStatus from '../PaymentStatus';
import paymentAPI from '../../../../services/paymentAPI';

const PaymentProcess = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    // Lấy amount từ state hoặc query params
    const amount = location.state?.amount || new URLSearchParams(location.search).get('amount') || 0;

    const [step, setStep] = useState('SELECT'); // SELECT, PROCESSING, SUCCESS
    const [paymentMethod, setPaymentMethod] = useState(null);
    const [paymentData, setPaymentData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Xử lý khi chọn phương thức thanh toán
    const handleSelectMethod = async (method) => {
        setLoading(true);
        setError(null);
        setPaymentMethod(method);

        try {
            // Gọi API tạo thanh toán
            const response = await paymentAPI.createPayment({
                orderId,
                amount: parseFloat(amount),
                method,
            });

            setPaymentData(response);
            setStep('PROCESSING');
        } catch (err) {
            console.error('Lỗi tạo thanh toán:', err);
            setError(err.response?.data?.message || 'Không thể tạo giao dịch thanh toán. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    // Xử lý khi thanh toán thành công
    const handlePaymentSuccess = (data) => {
        setStep('SUCCESS');
        // Chuyển đến trang hoàn tất sau 2 giây
        setTimeout(() => {
            navigate(`/payment-complete/${orderId}`, {
                state: {
                    paymentData: data,
                    amount,
                    method: paymentMethod
                }
            });
        }, 2000);
    };

    // Quay lại chọn phương thức
    const handleBack = () => {
        setStep('SELECT');
        setPaymentMethod(null);
        setPaymentData(null);
        setError(null);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Progress Steps */}
                <div className="flex items-center justify-center gap-4 mb-8">
                    {['Chọn phương thức', 'Thanh toán', 'Hoàn tất'].map((label, idx) => {
                        const isActive = (step === 'SELECT' && idx === 0) ||
                            (step === 'PROCESSING' && idx === 1) ||
                            (step === 'SUCCESS' && idx === 2);
                        const isCompleted = (step === 'PROCESSING' && idx === 0) ||
                            (step === 'SUCCESS' && idx <= 1);

                        return (
                            <div key={idx} className="flex items-center gap-2">
                                <div className={`
                                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                                    transition-all duration-300
                                    ${isCompleted ? 'bg-green-500 text-white' :
                                        isActive ? 'bg-fuchsia-500 text-white' :
                                            'bg-gray-200 dark:bg-gray-700 text-gray-500'}
                                `}>
                                    {isCompleted ? '✓' : idx + 1}
                                </div>
                                <span className={`
                                    text-sm font-medium hidden sm:block
                                    ${isActive ? 'text-fuchsia-600 dark:text-fuchsia-400' : 'text-gray-500'}
                                `}>
                                    {label}
                                </span>
                                {idx < 2 && (
                                    <div className={`w-8 h-0.5 ${isCompleted ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Main Content Card */}
                <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden">
                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 p-4 m-4 rounded">
                            <div className="flex items-center gap-2">
                                <XCircle className="w-5 h-5 text-red-500" />
                                <p className="text-red-700 dark:text-red-300">{error}</p>
                            </div>
                        </div>
                    )}

                    {/* Loading Overlay */}
                    {loading && (
                        <div className="absolute inset-0 bg-white/80 dark:bg-gray-800/80 flex items-center justify-center z-10">
                            <div className="flex flex-col items-center gap-4">
                                <div className="w-12 h-12 border-4 border-fuchsia-500 border-t-transparent rounded-full animate-spin" />
                                <p className="text-gray-600 dark:text-gray-300 font-medium">Đang xử lý...</p>
                            </div>
                        </div>
                    )}

                    {/* Step Content */}
                    {step === 'SELECT' && (
                        <PaymentMethodSelector
                            orderId={orderId}
                            amount={amount}
                            onSelect={handleSelectMethod}
                            disabled={loading}
                        />
                    )}

                    {step === 'PROCESSING' && paymentData && (
                        <div className="p-6">
                            {/* Back Button */}
                            <button
                                onClick={handleBack}
                                className="flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4 transition-colors"
                            >
                                <ChevronLeft className="w-5 h-5" />
                                Chọn phương thức khác
                            </button>

                            <PaymentStatus
                                orderId={orderId}
                                amount={amount}
                                paymentMethod={paymentMethod}
                                paymentUrl={paymentData.paymentUrl}
                                onSuccess={handlePaymentSuccess}
                            />
                        </div>
                    )}

                    {step === 'SUCCESS' && (
                        <div className="p-12 text-center">
                            <div className="w-20 h-20 mx-auto mb-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                                <Check className="w-10 h-10 text-green-500" />
                            </div>
                            <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                                Thanh toán thành công!
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400">
                                Đang chuyển hướng đến trang xác nhận...
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentProcess;

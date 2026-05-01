import React from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Banknote, QrCode, CreditCard, ChevronRight } from 'lucide-react';

const PaymentSelectPage = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const amount = location.state?.amount || new URLSearchParams(location.search).get('amount') || 0;

    const paymentMethods = [
        {
            id: 'cod',
            name: 'Thanh toán khi nhận hàng',
            description: 'Thanh toán bằng tiền mặt khi nhận hàng',
            icon: <Banknote className="w-10 h-10" strokeWidth={1.5} />,
            color: 'from-green-500 to-emerald-600',
        },
        {
            id: 'sepay',
            name: 'Chuyển khoản QR',
            description: 'Quét mã QR để thanh toán qua ngân hàng',
            icon: <QrCode className="w-10 h-10" strokeWidth={1.5} />,
            color: 'from-blue-500 to-cyan-600',
        },
        {
            id: 'vnpay',
            name: 'VNPay',
            description: 'Thanh toán qua cổng VNPay',
            icon: <CreditCard className="w-10 h-10" strokeWidth={1.5} />,
            color: 'from-purple-500 to-fuchsia-600',
        },
    ];

    const handleSelectMethod = (methodId) => {
        navigate(`/payment/${orderId}/${methodId}`, {
            state: { amount }
        });
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-lg">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
                        Chọn phương thức thanh toán
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400">
                        Đơn hàng <span className="font-semibold text-fuchsia-600">#{orderId}</span>
                    </p>
                    <p className="text-3xl font-bold text-orange-500 mt-4">
                        {Number(amount || 0).toLocaleString('vi-VN')} VND
                    </p>
                </div>

                {/* Payment Methods */}
                <div className="space-y-4">
                    {paymentMethods.map((method) => (
                        <button
                            key={method.id}
                            onClick={() => handleSelectMethod(method.id)}
                            className="w-full flex items-center gap-4 p-5 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group"
                        >
                            {/* Icon */}
                            <div className={`flex-shrink-0 p-3 rounded-xl bg-gradient-to-br ${method.color} text-white shadow-md`}>
                                {method.icon}
                            </div>

                            {/* Text */}
                            <div className="flex-grow text-left">
                                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                                    {method.name}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {method.description}
                                </p>
                            </div>

                            {/* Arrow */}
                            <ChevronRight className="w-6 h-6 text-gray-400 group-hover:text-gray-600" />
                        </button>
                    ))}
                </div>

                {/* Back Link */}
                <div className="text-center mt-8">
                    <button
                        onClick={() => navigate(-1)}
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                    >
                        ← Quay lại
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PaymentSelectPage;

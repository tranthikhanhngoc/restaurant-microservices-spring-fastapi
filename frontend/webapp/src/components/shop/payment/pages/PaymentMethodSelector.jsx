import React from 'react';
import { Banknote, QrCode, CreditCard, ChevronRight } from 'lucide-react';

const PaymentMethodSelector = ({ orderId, amount, onSelect, disabled = false }) => {
    const paymentMethods = [
        {
            id: 'VNPAY',
            name: 'VNPay',
            description: 'Thanh toán qua cổng VNPAY-QR',
            icon: <QrCode className="w-12 h-12" strokeWidth={1.5} />,
            color: 'from-blue-500 to-cyan-600',
            bgHover: 'hover:border-blue-400',
        },
        {
            id: 'SEPAY',
            name: 'SePay',
            description: 'Chuyển khoản / Quét mã',
            icon: <CreditCard className="w-12 h-12" strokeWidth={1.5} />,
            color: 'from-green-500 to-emerald-600',
            bgHover: 'hover:border-green-400',
        },

        {
            id: 'COD',
            name: 'Thanh toán khi nhận hàng',
            description: 'Thanh toán bằng tiền mặt khi nhận hàng',
            icon: <Banknote className="w-12 h-12" strokeWidth={1.5} />,
            color: 'from-amber-500 to-yellow-600',
            bgHover: 'hover:border-amber-400',
        },
    ];

    return (
        <div className="w-full max-w-2xl mx-auto p-6">
            {/* Header */}
            <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                    Chọn phương thức thanh toán
                </h2>
                <p className="text-gray-500 dark:text-gray-400">
                    Đơn hàng <span className="font-semibold text-fuchsia-600">#{orderId}</span>
                </p>
                <p className="text-3xl font-bold text-orange-500 mt-4">
                    {Number(amount || 0).toLocaleString('vi-VN')} VND
                </p>
            </div>

            {/* Payment Methods Grid */}
            <div className="grid gap-4">
                {paymentMethods.map((method) => (
                    <button
                        key={method.id}
                        onClick={() => onSelect(method.id)}
                        disabled={disabled}
                        className={`
                            relative overflow-hidden
                            flex items-center gap-4 p-5
                            bg-white dark:bg-gray-800
                            border-2 border-gray-200 dark:border-gray-700
                            rounded-2xl shadow-sm
                            transition-all duration-300
                            ${method.bgHover}
                            hover:shadow-lg hover:scale-[1.02]
                            disabled:opacity-50 disabled:cursor-not-allowed
                            group
                        `}
                    >
                        {/* Gradient Background on Hover */}
                        <div className={`
                            absolute inset-0 opacity-0 group-hover:opacity-10
                            bg-gradient-to-r ${method.color}
                            transition-opacity duration-300
                        `} />

                        {/* Icon */}
                        <div className={`
                            flex-shrink-0 p-3 rounded-xl
                            bg-gradient-to-br ${method.color}
                            text-white shadow-md
                        `}>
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
                        <ChevronRight
                            className="w-6 h-6 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors"
                        />
                    </button>
                ))}
            </div>
        </div>
    );
};

export default PaymentMethodSelector;

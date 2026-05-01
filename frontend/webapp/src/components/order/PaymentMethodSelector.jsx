import React from 'react';
import { QrCode, Wallet, Landmark, Banknote, Coins } from 'lucide-react';

const paymentMethods = [
    {
        id: 'VNPAY',
        label: 'VNPay',
        description: 'Thanh toán qua VNPAY-QR',
        icon: <QrCode className="w-8 h-8 text-blue-700" />,
        color: 'blue',
    },
    {
        id: 'SEPAY',
        label: 'SePay',
        description: 'Chuyển khoản / Quét mã',
        icon: <Landmark className="w-8 h-8 text-green-600" />,
        color: 'green',
    },

    {
        id: 'COD',
        label: 'COD',
        description: 'Thanh toán khi nhận hàng',
        icon: <Banknote className="w-8 h-8 text-amber-600" />,
        color: 'amber',
    },
];

const PaymentMethodSelector = ({ selected, onSelect }) => {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
                <span className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-black">
                    4
                </span>
                Phương thức thanh toán
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {paymentMethods.map((method) => {
                    const isActive = selected === method.id;
                    return (
                        <button
                            key={method.id}
                            onClick={() => onSelect(method.id)}
                            className={`p-4 rounded-xl border-2 text-center transition-all duration-200 hover:shadow-md ${isActive
                                ? 'border-red-500 bg-red-50 shadow-md'
                                : 'border-gray-200 hover:border-red-200 bg-white'
                                }`}
                        >
                            <div className="flex justify-center mb-2">{method.icon}</div>
                            <h3 className={`font-bold text-xs ${isActive ? 'text-red-700' : 'text-gray-700'}`}>
                                {method.label}
                            </h3>
                            <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">{method.description}</p>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default PaymentMethodSelector;

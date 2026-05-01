import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

const PaymentTestPage = () => {
    const navigate = useNavigate();
    const [orderId, setOrderId] = useState(Date.now().toString().slice(-6));
    const [amount, setAmount] = useState('550000');

    const handleStartPayment = () => {
        navigate(`/payment/${orderId}?amount=${amount}`);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden p-8">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-fuchsia-500 to-purple-600 rounded-2xl mb-4">
                        <CheckCircle className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                        Test Thanh Toán
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400">
                        Nhập thông tin để test luồng thanh toán
                    </p>
                </div>

                {/* Form */}
                <div className="space-y-6">
                    {/* Order ID */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Mã đơn hàng (Order ID)
                        </label>
                        <input
                            type="text"
                            value={orderId}
                            onChange={(e) => setOrderId(e.target.value)}
                            placeholder="Nhập mã đơn hàng..."
                            className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-white focus:border-fuchsia-500 focus:outline-none transition-colors"
                        />
                    </div>

                    {/* Amount */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Số tiền (VND)
                        </label>
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Nhập số tiền..."
                            className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-white focus:border-fuchsia-500 focus:outline-none transition-colors"
                        />
                        <p className="mt-2 text-sm text-gray-500">
                            = {Number(amount || 0).toLocaleString('vi-VN')} VND
                        </p>
                    </div>

                    {/* Submit Button */}
                    <button
                        onClick={handleStartPayment}
                        disabled={!orderId || !amount}
                        className="w-full py-4 px-6 bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white font-bold rounded-xl hover:from-fuchsia-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Bắt đầu thanh toán
                    </button>
                </div>

                {/* Quick Links */}
                <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 text-center">
                        Hoặc truy cập trực tiếp:
                    </p>
                    <div className="space-y-2 text-sm">
                        <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                            <code className="text-fuchsia-600 dark:text-fuchsia-400 break-all">
                                /payment/{orderId}?amount={amount}
                            </code>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentTestPage;

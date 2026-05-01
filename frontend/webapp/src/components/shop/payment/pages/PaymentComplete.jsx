import React from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { Check, CheckCircle, AlertTriangle } from 'lucide-react';

const PaymentComplete = () => {
    const { orderId } = useParams();
    const location = useLocation();
    const { amount, method, paymentData } = location.state || {};

    const getMethodLabel = (m) => {
        switch (m) {
            case 'COD': return 'Thanh toán khi nhận hàng';
            case 'SEPAY': return 'Chuyển khoản QR';
            case 'VNPAY': return 'VNPay';
            default: return m;
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4">
            <div className="max-w-lg mx-auto">
                {/* Success Card */}
                <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center">
                        <div className="w-20 h-20 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center">
                            <Check className="w-12 h-12 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-white mb-2">
                            Thanh toán thành công!
                        </h1>
                        <p className="text-green-100">
                            Cảm ơn bạn đã mua hàng
                        </p>
                    </div>

                    {/* Order Details */}
                    <div className="p-8">
                        <div className="space-y-4">
                            {/* Order ID */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Mã đơn hàng</span>
                                <span className="font-bold text-gray-800 dark:text-white">#{orderId}</span>
                            </div>

                            {/* Amount */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Số tiền</span>
                                <span className="font-bold text-2xl text-green-600">
                                    {Number(amount || 0).toLocaleString('vi-VN')} VND
                                </span>
                            </div>

                            {/* Payment Method */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Phương thức</span>
                                <span className="font-medium text-gray-800 dark:text-white">
                                    {getMethodLabel(method)}
                                </span>
                            </div>

                            {/* Status */}
                            <div className="flex justify-between items-center py-3">
                                <span className="text-gray-500 dark:text-gray-400">Trạng thái</span>
                                <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium">
                                    <CheckCircle className="w-4 h-4" />
                                    Đã thanh toán
                                </span>
                            </div>
                        </div>

                        {/* Message for COD */}
                        {method === 'COD' && (
                            <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-medium text-amber-800 dark:text-amber-300">Lưu ý</p>
                                        <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                                            Vui lòng chuẩn bị đúng số tiền khi nhận hàng để quá trình giao hàng thuận lợi hơn.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="mt-8 space-y-3">
                            <Link
                                to="/invoice"
                                className="block w-full py-3 px-4 bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white text-center font-semibold rounded-xl hover:from-fuchsia-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
                            >
                                Xem đơn hàng của tôi
                            </Link>
                            <Link
                                to="/menus"
                                className="block w-full py-3 px-4 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-center font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                                Tiếp tục mua sắm
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Support Info */}
                <p className="text-center text-gray-500 dark:text-gray-400 text-sm mt-6">
                    Nếu có thắc mắc, vui lòng liên hệ hotline: <span className="font-medium">1900 xxxx</span>
                </p>
            </div>
        </div>
    );
};

export default PaymentComplete;

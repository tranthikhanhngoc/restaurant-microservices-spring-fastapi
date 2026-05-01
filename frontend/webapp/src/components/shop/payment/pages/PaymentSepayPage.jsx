import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Copy, Landmark, Download, ChevronLeft } from 'lucide-react';
import paymentAPI from '../../../../services/paymentAPI';

// DEMO MODE - không cần backend
const DEMO_MODE = false;

const PaymentSepayPage = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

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
    const [copied, setCopied] = useState({});

    // Thông tin ngân hàng
    const bankInfo = {
        bankName: 'TPBank',
        bankFullName: 'Ngân hàng TMCP Tiên Phong',
        accountName: 'TRAN THI KHANH NGOC',
        accountNumber: '80120047679',
    };

    // Tạo thanh toán khi mount - skip nếu đã có QR URL từ checkout
    useEffect(() => {
        const createPayment = async () => {
            try {
                // Nếu đã có QR URL từ checkout flow (qua location.state)
                if (location.state?.qrUrl) {
                    setPaymentData({
                        paymentUrl: location.state.qrUrl,
                        transactionId: location.state.transactionId || 'TXN_' + Date.now(),
                    });
                    setLoading(false);
                    return;
                }

                if (DEMO_MODE) {
                    // Demo mode - generate QR URL
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    const demoQrUrl = `https://qr.sepay.vn/img?acc=${bankInfo.accountNumber}&bank=TPBank&amount=${amount}&des=Thanh%20toan%20DH${orderId}`;
                    setPaymentData({
                        paymentUrl: demoQrUrl,
                        transactionId: 'DEMO_' + Date.now()
                    });
                } else {
                    // Real API call
                    const response = await paymentAPI.createPayment({
                        orderId,
                        amount: parseFloat(amount),
                        orderAmount: parseFloat(amount),
                        shippingFee: 0,
                        method: 'SEPAY',
                    });
                    setPaymentData(response);
                }
            } catch (err) {
                console.error('Lỗi tạo thanh toán:', err);
                setError('Không thể tạo giao dịch. Vui lòng thử lại.');
            } finally {
                setLoading(false);
            }
        };

        createPayment();
    }, [orderId, amount]);

    // Polling kiểm tra trạng thái thanh toán
    useEffect(() => {
        if (DEMO_MODE || !orderId || status === 'SUCCESS') return;

        console.log("Starting polling for OrderID:", orderId);

        const checkStatus = async () => {
            try {
                const data = await paymentAPI.getPaymentByOrderId(orderId);
                console.log("Polling result:", data);
                if (data && data.status === 'SUCCESS') {
                    setStatus('SUCCESS');
                    setTimeout(() => {
                        const savedReturn = sessionStorage.getItem('payment_return_url');
                        if (savedReturn) {
                            sessionStorage.removeItem('payment_return_url');
                            navigate(savedReturn);
                        } else {
                            navigate(`/order/success/${orderId}`);
                        }
                    }, 1500);
                }
            } catch (error) {
                console.error("Polling error:", error);
            }
        };

        const interval = setInterval(checkStatus, 3000);
        return () => clearInterval(interval);
    }, [orderId, status, navigate, amount]);

    // Demo: Nút giả lập thanh toán thành công
    const handleSimulateSuccess = () => {
        setStatus('SUCCESS');
        setTimeout(() => {
            const savedReturn = sessionStorage.getItem('payment_return_url');
            if (savedReturn) {
                sessionStorage.removeItem('payment_return_url');
                navigate(savedReturn);
            } else {
                navigate(`/order/success/${orderId}`);
            }
        }, 1500);
    };

    // Copy to clipboard
    const copyToClipboard = (text, field) => {
        navigator.clipboard.writeText(text);
        setCopied({ ...copied, [field]: true });
        setTimeout(() => setCopied({ ...copied, [field]: false }), 2000);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-600 dark:text-gray-300">Đang tạo giao dịch...</p>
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

    const transactionContent = `DH${orderId}`;

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-4xl bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden">
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-gray-700">

                    {/* Left Side - QR Code */}
                    <div className="p-8 flex flex-col items-center">
                        {/* Corner decorations */}
                        <div className="relative w-full max-w-xs">
                            {/* Top-left corner */}
                            <div className="absolute -top-2 -left-2 w-8 h-8 border-l-4 border-t-4 border-green-500 rounded-tl-lg" />
                            {/* Top-right corner */}
                            <div className="absolute -top-2 -right-2 w-8 h-8 border-r-4 border-t-4 border-green-500 rounded-tr-lg" />
                            {/* Bottom-left corner */}
                            <div className="absolute -bottom-2 -left-2 w-8 h-8 border-l-4 border-b-4 border-green-500 rounded-bl-lg" />
                            {/* Bottom-right corner */}
                            <div className="absolute -bottom-2 -right-2 w-8 h-8 border-r-4 border-b-4 border-green-500 rounded-br-lg" />

                            <div className="p-4">
                                {/* Logo/Title */}
                                <div className="text-center mb-4">
                                    <span className="text-2xl font-bold">
                                        <span className="text-green-600">✕</span>
                                        <span className="text-green-600 ml-1">Certified Flavor</span>
                                    </span>
                                </div>

                                {/* QR Code Image */}
                                {paymentData?.paymentUrl && (
                                    <div className="flex justify-center mb-4">
                                        <img
                                            src={paymentData.paymentUrl}
                                            alt="QR Code thanh toán"
                                            className="w-56 h-56 object-contain rounded-lg border border-gray-200"
                                        />
                                    </div>
                                )}

                                {/* Download QR Button */}
                                <div className="text-center">
                                    <a
                                        href={paymentData?.paymentUrl}
                                        download={`QR_${orderId}.png`}
                                        className="inline-flex items-center gap-2 px-4 py-2 border-2 border-green-500 text-green-600 rounded-full hover:bg-green-50 transition-colors font-medium"
                                    >
                                        <Download className="w-5 h-5" />
                                        Tải ảnh QR
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Side - Bank Info */} 
                    <div className="p-8">
                        {/* Bank Header */}
                        <div className="text-center mb-6">
                            <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 dark:bg-green-900/30 rounded-xl mb-3">
                                <Landmark className="w-8 h-8 text-green-600" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-800 dark:text-white">{bankInfo.bankName}</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{bankInfo.bankFullName}</p>
                        </div>

                        {/* Bank Details */}
                        <div className="space-y-4">
                            {/* Thụ hưởng */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Thụ hưởng</span>
                                <span className="font-bold text-gray-800 dark:text-white">{bankInfo.accountName}</span>
                            </div>

                            {/* Số tài khoản */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Số tài khoản</span>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-gray-800 dark:text-white">{bankInfo.accountNumber}</span>
                                    <button
                                        onClick={() => copyToClipboard(bankInfo.accountNumber, 'account')}
                                        className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                                        title="Sao chép"
                                    >
                                        {copied.account ? <span className="text-green-500 text-xs">✓</span> : <Copy className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* Số tiền */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Số tiền</span>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-2xl text-green-600">{Number(amount).toLocaleString('vi-VN')}đ</span>
                                    <button
                                        onClick={() => copyToClipboard(amount.toString(), 'amount')}
                                        className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                                        title="Sao chép"
                                    >
                                        {copied.amount ? <span className="text-green-500 text-xs">✓</span> : <Copy className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* Nội dung */}
                            <div className="flex justify-between items-center py-3 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-gray-500 dark:text-gray-400">Nội dung</span>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-orange-500">{transactionContent}</span>
                                    <button
                                        onClick={() => copyToClipboard(transactionContent, 'content')}
                                        className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                                        title="Sao chép"
                                    >
                                        {copied.content ? <span className="text-green-500 text-xs">✓</span> : <Copy className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Note */}
                        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl text-center">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Vui lòng nhập <strong>đúng nội dung chuyển khoản</strong> để đơn hàng được xác nhận tự động.
                            </p>
                        </div>

                        {/* Actions */}
                        <div className="mt-6 flex items-center justify-between">
                            <button
                                onClick={() => navigate(`/payment/${orderId}`)}
                                className="flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                            >
                                <ChevronLeft className="w-5 h-5" />
                                Quay lại
                            </button>

                            {status === 'PENDING' ? (
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                                    <span className="text-sm text-yellow-600 dark:text-yellow-400">Đang chờ thanh toán...</span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 bg-green-500 rounded-full" />
                                    <span className="text-sm text-green-600 dark:text-green-400">Thanh toán thành công!</span>
                                </div>
                            )}
                        </div>

                        {/* Demo Button */}
                        {DEMO_MODE && status === 'PENDING' && (
                            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    onClick={handleSimulateSuccess}
                                    className="w-full py-3 px-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all"
                                >
                                    Demo: Giả lập thanh toán thành công
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentSepayPage;


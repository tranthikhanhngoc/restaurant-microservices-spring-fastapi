import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { toast } from '../../../../utils/toast';
import paymentAPI from '../../../../services/paymentAPI';

const PaymentStatus = ({ orderId, amount, paymentMethod, paymentUrl, onSuccess }) => {
    const [status, setStatus] = useState('PENDING'); // PENDING, SUCCESS, FAILED
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!orderId || paymentMethod === 'COD') return;

        // Polling kiểm tra trạng thái thanh toán mỗi 3 giây
        const interval = setInterval(async () => {
            try {
                const data = await paymentAPI.getPaymentByOrderId(orderId);
                if (data && data.status === 'SUCCESS') {
                    setStatus('SUCCESS');
                    clearInterval(interval);
                    if (onSuccess) onSuccess(data);
                }
            } catch (error) {
                console.error("Lỗi khi kiểm tra trạng thái thanh toán:", error);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [orderId, paymentMethod, onSuccess]);

    const handleManualCheck = async () => {
        setLoading(true);
        try {
            const data = await paymentAPI.getPaymentByOrderId(orderId);
            if (data && data.status === 'SUCCESS') {
                setStatus('SUCCESS');
                if (onSuccess) onSuccess(data);
            } else {
                toast.warning('Thanh toán chưa được ghi nhận. Vui lòng thử lại sau giây lát.');
            }
        } catch (error) {
            console.error("Lỗi kiểm tra:", error);
        } finally {
            setLoading(false);
        }
    };

    if (paymentMethod === 'COD') {
        return (
            <div className="text-center p-6 bg-green-50 rounded-lg border border-green-200">
                <div className="text-green-600 text-5xl mb-4">✓</div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Đặt hàng thành công!</h3>
                <p className="text-gray-600">
                    Đơn hàng <strong>#{orderId}</strong> của bạn đã được ghi nhận.
                    <br />
                    Vui lòng thanh toán <strong>{parseInt(amount).toLocaleString()} VND</strong> khi nhận hàng.
                </p>
            </div>
        );
    }

    if (status === 'SUCCESS') {
        return (
            <div className="text-center p-6 bg-green-50 rounded-lg border border-green-200 animate-fadeIn">
                <div className="text-green-600 text-5xl mb-4">✓</div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Thanh toán thành công!</h3>
                <p className="text-gray-600">
                    Cảm ơn bạn đã mua hàng. Đơn hàng <strong>#{orderId}</strong> đang được xử lý.
                </p>
            </div>
        );
    }

    return (
        <div className="text-center p-4">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Thanh toán đơn hàng #{orderId}</h3>

            <div className="mb-6">
                <p className="text-gray-600 mb-1">Số tiền cần thanh toán:</p>
                <p className="text-2xl font-bold text-orange-600">{Number(amount || 0).toLocaleString()} VND</p>
            </div>

            {paymentMethod === 'SEPAY' && paymentUrl && (
                <div className="flex flex-col items-center">
                    <p className="text-sm text-gray-500 mb-2">Quét mã QR bên dưới bằng ứng dụng ngân hàng</p>
                    <div className="bg-white p-2 rounded-lg shadow-md border border-gray-200 mb-4">
                        <img src={paymentUrl} alt="SePay QR" className="w-64 h-64 object-contain" />
                    </div>
                    <p className="text-xs text-gray-400 italic">Hệ thống sẽ tự động cập nhật khi nhận được tiền</p>
                </div>
            )}

            {paymentMethod === 'VNPAY' && (
                <div className="flex flex-col items-center">
                    <p className="text-gray-600 mb-4">Nhấn nút bên dưới để thanh toán qua VNPay</p>
                    <a
                        href={paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <span>Thanh toán VNPay</span>
                        <ExternalLink className="w-4 h-4" />
                    </a>
                    <p className="text-xs text-gray-500 mt-4 max-w-xs">
                        Sau khi thanh toán, quay lại trang này để kiểm tra trạng thái.
                    </p>
                </div>
            )}

            {/* Nút kiểm tra thủ công cho cả 2 phương thức */}
            <div className="mt-8 border-t pt-4">
                <p className="text-sm text-gray-500 mb-2">Đã thanh toán nhưng chưa thấy cập nhật?</p>
                <button
                    onClick={handleManualCheck}
                    disabled={loading}
                    className="text-orange-600 font-medium hover:underline text-sm disabled:opacity-50"
                >
                    {loading ? 'Đang kiểm tra...' : 'Kiểm tra ngay'}
                </button>
            </div>
        </div>
    );
};

export default PaymentStatus;

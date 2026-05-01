import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, XCircle, Loader2 } from 'lucide-react';
import paymentAPI from '../../services/paymentAPI';

const PaymentReturnPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState('LOADING'); // LOADING, SUCCESS, FAILED
    const [message, setMessage] = useState('');
    const [orderId, setOrderId] = useState('');

    useEffect(() => {
        const processReturn = async () => {
            const vnpResponseCode = searchParams.get('vnp_ResponseCode');
            const vnpTxnRef = searchParams.get('vnp_TxnRef');
            const vnpTransactionNo = searchParams.get('vnp_TransactionNo');

            // Extract orderId (format: ORDERID_UUID)
            let extractedOrderId = vnpTxnRef;
            if (vnpTxnRef && vnpTxnRef.includes('_')) {
                extractedOrderId = vnpTxnRef.substring(0, vnpTxnRef.lastIndexOf('_'));
            }
            setOrderId(extractedOrderId);

            // ===== GỌI BACKEND ĐỂ CẬP NHẬT TRẠNG THÁI TRONG DATABASE =====
            try {
                await paymentAPI.vnpayCallback({
                    vnpTxnRef,
                    vnpResponseCode,
                    vnpTransactionNo,
                });
                console.log('✅ Backend đã cập nhật trạng thái thanh toán');
            } catch (err) {
                console.error('⚠️ Lỗi gọi backend callback:', err);
                // Vẫn hiển thị kết quả cho user dù backend lỗi
            }

            if (vnpResponseCode === '00') {
                setStatus('SUCCESS');
                setMessage('Thanh toán thành công!');

                // Chuyển hướng sau 3 giây
                setTimeout(() => {
                    const savedReturn = sessionStorage.getItem('payment_return_url');
                    if (savedReturn) {
                        sessionStorage.removeItem('payment_return_url');
                        navigate(savedReturn);
                    } else {
                        navigate(`/order/success/${extractedOrderId}`);
                    }
                }, 3000);
            } else {
                setStatus('FAILED');
                setMessage(`Thanh toán thất bại (Mã lỗi: ${vnpResponseCode})`);
            }
        };

        processReturn();
    }, [searchParams, navigate]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-red-50/30 to-slate-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 text-center">

                {status === 'LOADING' && (
                    <>
                        <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                            <Loader2 className="w-10 h-10 text-gray-400 animate-spin" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Đang xử lý...</h2>
                        <p className="text-gray-500">Vui lòng chờ trong giây lát</p>
                    </>
                )}

                {status === 'SUCCESS' && (
                    <>
                        <div className="w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center animate-bounce">
                            <Check className="w-10 h-10 text-green-600" strokeWidth={3} />
                        </div>
                        <h2 className="text-2xl font-black text-gray-800 mb-2">{message}</h2>
                        <p className="text-gray-500 mb-1">
                            Đơn hàng: <span className="font-semibold text-red-600">#{orderId}</span>
                        </p>
                        <p className="text-sm text-gray-400 mb-6">
                            Bạn sẽ được chuyển hướng tự động...
                        </p>
                        <button
                            onClick={() => navigate(`/order/success/${orderId}`)}
                            className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg transition-all"
                        >
                            Xem đơn hàng
                        </button>
                    </>
                )}

                {status === 'FAILED' && (
                    <>
                        <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
                            <XCircle className="w-10 h-10 text-red-600" strokeWidth={2} />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Thanh toán thất bại</h2>
                        <p className="text-gray-500 mb-6">{message}</p>
                        <div className="flex flex-col gap-3">
                            <button
                                onClick={() => navigate(`/order/success/${orderId}`)}
                                className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg transition-all"
                            >
                                Xem đơn hàng
                            </button>
                            <button
                                onClick={() => navigate('/menu')}
                                className="px-6 py-3 text-gray-500 hover:text-gray-700 font-medium transition-colors"
                            >
                                Quay về trang menu
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default PaymentReturnPage;

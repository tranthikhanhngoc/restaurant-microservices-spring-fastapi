import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, ClipboardList, CreditCard } from 'lucide-react';
import { orderAPI } from '../../services/orderAPI';
import paymentAPI from '../../services/paymentAPI';
import { useCart } from '../../context/CartContext';
import { toast } from '../../utils/toast';

const PAYMENT_METHOD_LABELS = {
    VNPAY: 'VNPay',
    SEPAY: 'SePay',

    WALLET: 'Ví tài khoản',
    COD: 'Thanh toán khi nhận hàng',
};

const OrderConfirmationModal = ({
    isOpen,
    onClose,
    orderPayload,
    items = [],
    deliveryAddress,
    total,
    walletUsed = 0,
    finalTotal = 0,
    deliveryFee = null,
    distanceKm = null,
    formatPrice,
    paymentMethod = 'COD',
}) => {
    const navigate = useNavigate();
    const { loadCart } = useCart();
    const [confirming, setConfirming] = useState(false);
    const [showSuccessAnim, setShowSuccessAnim] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');

    if (!isOpen) return null;

    const handleConfirm = async () => {
        if (confirming) return;
        setConfirming(true);
        setStatusMessage('Đang tạo đơn hàng...');

        try {
            // 1. Commit order trước
            const apiResponse = await orderAPI.commitOrder(orderPayload);
            const orderData = apiResponse?.data || apiResponse;
            const orderId = orderData?.id || apiResponse?.id || orderData?.orderCode;

            console.log('[Modal] API response:', apiResponse);
            console.log('[Modal] orderId:', orderId, '| paymentMethod:', paymentMethod);

            await loadCart();

            if (!orderId) {
                navigate('/order/success/unknown');
                return;
            }

            // 2. Xử lý theo phương thức thanh toán
            if (paymentMethod === 'WALLET') {
                setStatusMessage('Đang xử lý thanh toán ví...');
                await paymentAPI.createPayment({
                    orderId: orderId,
                    userId: orderPayload.customerId,
                    amount: parseFloat(finalTotal),
                    orderAmount: total != null && deliveryFee != null ? parseFloat(total) - parseFloat(deliveryFee || 0) : parseFloat(total || finalTotal),
                    shippingFee: deliveryFee != null ? parseFloat(deliveryFee) : 0,
                    walletAmountUsed: walletUsed > 0 ? walletUsed : undefined,
                    method: 'WALLET',
                    customerName: orderPayload.customerName || 'Khách hàng',
                    description: `Thanh toán qua Ví Hệ Thống đơn hàng ${orderId}`,
                });
                setShowSuccessAnim(true);
                setTimeout(() => navigate(`/order/success/${orderId}`), 2000);
            } else if (paymentMethod === 'COD') {
                // COD: Tạo payment record PENDING trước, rồi mới navigate
                setStatusMessage('Đang xác nhận đơn hàng...');
                try {
                    await paymentAPI.createPayment({
                        orderId: orderId,
                        userId: orderPayload.customerId,
                        amount: parseFloat(finalTotal),
                        orderAmount: total != null && deliveryFee != null ? parseFloat(total) - parseFloat(deliveryFee || 0) : parseFloat(total || finalTotal),
                        shippingFee: deliveryFee != null ? parseFloat(deliveryFee) : 0,
                        walletAmountUsed: walletUsed > 0 ? walletUsed : undefined,
                        method: 'COD',
                        customerName: orderPayload.customerName || 'Khách hàng',
                        description: `Thanh toán COD đơn hàng ${orderId}`,
                    });
                } catch (payErr) {
                    console.warn('Tạo payment record COD thất bại (không ảnh hưởng đơn hàng):', payErr);
                }
                setShowSuccessAnim(true);
                setTimeout(() => navigate(`/order/success/${orderId}`), 2000);
            } else if (paymentMethod === 'VNPAY') {
                // VNPAY: Tạo payment → redirect ra trang VNPay
                setStatusMessage('Đang kết nối VNPay...');
                const paymentResult = await paymentAPI.createPayment({
                    orderId: orderId,
                    userId: orderPayload.customerId,
                    amount: parseFloat(finalTotal),
                    orderAmount: total != null && deliveryFee != null ? parseFloat(total) - parseFloat(deliveryFee || 0) : parseFloat(total || finalTotal),
                    shippingFee: deliveryFee != null ? parseFloat(deliveryFee) : 0,
                    walletAmountUsed: walletUsed > 0 ? walletUsed : undefined,
                    method: 'VNPAY',
                    customerName: orderPayload.customerName || 'Khách hàng',
                    description: `Thanh toán đơn hàng ${orderId}`,
                });

                if (paymentResult?.paymentUrl) {
                    // Redirect tới VNPay
                    window.location.href = paymentResult.paymentUrl;
                } else {
                    toast.error('Không thể tạo link thanh toán VNPay. Vui lòng thử lại.');
                    setConfirming(false);
                    setStatusMessage('');
                }
            } else if (paymentMethod === 'SEPAY') {
                // SEPAY: Tạo payment → chuyển sang trang hiển thị QR
                setStatusMessage('Đang tạo mã QR thanh toán...');
                const paymentResult = await paymentAPI.createPayment({
                    orderId: orderId,
                    userId: orderPayload.customerId,
                    amount: parseFloat(finalTotal),
                    orderAmount: total != null && deliveryFee != null ? parseFloat(total) - parseFloat(deliveryFee || 0) : parseFloat(total || finalTotal),
                    shippingFee: deliveryFee != null ? parseFloat(deliveryFee) : 0,
                    walletAmountUsed: walletUsed > 0 ? walletUsed : undefined,
                    method: 'SEPAY',
                    customerName: orderPayload.customerName || 'Khách hàng',
                    description: `Thanh toán đơn hàng ${orderId}`,
                });

                if (paymentResult?.paymentUrl) {
                    // Chuyển sang trang payment SePay QR
                    navigate(`/payment/${orderId}/sepay`, {
                        state: {
                            amount: finalTotal,
                            method: 'SEPAY',
                            qrUrl: paymentResult.paymentUrl,
                            transactionId: paymentResult.transactionId,
                        },
                    });
                } else {
                    toast.error('Không thể tạo mã QR thanh toán. Vui lòng thử lại.');
                    setConfirming(false);
                    setStatusMessage('');
                }

            } else {
                // Fallback
                setShowSuccessAnim(true);
                setTimeout(() => navigate(`/order/success/${orderId}`), 2000);
            }
        } catch (err) {
            console.error('Lỗi đặt hàng:', err);
            const msg =
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Đặt hàng thất bại. Vui lòng thử lại!';
            toast.error(msg);
            setConfirming(false);
            setStatusMessage('');
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={!confirming ? onClose : undefined}
            />

            {/* Modal card */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

                <AnimatePresence>
                    {showSuccessAnim && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-50 bg-white flex flex-col items-center justify-center"
                        >
                            <motion.div
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: "spring", bounce: 0.5 }}
                                className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6"
                            >
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
                                >
                                    <Check size={48} className="text-red-600" strokeWidth={3} />
                                </motion.div>
                            </motion.div>
                            <motion.h2
                                initial={{ y: 10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.3 }}
                                className="text-2xl font-black text-gray-800"
                            >
                                Đặt hàng thành công!
                            </motion.h2>
                            <motion.p
                                initial={{ y: 10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.4 }}
                                className="text-red-600 font-medium mt-2"
                            >
                                Đang chuyển hướng...
                            </motion.p>
                        </motion.div>
                    )}

                    {confirming && !showSuccessAnim && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 text-center"
                        >
                            <div className="w-16 h-16 border-4 border-red-500 border-t-transparent rounded-full animate-spin mb-6 shadow-lg" />
                            <h2 className="text-xl font-bold text-gray-800 mb-2">Đang xử lý giao dịch</h2>
                            <p className="text-sm text-gray-500 font-medium animate-pulse">
                                {statusMessage || 'Vui lòng không đóng cửa sổ này...'}
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Header */}
                <div className={`bg-gradient-to-r from-red-500 to-red-600 px-6 pt-6 pb-5 ${showSuccessAnim ? 'invisible' : ''}`}>
                    {!confirming && (
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
                            aria-label="Đóng"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    )}
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                            <ClipboardList className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black text-white">Xác nhận đơn hàng</h2>
                            <p className="text-red-100 text-xs">Kiểm tra lại trước khi đặt hàng</p>
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* Danh sách món */}
                    <div className="mb-4">
                        <h3 className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-2.5">
                            🍽️ Món đã chọn
                        </h3>
                        <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                            {items.map((item) => (
                                <div
                                    key={item.menuItemId}
                                    className="flex justify-between items-center text-sm py-1.5 border-b border-gray-50 last:border-0"
                                >
                                    <span className="text-gray-700 leading-snug">
                                        <span className="text-gray-400 text-xs mr-1.5">×{item.quantity}</span>
                                        {item.name}
                                    </span>
                                    <span className="font-semibold text-gray-800 shrink-0 ml-2">
                                        {formatPrice(item.subtotal || item.unitPrice * item.quantity)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Địa chỉ giao hàng */}
                    {deliveryAddress && (
                        <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <h3 className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1.5">
                                📍 Giao đến
                            </h3>
                            <p className="text-sm text-gray-600 leading-snug">{deliveryAddress}</p>
                        </div>
                    )}

                    {/* Phương thức thanh toán */}
                    <div className="mb-4 p-3 bg-blue-50 rounded-xl border border-blue-100">
                        <h3 className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-1.5">
                            <CreditCard className="w-3 h-3 inline mr-1" />
                            Thanh toán
                        </h3>
                        <p className="text-sm font-semibold text-blue-700">
                            {PAYMENT_METHOD_LABELS[paymentMethod] || paymentMethod}
                        </p>
                    </div>

                    {/* Tổng tiền */}
                    <div className="py-3 border-t border-gray-100 mb-5 space-y-1.5">
                        {deliveryFee !== null && (
                            <>
                                <div className="flex justify-between text-sm text-gray-500">
                                    <span>Tạm tính</span>
                                    <span className="font-semibold text-gray-700">{formatPrice(total - deliveryFee)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-gray-500">
                                    <span>
                                        Phí giao hàng
                                        {distanceKm !== null && (
                                            <span className="text-xs text-gray-400 ml-1">({distanceKm} km)</span>
                                        )}
                                    </span>
                                    <span className="font-semibold text-red-500">{formatPrice(deliveryFee)}</span>
                                </div>
                                <div className="h-px bg-gray-100 my-1" />
                            </>
                        )}
                        <div className="flex justify-between items-center text-sm font-semibold text-gray-700">
                            <span>Tổng tiền đơn hàng</span>
                            <span>{formatPrice(total)}</span>
                        </div>
                        {walletUsed > 0 && (
                            <div className="flex justify-between items-center text-sm font-semibold text-red-500">
                                <span>Trừ ví hệ thống</span>
                                <span>-{formatPrice(walletUsed)}</span>
                            </div>
                        )}
                        <div className="flex justify-between items-center mt-2">
                            <span className="font-bold text-gray-800">Cần thanh toán thêm</span>
                            <span className="text-2xl font-black text-red-600">{formatPrice(finalTotal)}</span>
                        </div>
                    </div>

                    {/* Nút xác nhận */}
                    <button
                        onClick={handleConfirm}
                        disabled={confirming}
                        className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm shadow-lg shadow-red-200"
                    >
                        {confirming ? (
                            <>
                                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                                {statusMessage || 'Đang xử lý...'}
                            </>
                        ) : (
                            <>
                                <Check className="w-4 h-4" />
                                Xác nhận đặt hàng
                            </>
                        )}
                    </button>

                    {/* Nút quay lại */}
                    <button
                        onClick={onClose}
                        disabled={confirming}
                        className="w-full mt-2 py-2.5 text-gray-400 hover:text-gray-600 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        ← Quay lại chỉnh sửa
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OrderConfirmationModal;

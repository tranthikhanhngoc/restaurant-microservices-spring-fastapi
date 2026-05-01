import React, { useState, useEffect } from 'react';
import { orderAPI } from '../../../../services/orderAPI';
import paymentAPI from '../../../../services/paymentAPI';
import { toast } from '../../../../utils/toast';
import { FaTimes, FaQrcode, FaMoneyBillWave, FaCheckCircle, FaSpinner, FaReceipt, FaCreditCard } from 'react-icons/fa';

const fmt = (n) => (n || 0).toLocaleString('vi-VN') + '₫';

/**
 * Modal hiển thị trên màn hình Waiter khi click "Thanh toán" ở bàn.
 * - Tự động fetch order data để lấy subtotal chính xác từ pricing
 * - VAT 10% bắt buộc (mặc định bật)
 * - Tips tuỳ chọn
 * - Gọi checkout-fees rồi chọn phương thức thanh toán
 */
const WaiterCheckoutModal = ({ tableCode, orderId, subtotal: propSubtotal = 0, onClose, onCheckoutSuccess }) => {
    const [tips, setTips] = useState(0);
    const [step, setStep] = useState('loading'); // 'loading' | 'review' | 'payment_method' | 'qr_scan' | 'success'
    const [paymentMethod, setPaymentMethod] = useState('');
    const [qrCode, setQrCode] = useState(null);
    const [loading, setLoading] = useState(false);
    const [orderData, setOrderData] = useState(null);
    const [subtotal, setSubtotal] = useState(propSubtotal);
    const [orderItems, setOrderItems] = useState([]);

    // Fetch order data on mount to get correct subtotal
    useEffect(() => {
        const fetchOrder = async () => {
            try {
                const res = await orderAPI.getOrderById(orderId);
                const order = res?.data || res;
                setOrderData(order);

                // Calculate subtotal from order rounds items
                let calcSubtotal = 0;
                const items = [];
                if (order.orderRounds && order.orderRounds.length > 0) {
                    order.orderRounds.forEach(round => {
                        if ((round.status || '').toUpperCase() !== 'CANCELLED') {
                            (round.items || []).forEach(item => {
                                calcSubtotal += (item.price || 0) * (item.quantity || 1);
                                // Merge same items
                                const existing = items.find(i => i.menuItemId === item.menuItemId);
                                if (existing) {
                                    existing.quantity += (item.quantity || 1);
                                } else {
                                    items.push({ ...item, quantity: item.quantity || 1 });
                                }
                            });
                        }
                    });
                }

                // Use pricing.subtotal if available, else computed
                const pricingSubtotal = order.pricing?.subtotal;
                const finalSubtotal = pricingSubtotal ? parseFloat(pricingSubtotal) : calcSubtotal;

                setSubtotal(finalSubtotal > 0 ? finalSubtotal : propSubtotal);
                setOrderItems(items);
                setStep('review');
            } catch (err) {
                console.error('Lỗi tải đơn hàng:', err);
                // Fallback to prop subtotal
                setSubtotal(propSubtotal);
                setStep('review');
            }
        };
        fetchOrder();
    }, [orderId, propSubtotal]);

    // VAT is always applied (mandatory)
    const vatAmount = Math.round(subtotal * 0.1);
    const calculatedTotal = subtotal + vatAmount + tips;

    const handleApplyCheckout = async () => {
        setLoading(true);
        try {
            await orderAPI.applyCheckoutFees(orderId, { tipAmount: tips, applyVat: true });
            setStep('payment_method');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi áp dụng phụ phí.');
        } finally {
            setLoading(false);
        }
    };

    const handlePaymentSelection = async (method) => {
        setPaymentMethod(method);
        setLoading(true);
        try {
            if (method === 'CASH') {
                await orderAPI.requestPayment(orderId);
                toast.success('Đã gửi yêu cầu thanh toán tiền mặt đến Lễ Tân!');
                setStep('success');
            } else {
                const res = await paymentAPI.createPayment({
                    orderId: orderId,
                    amount: calculatedTotal,
                    orderAmount: subtotal,
                    shippingFee: 0,
                    method: method,
                    currency: 'VND',
                    description: `Thanh toán Bàn ${tableCode}`,
                    customerName: `Khách bàn ${tableCode}`,
                });

                if (res.paymentUrl) {
                    if (method === 'SEPAY') {
                        // SePay trả về ảnh QR chuyển khoản ngân hàng
                        setQrCode(res.paymentUrl);
                        setStep('qr_scan');
                    } else {
                        // VNPAY: mở trang thanh toán trên tab mới
                        window.open(res.paymentUrl, '_blank');
                        setStep('waiting_online');
                        // Bắt đầu polling kiểm tra trạng thái thanh toán
                        startPolling();
                    }
                } else {
                    toast.error('Không tạo được mã thanh toán.');
                }
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi tạo thanh toán.');
        } finally {
            setLoading(false);
        }
    };

    // Polling kiểm tra trạng thái thanh toán cho VNPAY
    const startPolling = () => {
        const interval = setInterval(async () => {
            try {
                const res = await orderAPI.getOrderById(orderId);
                const order = res?.data || res;
                if (order.paymentStatus === 'PAID' || order.orderStatus === 'PAID' || order.orderStatus === 'CLOSED') {
                    clearInterval(interval);
                    toast.success('Thanh toán thành công!');
                    setStep('success');
                }
            } catch (e) {
                // Ignore polling errors
            }
        }, 3000);
        // Auto-stop polling after 5 minutes
        setTimeout(() => clearInterval(interval), 300000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-xl w-full sm:max-w-lg overflow-hidden animate-slideUp flex flex-col max-h-[95vh] sm:max-h-[90vh]">

                {/* Header */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50 shrink-0">
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-800 flex items-center gap-2">
                        <FaReceipt className="text-admin-primary-500" />
                        Thanh toán Bàn {tableCode}
                    </h2>
                    <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition-colors">
                        <FaTimes />
                    </button>
                </div>

                {/* Body Content */}
                <div className="p-4 sm:p-6 overflow-y-auto flex-1">

                    {/* Loading state */}
                    {step === 'loading' && (
                        <div className="flex flex-col items-center justify-center py-12">
                            <FaSpinner className="animate-spin text-admin-primary-400 text-3xl mb-4" />
                            <p className="text-gray-500 text-sm">Đang tải thông tin đơn hàng...</p>
                        </div>
                    )}

                    {/* Step 1: Review */}
                    {step === 'review' && (
                        <div className="space-y-4 sm:space-y-5">

                            {/* Order items list */}
                            {orderItems.length > 0 && (
                                <div className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden">
                                    <div className="px-3 py-2 bg-gray-100 border-b border-gray-200">
                                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Chi tiết món</p>
                                    </div>
                                    <ul className="divide-y divide-gray-100 max-h-40 sm:max-h-48 overflow-y-auto">
                                        {orderItems.map((item, idx) => (
                                            <li key={idx} className="px-3 py-2 flex items-center justify-between text-sm">
                                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                                    <span className="w-5 h-5 rounded bg-admin-primary-100 text-admin-primary-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                                                        {item.quantity}x
                                                    </span>
                                                    <span className="text-gray-800 font-medium truncate">{item.name || item.menuItemName || 'Món'}</span>
                                                </div>
                                                <span className="font-semibold text-gray-600 shrink-0 ml-2">{fmt(item.price * item.quantity)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Subtotal */}
                            <div className="flex justify-between items-center text-base sm:text-lg">
                                <span className="font-semibold text-gray-600">Tạm tính (Món ăn)</span>
                                <span className="font-bold text-gray-900">{fmt(subtotal)}</span>
                            </div>

                            {/* VAT - Always applied, shown as info */}
                            <div className="flex items-center justify-between p-3 sm:p-4 bg-amber-50 border border-amber-200 rounded-xl">
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 bg-amber-400 rounded text-white text-[10px] font-bold flex items-center justify-center">%</span>
                                    <span className="font-medium text-amber-800 text-sm sm:text-base">VAT 10% <span className="text-amber-600 text-xs">(bắt buộc)</span></span>
                                </div>
                                <span className="font-bold text-amber-700">+{fmt(vatAmount)}</span>
                            </div>

                            {/* Tips Selection */}
                            <div className="space-y-2">
                                <label className="font-semibold text-gray-700 block text-sm sm:text-base">Tiền Tips (Tuỳ tâm)</label>
                                <div className="grid grid-cols-4 gap-2">
                                    {[0, 20000, 50000, 100000].map(amt => (
                                        <button
                                            key={amt}
                                            onClick={() => setTips(amt)}
                                            className={`py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-all ${tips === amt
                                                ? 'bg-admin-primary-50 border-admin-primary-500 text-admin-primary-700 shadow-sm'
                                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                }`}
                                        >
                                            {amt === 0 ? 'Không' : `${(amt / 1000)}k`}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-gray-500 whitespace-nowrap">Hoặc nhập:</span>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="VD: 30000"
                                        value={tips || ''}
                                        onChange={(e) => setTips(Number(e.target.value) || 0)}
                                        className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-500 focus:border-transparent transition-all"
                                    />
                                    <span className="text-xs font-bold text-gray-700">VNĐ</span>
                                </div>
                            </div>

                            {/* Total */}
                            <div className="border-t-2 border-gray-900 pt-3 flex justify-between items-center">
                                <span className="font-extrabold text-gray-900 text-base sm:text-xl">TỔNG CỘNG</span>
                                <span className="font-extrabold text-admin-primary-600 text-lg sm:text-2xl">{fmt(calculatedTotal)}</span>
                            </div>

                            <button
                                onClick={handleApplyCheckout}
                                disabled={loading || subtotal <= 0}
                                className="w-full py-3 sm:py-3.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white font-bold text-base sm:text-lg hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                            >
                                {loading ? <FaSpinner className="animate-spin" /> : 'Chốt sổ & Chọn Thanh Toán'}
                            </button>
                        </div>
                    )}

                    {/* Step 2: Payment Method */}
                    {step === 'payment_method' && (
                        <div className="space-y-3 sm:space-y-4">
                            <h3 className="text-center font-bold text-lg sm:text-xl text-gray-800 mb-4 sm:mb-6">
                                Chọn phương thức thanh toán<br />
                                <span className="text-admin-primary-600 text-xl sm:text-2xl">{fmt(calculatedTotal)}</span>
                            </h3>

                            <div className="grid grid-cols-1 gap-2 sm:gap-3">
                                <button onClick={() => handlePaymentSelection('SEPAY')} disabled={loading} className="p-3 sm:p-4 rounded-xl border-2 border-green-500 bg-green-50 hover:bg-green-100 flex items-center gap-3 sm:gap-4 transition-all group">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-lg flex items-center justify-center text-green-600 group-hover:scale-110 transition-transform shrink-0"><FaQrcode size={20} /></div>
                                    <div className="text-left min-w-0">
                                        <p className="font-bold text-green-800 text-sm sm:text-lg leading-tight">Chuyển Khoản (QR)</p>
                                        <p className="text-xs sm:text-sm text-green-600">Miễn phí giao dịch</p>
                                    </div>
                                </button>

                                <button onClick={() => handlePaymentSelection('VNPAY')} disabled={loading} className="p-3 sm:p-4 rounded-xl border-2 border-blue-500 bg-blue-50 hover:bg-blue-100 flex items-center gap-3 sm:gap-4 transition-all group">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500 rounded-lg flex items-center justify-center text-white group-hover:scale-110 transition-transform shrink-0"><span className="font-bold text-xs sm:text-sm">VNPAY</span></div>
                                    <div className="text-left min-w-0">
                                        <p className="font-bold text-blue-800 text-sm sm:text-lg leading-tight">Cổng VNPAY</p>
                                        <p className="text-xs sm:text-sm text-blue-600">Quét mã VNPAY-QR</p>
                                    </div>
                                </button>



                                <button onClick={() => handlePaymentSelection('CASH')} disabled={loading} className="p-3 sm:p-4 rounded-xl border-2 border-gray-300 bg-gray-50 hover:bg-gray-100 flex items-center gap-3 sm:gap-4 transition-all group">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-lg flex items-center justify-center text-gray-700 group-hover:scale-110 transition-transform shrink-0"><FaMoneyBillWave size={20} /></div>
                                    <div className="text-left min-w-0">
                                        <p className="font-bold text-gray-800 text-sm sm:text-lg leading-tight">Tiền mặt (Tại Lễ Tân)</p>
                                        <p className="text-xs sm:text-sm text-gray-500">Thu tiền trực tiếp</p>
                                    </div>
                                </button>
                            </div>

                            <button
                                onClick={() => setStep('review')}
                                className="w-full mt-2 py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                ← Quay lại
                            </button>
                        </div>
                    )}

                    {/* Step 3: QR Scan */}
                    {step === 'qr_scan' && (
                        <div className="flex flex-col items-center justify-center py-4 sm:py-6">
                            <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">Đưa máy cho khách quét mã</h3>
                            <p className="text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6 border px-3 py-1 bg-gray-50 rounded-full">{paymentMethod} — {fmt(calculatedTotal)}</p>

                            <div className="p-3 sm:p-4 bg-white border-2 border-admin-primary-100 rounded-2xl shadow-sm mb-4 sm:mb-6">
                                {qrCode ? (
                                    <img src={qrCode} alt="Payment QR" className="w-48 h-48 sm:w-64 sm:h-64 object-contain" />
                                ) : (
                                    <div className="w-48 h-48 sm:w-64 sm:h-64 bg-gray-100 flex items-center justify-center animate-pulse rounded-xl">
                                        <FaSpinner className="animate-spin text-admin-primary-300" size={32} />
                                    </div>
                                )}
                            </div>

                            <p className="text-xs sm:text-sm text-gray-500 text-center px-4 sm:px-8 mb-4 sm:mb-6">
                                Hệ thống sẽ tự động xác nhận ngay khi khách thanh toán thành công.
                            </p>

                            <button onClick={() => { onCheckoutSuccess(); onClose(); }} className="px-6 py-2.5 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200">
                                Đóng
                            </button>
                        </div>
                    )}

                    {/* Step 3b: Waiting for Online Payment (VNPAY) */}
                    {step === 'waiting_online' && (
                        <div className="flex flex-col items-center justify-center py-6 sm:py-10 text-center">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 mb-4 sm:mb-6 relative">
                                <div className="absolute inset-0 rounded-full border-4 border-admin-primary-100"></div>
                                <div className="absolute inset-0 rounded-full border-4 border-t-admin-primary-500 animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <FaCreditCard className="text-admin-primary-500 text-xl sm:text-2xl" />
                                </div>
                            </div>
                            <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">
                                Đang chờ khách thanh toán
                            </h3>
                            <p className="text-xs sm:text-sm text-gray-500 mb-2">
                                Phương thức: <span className="font-bold text-admin-primary-600">{paymentMethod}</span>
                            </p>
                            <p className="text-xl sm:text-2xl font-extrabold text-admin-primary-600 mb-4 sm:mb-6">
                                {fmt(calculatedTotal)}
                            </p>
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 sm:p-4 mb-6 max-w-xs">
                                <p className="text-xs sm:text-sm text-blue-700">
                                    Trang thanh toán {paymentMethod} đã được mở trong tab mới. Hệ thống sẽ <strong>tự động xác nhận</strong> khi khách hoàn tất.
                                </p>
                            </div>
                            <button
                                onClick={() => { onCheckoutSuccess(); onClose(); }}
                                className="px-6 py-2.5 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                            >
                                Đóng (thanh toán vẫn tiếp tục)
                            </button>
                        </div>
                    )}

                    {/* Step 4: Success */}
                    {step === 'success' && (
                        <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center">
                            <FaCheckCircle className="text-green-500 text-5xl sm:text-6xl mb-4" />
                            <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">Đã báo Lễ Tân!</h3>
                            <p className="text-sm text-gray-500 mb-6 sm:mb-8 max-w-xs">
                                Bàn {tableCode} đã chuyển sang "Chờ thu tiền".<br />
                                Vui lòng mời khách ra quầy để Lễ Tân in hóa đơn!
                            </p>
                            <button
                                onClick={() => { onCheckoutSuccess(); onClose(); }}
                                className="px-8 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition-colors"
                            >
                                Xong
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WaiterCheckoutModal;

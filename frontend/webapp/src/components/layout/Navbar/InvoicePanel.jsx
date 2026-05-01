import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDineIn } from '../../../context/DineInContext';
import { orderAPI } from '../../../services/orderAPI';
import paymentAPI from '../../../services/paymentAPI';
import {
    Receipt, CreditCard, Wallet, QrCode, Check, Clock, ChefHat,
    X, FileText, AlertTriangle, Loader2, Printer, Stamp, ExternalLink,
    CheckCircle2, ArrowRight, RefreshCw, ShieldCheck
} from 'lucide-react';

// ─────────────────────────────────
// Design tokens
// ─────────────────────────────────
const P = {
    bg: '#FFF5F7',
    card: '#FFFFFF',
    header: '#FFE4EC',
    border: '#FFD0DD',
    accent: '#E8306A',
    accentAlt: '#F472B6',
    accentLight: '#FFE4EC',
    accentMid: '#FBBDD4',
    text: '#6B1533',
    sub: '#B05070',
    dashed: '#FFBDD0',
    cta: 'linear-gradient(135deg,#F43F6A 0%,#E11D48 100%)',
    success: '#16a34a',
    successLight: '#DCFCE7',
    warning: '#d97706',
    warningLight: '#FEF3C7',
};

const formatPrice = (price) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price || 0);

const paymentMethods = [
    { id: 'CASH', name: 'Tiền mặt', icon: Wallet, color: '#16a34a', desc: 'Thanh toán tại quầy' },
    { id: 'VNPAY', name: 'VNPAY', icon: CreditCard, color: '#2563eb', desc: 'Thẻ / Internet Banking' },
    { id: 'SEPAY', name: 'SePay', icon: QrCode, color: '#0068ff', desc: 'Chuyển khoản QR' },
];

// ── Trạng thái vòng đã hoàn thành (hoàn tất hoặc đã hủy)
const TERMINAL_ROUND_STATUSES = ['COMPLETED', 'CANCELLED'];

// ─────────────────────────────────
// Status Badge cho mỗi round
// ─────────────────────────────────
const StatusBadge = ({ status }) => {
    const s = (status || '').toUpperCase();
    const map = {
        COMPLETED: { text: 'Hoàn tất', bg: P.successLight, color: P.success },
        SERVING: { text: 'Đang phục vụ', bg: '#EDE9FE', color: '#7c3aed' },
        READY: { text: 'Sẵn sàng', bg: '#DBEAFE', color: '#2563eb' },
        COOKING: { text: 'Đang nấu', bg: P.warningLight, color: P.warning },
        CONFIRMED: { text: 'Đã xác nhận', bg: '#E0F2FE', color: '#0284c7' },
        PENDING: { text: 'Chờ xử lý', bg: '#F3F4F6', color: '#6b7280' },
        CANCELLED: { text: 'Đã hủy', bg: '#FEE2E2', color: '#dc2626' },
    };
    const st = map[s] || map.PENDING;
    return (
        <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap"
            style={{ background: st.bg, color: st.color }}
        >
            {st.text}
        </span>
    );
};

// ─────────────────────────────────
// Component chính
// ─────────────────────────────────
const InvoicePanel = ({ isOpen, onClose }) => {
    // Step: 'REVIEW' → 'PAYMENT' → 'PROCESSING' → 'WAIT_FOR_RECEPTIONIST' → 'SUCCESS' → 'INVOICE'
    const [step, setStep] = useState('REVIEW');
    const [orderData, setOrderData] = useState(null);
    const [loadingOrder, setLoadingOrder] = useState(false);
    const [selectedPayment, setSelectedPayment] = useState(null);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentData, setPaymentData] = useState(null);
    const [paymentError, setPaymentError] = useState(null);
    const [invoiceData, setInvoiceData] = useState(null);
    const [invoiceLoading, setInvoiceLoading] = useState(false);
    const [requestedStaff, setRequestedStaff] = useState(false);
    const [pollingInterval, setPollingInterval] = useState(null);
    const [isPaymentWaiting, setIsPaymentWaiting] = useState(false); // ✅ Track trạng thái đã yêu cầu TT

    const { activeDineInTable: dineInTable, activeDineInOrderId: dineInOrderId, clearDineInSession } = useDineIn();

    // ── Fetch order data khi mở panel ──
    const fetchOrder = useCallback(async () => {
        if (!dineInOrderId) {
            setOrderData(null);
            return;
        }
        setLoadingOrder(true);
        try {
            const res = await orderAPI.getOrderById(dineInOrderId);
            setOrderData(res?.data || res);
        } catch (err) {
            console.error("Lỗi lấy thông tin đơn:", err);
        } finally {
            setLoadingOrder(false);
        }
    }, [dineInOrderId]);

    useEffect(() => {
        if (isOpen) {
            setStep('REVIEW');
            setSelectedPayment(null);
            setPaymentError(null);
            setPaymentData(null);
            setInvoiceData(null);
            setRequestedStaff(false);
            setIsPaymentWaiting(false);
            fetchOrder();
            
            // ✅ Giảm interval poll từ 15s xuống 5s
            const interval = setInterval(fetchOrder, 5000);
            return () => clearInterval(interval);
        }
    }, [isOpen, fetchOrder]);


    // ── Tính toán ──
    const tableLabel = dineInTable
        ? `${dineInTable.areaName ? dineInTable.areaName + ' - ' : ''}${dineInTable.tableName || dineInTable.tableId}`
        : 'Chưa kết nối';
    const orderCodeLabel = orderData?.orderCode || '#N/A';

    const formatTime = (dateStr) => {
        if (!dateStr) return '';
        if (typeof dateStr === 'string' && dateStr.includes('T'))
            return dateStr.split('T')[1].substring(0, 5);
        return new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        if (typeof dateStr === 'string' && dateStr.includes('T')) {
            const [y, m, d] = dateStr.split('T')[0].split('-');
            return `${d}/${m}/${y}`;
        }
        return new Date(dateStr).toLocaleDateString('vi-VN');
    };

    const rounds = orderData?.orderRounds?.map(r => ({
        ...r,
        round: r.roundId,
        time: formatTime(r.createdAt),
        date: formatDate(r.createdAt),
        items: r.items?.map(i => ({
            id: i.menuItemId,
            name: i.name,
            price: i.unitPrice,
            quantity: i.quantity,
            status: r.status
        })) || []
    })) || [];

    // Kiểm tra tất cả lượt đã hoàn tất (COMPLETED / CANCELLED)
    const allRoundsFinished = rounds.length > 0 && rounds.every(r =>
        TERMINAL_ROUND_STATUSES.includes((r.status || '').toUpperCase())
    );

    // Tính tiền
    const TAX_RATE = 0.10;
    const activeRounds = rounds.filter(r => (r.status || '').toUpperCase() !== 'CANCELLED');
    const allItems = activeRounds.flatMap(r => r.items);
    const subtotal = orderData?.pricing?.subtotal
        ? parseFloat(orderData.pricing.subtotal)
        : allItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const taxAmount = orderData?.pricing?.taxFee
        ? parseFloat(orderData.pricing.taxFee)
        : Math.round(subtotal * TAX_RATE);
    const totalAmount = orderData?.pricing?.totalAmount
        ? parseFloat(orderData.pricing.totalAmount)
        : subtotal + taxAmount;

    // ── Bắt đầu thanh toán ──
    const handleStartPayment = async () => {
        try {
            // Bước 1: Chốt VAT 10% vào đơn (bắt buộc)
            await orderAPI.applyCheckoutFees(dineInOrderId, { applyVat: true, tipAmount: 0 });
        } catch (err) {
            console.warn('applyCheckoutFees warning (ignored):', err?.response?.data?.message || err.message);
        }
        // Bước 2: Chuyển order sang PAYMENT_WAITING
        try {
            await orderAPI.requestPayment(dineInOrderId);
            setIsPaymentWaiting(true); // ✅ Lock button ngay
            setStep('PAYMENT');
            setPaymentError(null);
        } catch (err) {
            console.error('Lỗi yêu cầu thanh toán:', err);
            // Nếu đã ở PAYMENT_WAITING rồi thì cứ tiếp
            if (err.response?.status === 400) {
                setIsPaymentWaiting(true);
                setStep('PAYMENT');
                setPaymentError(null);
            } else {
                setPaymentError('Không thể yêu cầu thanh toán. Vui lòng thử lại.');
            }
        }
    };


    // ── Xử lý chọn phương thức & tạo thanh toán ──
    const handlePayment = async () => {
        if (!selectedPayment) return;

        setPaymentLoading(true);
        setPaymentError(null);

        try {
            const response = await paymentAPI.createPayment({
                orderId: dineInOrderId,
                amount: totalAmount,
                orderAmount: totalAmount,
                shippingFee: 0,
                method: selectedPayment,
                customerName: dineInTable?.tableName || 'Khách tại bàn',
                description: `Thanh toán đơn DINE_IN ${orderCodeLabel} - ${tableLabel}`,
            });

            setPaymentData(response);

            if (selectedPayment === 'CASH') {
                // Tiền mặt: Chờ lễ tân xác nhận tại quầy thay vì thành công ngay
                setStep('WAIT_FOR_RECEPTIONIST');
                startPollingPaymentStatus();
            } else if (response.paymentUrl) {
                // Online payment (VNPAY, SePay): mở link thanh toán
                window.open(response.paymentUrl, '_blank');
                setStep('PROCESSING');
                startPollingPaymentStatus();
            } else {
                setStep('PROCESSING');
                startPollingPaymentStatus();
            }
        } catch (err) {
            console.error('Lỗi tạo thanh toán:', err);
            setPaymentError(err.response?.data?.message || 'Lỗi khi tạo giao dịch thanh toán.');
        } finally {
            setPaymentLoading(false);
        }
    };

    // ── Poll kiểm tra trạng thái thanh toán ──
    const startPollingPaymentStatus = () => {
        const interval = setInterval(async () => {
            try {
                const res = await orderAPI.getOrderById(dineInOrderId);
                const order = res?.data || res;
                if (order.orderStatus === 'PAID' || order.orderStatus === 'CLOSED' || order.paymentStatus === 'PAID') {
                    clearInterval(interval);
                    setPollingInterval(null);
                    setOrderData(order);
                    setStep('SUCCESS');
                }
            } catch (err) {
                // Ignore polling errors
            }
        }, 3000);
        setPollingInterval(interval);
    };

    // ── Xuất hóa đơn ──
    const handleGenerateInvoice = async () => {
        setInvoiceLoading(true);
        try {
            const res = await orderAPI.generateInvoice(dineInOrderId);
            setInvoiceData(res?.data || res);
            setStep('INVOICE');
        } catch (err) {
            console.error('Lỗi xuất hóa đơn:', err);
        } finally {
            setInvoiceLoading(false);
        }
    };

    // ── Yêu cầu nhân viên in hóa đơn ──
    const handleRequestStaffPrint = () => {
        setRequestedStaff(true);
        // Thực tế có thể gọi API thông báo cho staff qua WebSocket
    };

    // ── Đóng panel và clear session khi xong ──
    const handleFinish = () => {
        clearDineInSession();
        onClose();
    };

    const handleClose = () => {
        if (pollingInterval) clearInterval(pollingInterval);
        setPollingInterval(null);
        onClose();
    };

    // ─────────────────────────────────
    // RENDER
    // ─────────────────────────────────
    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} exit={{ opacity: 0 }}
                        onClick={handleClose}
                        className="fixed inset-0 bg-black z-[60]"
                    />

                    {/* Panel */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                        className="fixed top-0 right-0 w-full max-w-md h-full z-[70] shadow-2xl flex flex-col"
                        style={{ background: P.card }}
                    >
                        {/* ── Header ── */}
                        <div
                            className="flex items-center justify-between px-5 py-4 shrink-0"
                            style={{
                                background: P.header,
                                borderTop: `3px solid ${P.border}`,
                                borderBottom: `1px solid ${P.border}`,
                            }}
                        >
                            <div>
                                <div className="flex items-center gap-3">
                                    <FileText size={26} color={P.accent} strokeWidth={2} />
                                    <h2 className="text-xl font-black" style={{ color: P.text }}>
                                        {step === 'INVOICE' ? 'Hóa đơn' : 'Thanh toán tại bàn'}
                                    </h2>
                                </div>
                                <div className="flex items-center gap-2 mt-1 pl-9">
                                    <span
                                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                                        style={{ background: P.accentLight, color: P.accent, border: `1px solid ${P.accentMid}` }}
                                    >
                                        {tableLabel}
                                    </span>
                                    <span className="text-xs font-mono" style={{ color: P.sub }}>
                                        {orderCodeLabel}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={handleClose}
                                className="w-10 h-10 flex items-center justify-center rounded-xl transition hover:opacity-75 active:scale-95"
                                style={{ background: P.accentLight, border: `1px solid ${P.accentMid}` }}
                            >
                                <X size={20} color={P.accent} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* ── Body ── */}
                        {loadingOrder ? (
                            <div className="flex-1 flex items-center justify-center" style={{ background: P.bg }}>
                                <div className="flex flex-col items-center">
                                    <Loader2 size={32} color={P.accent} className="animate-spin mb-3" />
                                    <span className="text-sm" style={{ color: P.sub }}>Đang tải thông tin đơn...</span>
                                </div>
                            </div>
                        ) : step === 'REVIEW' ? (
                            <ReviewStep
                                rounds={rounds}
                                allRoundsFinished={allRoundsFinished}
                                isPaymentWaiting={isPaymentWaiting || orderData?.orderStatus === 'PAYMENT_WAITING'}
                                subtotal={subtotal}
                                taxAmount={taxAmount}
                                totalAmount={totalAmount}
                                onStartPayment={handleStartPayment}
                                onRefresh={fetchOrder}
                                paymentError={paymentError}
                            />
                        ) : step === 'PAYMENT' ? (
                            <PaymentStep
                                selectedPayment={selectedPayment}
                                setSelectedPayment={setSelectedPayment}
                                totalAmount={totalAmount}
                                onPay={handlePayment}
                                paymentLoading={paymentLoading}
                                paymentError={paymentError}
                                onBack={() => setStep('REVIEW')}
                            />
                        ) : step === 'PROCESSING' ? (
                            <ProcessingStep
                                paymentData={paymentData}
                                selectedPayment={selectedPayment}
                            />
                        ) : step === 'SUCCESS' ? (
                            <SuccessStep
                                totalAmount={totalAmount}
                                onGenerateInvoice={handleGenerateInvoice}
                                invoiceLoading={invoiceLoading}
                                dineInOrderId={dineInOrderId}
                            />
                        ) : step === 'WAIT_FOR_RECEPTIONIST' ? (
                            <WaitForReceptionistStep onRefresh={fetchOrder} />
                        ) : step === 'INVOICE' ? (
                            <InvoiceStep
                                invoiceData={invoiceData}
                                orderData={orderData}
                                rounds={rounds}
                                tableLabel={tableLabel}
                                totalAmount={totalAmount}
                                subtotal={subtotal}
                                taxAmount={taxAmount}
                                requestedStaff={requestedStaff}
                                onRequestStaff={handleRequestStaffPrint}
                                onFinish={handleFinish}
                            />
                        ) : null}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

// ─────────────────────────────────────────────────────────────
// Step 1: REVIEW — Xem lại đơn, kiểm tra tất cả lượt đã xong
// ─────────────────────────────────────────────────────────────
const ReviewStep = ({ rounds, allRoundsFinished, isPaymentWaiting, subtotal, taxAmount, totalAmount, onStartPayment, onRefresh, paymentError }) => (
    <>
        <div className="flex-1 overflow-y-auto px-5" style={{ background: P.bg, scrollbarWidth: 'thin' }}>
            {/* Thông báo trạng thái */}
            <div className="pt-4 pb-2">
                {isPaymentWaiting ? (
                    // ✅ Đã yêu cầu thanh toán — lock UI, chờ lễ tân
                    <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: P.warningLight, border: '1px solid #FDE68A' }}>
                        <Clock size={20} color={P.warning} />
                        <div>
                            <p className="text-sm font-bold" style={{ color: P.warning }}>Đã yêu cầu thanh toán</p>
                            <p className="text-xs" style={{ color: '#a3770a' }}>Vui lòng chờ lễ tân đến thu tiền tại bàn bạn</p>
                        </div>
                    </div>
                ) : allRoundsFinished ? (
                    <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: P.successLight, border: '1px solid #BBF7D0' }}>
                        <CheckCircle2 size={20} color={P.success} />
                        <div>
                            <p className="text-sm font-bold" style={{ color: P.success }}>Tất cả lượt phục vụ đã hoàn tất</p>
                            <p className="text-xs" style={{ color: '#4ade80' }}>Bạn có thể thanh toán ngay</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: P.warningLight, border: '1px solid #FDE68A' }}>
                        <AlertTriangle size={20} color={P.warning} />
                        <div>
                            <p className="text-sm font-bold" style={{ color: P.warning }}>Một số lượt chưa hoàn tất</p>
                            <p className="text-xs" style={{ color: '#a3770a' }}>Vui lòng chờ tất cả món lên bàn</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Danh sách lượt gọi món */}
            {rounds.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 opacity-70">
                    <ChefHat size={32} color={P.sub} className="mb-2" />
                    <span style={{ color: P.sub, fontSize: '13px' }}>Chưa có món ăn nào</span>
                </div>
            ) : (
                rounds.map((round) => (
                    <div key={round.round} className="pt-3">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div
                                    className="w-5 h-5 rounded-full flex items-center justify-center"
                                    style={{ background: P.accentLight, border: `1.5px solid ${P.accentMid}` }}
                                >
                                    <div className="w-2 h-2 rounded-full" style={{ background: P.accent }} />
                                </div>
                                <span className="text-sm font-black" style={{ color: P.text }}>
                                    Lượt {round.round} - {round.time}
                                </span>
                            </div>
                            <StatusBadge status={round.status} />
                        </div>

                        {round.items.map((item, idx) => (
                            <div
                                key={`${item.id}-${idx}`}
                                className="flex items-center gap-3 py-2 mb-1"
                                style={{ borderBottom: `1px solid ${P.border}` }}
                            >
                                <div
                                    className="w-10 h-10 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
                                    style={{ background: P.accentLight }}
                                >
                                    <ChefHat size={16} color={P.accentAlt} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold truncate" style={{ color: P.text }}>
                                        {item.name}
                                        {(round.status || '').toUpperCase() === 'CANCELLED' && (
                                            <span className="ml-2 text-[10px] text-red-500 font-black uppercase">[Đã Hủy]</span>
                                        )}
                                    </p>
                                    <p className="text-xs" style={{ color: P.sub }}>x{item.quantity}</p>
                                </div>
                                <span className="text-sm font-bold shrink-0" style={{ color: (round.status || '').toUpperCase() === 'CANCELLED' ? P.sub : P.text, textDecoration: (round.status || '').toUpperCase() === 'CANCELLED' ? 'line-through' : 'none' }}>
                                    {new Intl.NumberFormat('vi-VN').format(item.price * item.quantity)}đ
                                </span>
                            </div>
                        ))}
                    </div>
                ))
            )}
            <div className="h-4" />
        </div>

        {/* Footer: Tổng tiền + Nút thanh toán */}
        <div className="px-5 pt-4 pb-5 space-y-3 shrink-0" style={{ borderTop: `1px solid ${P.border}`, background: P.card }}>
            <div className="space-y-1">
                <div className="flex justify-between text-sm">
                    <span style={{ color: P.sub }}>Tạm tính ({rounds.filter(r => (r.status || '').toUpperCase() !== 'CANCELLED').length} lượt)</span>
                    <span style={{ color: P.text }}>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span style={{ color: P.warning }}>Thuế VAT (10%)</span>
                    <span style={{ color: P.warning }}>+{formatPrice(taxAmount)}</span>
                </div>
                <div className="flex justify-between items-center pt-2" style={{ borderTop: `1px dashed ${P.dashed}` }}>
                    <span className="font-black text-base" style={{ color: P.text }}>Tổng cộng</span>
                    <span className="text-xl font-black" style={{ color: P.accent }}>{formatPrice(totalAmount)}</span>
                </div>
            </div>

            {paymentError && (
                <div className="p-2 rounded-lg text-xs font-medium text-red-600 bg-red-50 border border-red-200">
                    {paymentError}
                </div>
            )}

            <div className="flex gap-2">
                <button
                    onClick={onRefresh}
                    className="p-3 rounded-xl transition-all hover:scale-105"
                    style={{ background: P.accentLight, border: `1px solid ${P.accentMid}` }}
                    title="Làm mới"
                >
                    <RefreshCw size={18} color={P.accent} />
                </button>
                <motion.button
                    whileHover={{ scale: isPaymentWaiting ? 1 : 1.02 }}
                    whileTap={{ scale: isPaymentWaiting ? 1 : 0.97 }}
                    onClick={!isPaymentWaiting ? onStartPayment : undefined}
                    disabled={(!allRoundsFinished && !isPaymentWaiting) || isPaymentWaiting}
                    className="flex-1 py-3.5 rounded-xl text-white font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-pink-200 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    style={{ background: isPaymentWaiting ? P.warning : allRoundsFinished ? P.cta : P.accentMid }}
                >
                    {isPaymentWaiting ? (
                        <><Clock size={16} /> Chờ lễ tân thu tiền...</>
                    ) : allRoundsFinished ? (
                        <>Thanh toán <ArrowRight size={16} /></>
                    ) : (
                        <><Clock size={16} /> Chờ hoàn tất các lượt</>
                    )}
                </motion.button>
            </div>
        </div>
    </>
);

// ─────────────────────────────────────────────────────────────
// Step 2: PAYMENT — Chọn phương thức thanh toán
// ─────────────────────────────────────────────────────────────
const PaymentStep = ({ selectedPayment, setSelectedPayment, totalAmount, onPay, paymentLoading, paymentError, onBack }) => (
    <>
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5" style={{ background: P.bg }}>
            {/* Số tiền cần thanh toán */}
            <div className="text-center py-6 rounded-2xl" style={{ background: 'linear-gradient(135deg, #FDF2F8, #FCE7F3)' }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: P.sub }}>Số tiền cần thanh toán</p>
                <p className="text-3xl font-black" style={{ color: P.accent }}>{formatPrice(totalAmount)}</p>
            </div>

            {/* Phương thức */}
            <div>
                <p className="text-[10px] font-black tracking-widest uppercase mb-3 flex items-center gap-1.5" style={{ color: P.sub }}>
                    <CreditCard size={11} />
                    Chọn phương thức thanh toán
                </p>
                <div className="space-y-2">
                    {paymentMethods.map((method) => {
                        const Icon = method.icon;
                        const active = selectedPayment === method.id;
                        return (
                            <button
                                key={method.id}
                                onClick={() => setSelectedPayment(method.id)}
                                className="w-full flex items-center gap-4 p-4 rounded-xl transition-all"
                                style={active
                                    ? { background: P.accentLight, border: `2px solid ${P.accent}` }
                                    : { background: P.card, border: `1.5px solid ${P.border}` }
                                }
                            >
                                <div
                                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                                    style={{ background: active ? P.accent + '15' : '#F3F4F6' }}
                                >
                                    <Icon size={22} color={method.color} />
                                </div>
                                <div className="flex-1 text-left">
                                    <p className="text-sm font-bold" style={{ color: active ? P.accent : P.text }}>{method.name}</p>
                                    <p className="text-xs" style={{ color: P.sub }}>{method.desc}</p>
                                </div>
                                {active && (
                                    <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: P.accent }}>
                                        <Check size={14} color="#fff" />
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {paymentError && (
                <div className="p-3 rounded-xl text-xs font-medium text-red-600 bg-red-50 border border-red-200">
                    <AlertTriangle size={14} className="inline mr-1" />{paymentError}
                </div>
            )}
        </div>

        {/* Footer */}
        <div className="px-5 pt-4 pb-5 space-y-3 shrink-0" style={{ borderTop: `1px solid ${P.border}`, background: P.card }}>
            <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onPay}
                disabled={!selectedPayment || paymentLoading}
                className="w-full py-4 rounded-xl text-white font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-pink-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: selectedPayment ? P.cta : P.accentMid }}
            >
                {paymentLoading ? (
                    <><Loader2 size={18} className="animate-spin" /> Đang xử lý...</>
                ) : selectedPayment ? (
                    <>Xác nhận thanh toán {formatPrice(totalAmount)}</>
                ) : (
                    'Chọn phương thức'
                )}
            </motion.button>
            <button
                onClick={onBack}
                className="w-full py-2.5 rounded-xl text-sm font-bold transition-colors"
                style={{ color: P.sub }}
            >
                ← Quay lại xem đơn
            </button>
        </div>
    </>
);

// ─────────────────────────────────────────────────────────────
// Step 3: PROCESSING — Đang chờ thanh toán online
// ─────────────────────────────────────────────────────────────
const ProcessingStep = ({ paymentData, selectedPayment }) => (
    <div className="flex-1 flex items-center justify-center px-6" style={{ background: P.bg }}>
        <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center" style={{ background: P.accentLight }}>
                <Loader2 size={36} color={P.accent} className="animate-spin" />
            </div>
            <h3 className="text-lg font-black mb-2" style={{ color: P.text }}>Đang chờ thanh toán</h3>
            <p className="text-sm mb-4" style={{ color: P.sub }}>
                Hoàn tất thanh toán {selectedPayment} trong cửa sổ mới
            </p>
            {paymentData?.paymentUrl && (
                <a
                    href={paymentData.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
                    style={{ background: P.cta }}
                >
                    <ExternalLink size={14} />
                    Mở lại trang thanh toán
                </a>
            )}
            <p className="text-xs mt-4" style={{ color: P.sub }}>
                Tự động chuyển khi thanh toán thành công...
            </p>
        </div>
    </div>
);

// ─────────────────────────────────────────────────────────────
// Step 4: SUCCESS — Thanh toán thành công
// ─────────────────────────────────────────────────────────────
const SuccessStep = ({ totalAmount, onGenerateInvoice, invoiceLoading }) => (
    <div className="flex-1 flex items-center justify-center px-6" style={{ background: P.bg }}>
        <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center w-full max-w-xs"
        >
            <div className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center" style={{ background: P.successLight }}>
                <Check size={40} color={P.success} />
            </div>
            <h3 className="text-xl font-black mb-1" style={{ color: P.text }}>Thanh toán thành công!</h3>
            <p className="text-lg font-black mb-4" style={{ color: P.accent }}>{formatPrice(totalAmount)}</p>
            <p className="text-sm mb-6" style={{ color: P.sub }}>
                Cảm ơn bạn! Nhấn bên dưới để xuất hóa đơn.
            </p>

            <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                    const invoiceUrl = `/invoice-print/${dineInOrderId}`;
                    window.open(invoiceUrl, '_blank');
                    onGenerateInvoice();
                }}
                disabled={invoiceLoading}
                className="w-full py-4 rounded-xl text-white font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition"
                style={{ background: P.cta }}
            >
                {invoiceLoading ? (
                    <><Loader2 size={18} className="animate-spin" /> Đang tạo hóa đơn...</>
                ) : (
                    <><Printer size={18} /> In hóa đơn & hoàn tất</>
                )}
            </motion.button>
        </motion.div>
    </div>
);

// ─────────────────────────────────────────────────────────────
// Step 5: INVOICE — Hiển thị hóa đơn + yêu cầu nhân viên in
// ─────────────────────────────────────────────────────────────
const InvoiceStep = ({ invoiceData, orderData, rounds, tableLabel, totalAmount, subtotal, taxAmount, requestedStaff, onRequestStaff, onFinish }) => (
    <>
        <div className="flex-1 overflow-y-auto px-5 py-4" style={{ background: P.bg, scrollbarWidth: 'thin' }}>
            {/* Hóa đơn */}
            <div className="rounded-2xl overflow-hidden shadow-lg" style={{ background: P.card, border: `1px solid ${P.border}` }}>
                {/* Invoice Header */}
                <div className="text-center py-5 px-4" style={{ background: 'linear-gradient(135deg, #FDF2F8, #FCE7F3)' }}>
                    <h3 className="text-lg font-black font-serif" style={{ color: P.text }}>CERTIFIED FLAVOR</h3>
                    <p className="text-xs mt-1" style={{ color: P.sub }}>HÓA ĐƠN THANH TOÁN</p>
                    <div className="flex items-center justify-center gap-4 mt-3">
                        <span className="text-xs font-mono" style={{ color: P.sub }}>
                            {invoiceData?.invoiceCode || orderData?.orderCode || '#N/A'}
                        </span>
                        <span className="text-xs" style={{ color: P.sub }}>|</span>
                        <span className="text-xs" style={{ color: P.sub }}>{tableLabel}</span>
                    </div>
                </div>

                {/* Dashed separator */}
                <div className="px-4">
                    <div style={{ borderTop: `2px dashed ${P.dashed}` }} />
                </div>

                {/* Items */}
                <div className="px-4 py-3">
                    {rounds.filter(r => (r.status || '').toUpperCase() !== 'CANCELLED').map(round => (
                        <div key={round.round} className="mb-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: P.sub }}>
                                Lượt {round.round} ({round.time})
                            </p>
                            {round.items.map((item, idx) => (
                                <div key={`${item.id}-${idx}`} className="flex justify-between py-1">
                                    <div className="flex gap-2 flex-1 min-w-0">
                                        <span className="text-xs" style={{ color: P.sub }}>x{item.quantity}</span>
                                        <span className="text-xs font-medium truncate" style={{ color: P.text }}>{item.name}</span>
                                    </div>
                                    <span className="text-xs font-bold shrink-0 ml-2" style={{ color: P.text }}>
                                        {new Intl.NumberFormat('vi-VN').format(item.price * item.quantity)}đ
                                    </span>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>

                {/* Dashed separator */}
                <div className="px-4">
                    <div style={{ borderTop: `2px dashed ${P.dashed}` }} />
                </div>

                {/* Tổng */}
                <div className="px-4 py-3 space-y-1">
                    <div className="flex justify-between text-xs">
                        <span style={{ color: P.sub }}>Tạm tính</span>
                        <span style={{ color: P.text }}>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                        <span style={{ color: P.warning }}>Thuế VAT (10%)</span>
                        <span style={{ color: P.warning }}>+{formatPrice(taxAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2" style={{ borderTop: `1px dashed ${P.dashed}` }}>
                        <span className="text-sm font-black" style={{ color: P.text }}>TỔNG CỘNG</span>
                        <span className="text-lg font-black" style={{ color: P.accent }}>{formatPrice(totalAmount)}</span>
                    </div>
                </div>

                {/* Đã thanh toán badge */}
                <div className="px-4 pb-4">
                    <div className="flex items-center justify-center gap-2 p-3 rounded-xl" style={{ background: P.successLight }}>
                        <ShieldCheck size={18} color={P.success} />
                        <span className="text-sm font-bold" style={{ color: P.success }}>ĐÃ THANH TOÁN</span>
                    </div>
                </div>

                {/* Footer hóa đơn */}
                <div className="text-center pb-5 px-4">
                    <p className="text-[10px]" style={{ color: P.sub }}>
                        Ngày: {new Date().toLocaleDateString('vi-VN')} — {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-[10px] mt-1" style={{ color: P.sub }}>Cảm ơn Quý Khách — Hẹn gặp lại!</p>
                </div>
            </div>
        </div>

        {/* Footer: Yêu cầu nhân viên in */}
        <div className="px-5 pt-4 pb-5 space-y-3 shrink-0" style={{ borderTop: `1px solid ${P.border}`, background: P.card }}>
            {!requestedStaff ? (
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={onRequestStaff}
                    className="w-full py-4 rounded-xl font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition"
                    style={{ background: 'linear-gradient(135deg, #8B5CF6, #7C3AED)', color: '#fff' }}
                >
                    <Stamp size={18} />
                    Yêu cầu nhân viên xuất hóa đơn có mộc
                </motion.button>
            ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: '#EDE9FE', border: '1px solid #DDD6FE' }}>
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: '#8B5CF6' }}>
                        <Printer size={18} color="#fff" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-bold" style={{ color: '#5B21B6' }}>Đã thông báo nhân viên</p>
                        <p className="text-xs" style={{ color: '#7C3AED' }}>Nhân viên sẽ in hóa đơn có đóng dấu mộc và mang đến bàn</p>
                    </div>
                </div>
            )}

            <button
                onClick={onFinish}
                className="w-full py-3 rounded-xl text-sm font-bold transition-all hover:opacity-80"
                style={{ background: P.accentLight, color: P.accent, border: `1px solid ${P.accentMid}` }}
            >
                Hoàn tất — Rời khỏi bàn
            </button>
        </div>
    </>
);

// ─────────────────────────────────────────────────────────────
// Step: WAIT_FOR_RECEPTIONIST — Chờ xác nhận tiền mặt
// ─────────────────────────────────────────────────────────────
const WaitForReceptionistStep = ({ onRefresh }) => (
    <div className="flex-1 flex items-center justify-center px-6" style={{ background: P.bg }}>
        <div className="text-center w-full max-w-xs">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center" style={{ background: P.warningLight }}>
                <Clock size={36} color={P.warning} className="animate-pulse" />
            </div>
            <h3 className="text-lg font-black mb-2" style={{ color: P.text }}>Đang chờ lễ tân xác nhận</h3>
            <p className="text-sm mb-6" style={{ color: P.sub }}>
                Vui lòng thanh toán trực tiếp cho lễ tân tại quầy hoặc tại bàn. Hệ thống sẽ tự động cập nhật khi bạn thanh toán xong.
            </p>
            
            <button 
                onClick={onRefresh}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all border border-amber-200"
                style={{ background: '#FFFBEB', color: P.warning }}
            >
                <RefreshCw size={14} /> Kiểm tra lại trạng thái
            </button>
        </div>
    </div>
);

export default InvoicePanel;

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    Receipt,
    CreditCard,
    Wallet,
    QrCode,
    Check,
    Clock,
    ChefHat,
    Percent,
    ArrowLeft,
    Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { orderAPI } from '../services/orderAPI';

const tipPresets = [0, 5, 10, 15, 20];

const InvoicePage = () => {
    const [selectedTip, setSelectedTip] = useState(10);
    const [customTip, setCustomTip] = useState('');
    const [selectedPayment, setSelectedPayment] = useState(null);
    const [showSuccess, setShowSuccess] = useState(false);

    // --- Data từ backend ---
    const [orderData, setOrderData] = useState(null);
    const [dineInTable, setDineInTable] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const colors = {
        red: '#FF3F33',
        brightTeal: '#99DDCC',
        darkGreen: '#075B5E',
        softPeach: '#FFE2E2',
    };

    // Fetch order data từ backend
    useEffect(() => {
        const loadOrderData = async () => {
            setLoading(true);
            setError(null);

            // Lấy thông tin bàn từ localStorage
            const rawTable = localStorage.getItem('dineInTable');
            if (rawTable) {
                try { setDineInTable(JSON.parse(rawTable)); } catch { /* ignore */ }
            }

            // Lấy orderId từ localStorage
            const orderId = localStorage.getItem('dineInOrderId');
            if (!orderId) {
                setError('Chưa có đơn hàng. Vui lòng quét QR bàn và đặt món trước.');
                setLoading(false);
                return;
            }

            try {
                const res = await orderAPI.getOrderById(orderId);
                const data = res?.data || res;
                setOrderData(data);
            } catch (err) {
                console.error('Lỗi lấy thông tin đơn hàng:', err);
                setError('Không thể tải thông tin đơn hàng. Vui lòng thử lại.');
            } finally {
                setLoading(false);
            }
        };

        loadOrderData();
    }, []);

    // Parse order data thành format hiển thị
    const tableNumber = dineInTable?.tableName || dineInTable?.tableId || '—';
    const tableName = dineInTable
        ? `${dineInTable.areaName ? dineInTable.areaName + ' - ' : ''}Bàn ${dineInTable.tableName || dineInTable.tableId}`
        : 'Chưa kết nối bàn';

    const formatTime = (dateStr) => {
        if (!dateStr) return '';
        if (typeof dateStr === 'string' && dateStr.includes('T')) {
            return dateStr.split('T')[1].substring(0, 5);
        }
        return new Date(dateStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    // Lấy tất cả items từ orderRounds
    const allItems = orderData?.orderRounds?.flatMap(r =>
        (r.items || []).map(i => ({
            id: i.menuItemId,
            name: i.name || 'Món ăn',
            price: i.unitPrice || i.price || 0,
            quantity: i.quantity || 1,
            status: (r.status || 'PENDING').toLowerCase(),
        }))
    ) || [];

    const orderTime = formatTime(orderData?.createdAt);

    // Format tiền VND
    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(price);
    };

    // Tính toán
    const TAX_RATE = 0.10;
    const apiSubtotal = orderData?.pricing?.subtotal || 0;
    const subtotal = apiSubtotal > 0 ? apiSubtotal : allItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const taxAmount = orderData?.pricing?.taxFee ? parseFloat(orderData.pricing.taxFee) : Math.round(subtotal * TAX_RATE);
    const tipPercent = customTip ? parseFloat(customTip) : selectedTip;
    const tipAmount = Math.round(subtotal * (tipPercent / 100));
    const total = orderData?.pricing?.totalAmount ? parseFloat(orderData.pricing.totalAmount) : (subtotal + taxAmount + tipAmount);

    // Payment methods
    const paymentMethods = [
        { id: 'cash', name: 'Tiền mặt', icon: Wallet, color: '#22c55e' },
        { id: 'card', name: 'Thẻ ngân hàng', icon: CreditCard, color: '#3b82f6' },
        { id: 'zalopay', name: 'ZaloPay', icon: QrCode, color: '#0068ff' },
    ];

    const getStatusInfo = (status) => {
        const s = (status || '').toLowerCase();
        if (['served', 'completed', 'serving', 'ready'].includes(s))
            return { text: 'Đã phục vụ', color: '#22c55e', icon: Check };
        if (['cooking', 'confirmed'].includes(s))
            return { text: 'Đang nấu', color: '#f59e0b', icon: ChefHat };
        return { text: 'Chờ xử lý', color: '#6b7280', icon: Clock };
    };

    const handlePayment = () => {
        if (!selectedPayment) return;
        setShowSuccess(true);
    };

    // --- Loading state ---
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                <div className="text-center">
                    <Loader2 size={40} className="animate-spin text-teal-500 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">Đang tải hóa đơn...</p>
                </div>
            </div>
        );
    }

    // --- Error state ---
    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
                <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Receipt size={32} className="text-amber-500" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-800 mb-2">Không có hóa đơn</h2>
                    <p className="text-gray-500 mb-6">{error}</p>
                    <Link
                        to="/scan-table"
                        className="inline-block px-6 py-3 rounded-xl text-white font-bold"
                        style={{ backgroundColor: colors.darkGreen }}
                    >
                        Quét QR bàn
                    </Link>
                </div>
            </div>
        );
    }

    if (showSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-teal-50 p-4">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center"
                >
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Check size={40} className="text-green-500" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-800 mb-2">Thanh toán thành công!</h2>
                    <p className="text-gray-500 mb-6">Cảm ơn quý khách đã sử dụng dịch vụ</p>
                    <div className="bg-gray-50 rounded-xl p-4 mb-6">
                        <p className="text-sm text-gray-500">Tổng thanh toán</p>
                        <p className="text-3xl font-black" style={{ color: colors.darkGreen }}>{formatPrice(total)}</p>
                    </div>
                    <Link
                        to="/"
                        className="block w-full py-3 rounded-xl text-white font-bold"
                        style={{ backgroundColor: colors.darkGreen }}
                    >
                        Quay về trang chủ
                    </Link>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            {/* Header */}
            <div className="bg-white shadow-sm border-b sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2 text-gray-600 hover:text-gray-800">
                        <ArrowLeft size={20} />
                        <span className="text-sm font-medium">Quay lại</span>
                    </Link>
                    <div className="text-center">
                        <h1 className="text-lg font-black text-gray-800 flex items-center gap-2 justify-center">
                            <Receipt size={22} style={{ color: colors.red }} />
                            Hóa đơn thanh toán
                        </h1>
                    </div>
                    <div className="w-20" /> {/* Spacer */}
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-6">
                {/* Table Info */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl p-5 mb-6 text-white shadow-lg"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center text-2xl font-black">
                                {tableNumber}
                            </div>
                            <div>
                                <p className="text-sm opacity-80">Bàn đang phục vụ</p>
                                <p className="text-xl font-bold">{tableName}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-sm opacity-80">Mã đơn</p>
                            <p className="text-lg font-black">{orderData?.orderCode || '—'}</p>
                        </div>
                    </div>
                </motion.div>

                <div className="grid md:grid-cols-5 gap-6">
                    {/* Order Items - 3 columns */}
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="md:col-span-3 bg-white rounded-2xl shadow-lg overflow-hidden"
                    >
                        <div className="p-4 border-b bg-gray-50">
                            <h2 className="font-bold text-gray-800">Danh sách món đã đặt</h2>
                            <p className="text-sm text-gray-500">
                                {allItems.length} món
                                {orderTime && ` • Đặt lúc ${orderTime}`}
                            </p>
                        </div>

                        <div className="divide-y max-h-[400px] overflow-y-auto">
                            {allItems.length === 0 ? (
                                <div className="p-8 text-center">
                                    <ChefHat size={32} className="text-gray-300 mx-auto mb-2" />
                                    <p className="text-gray-400 text-sm">Chưa có món nào trong đơn</p>
                                </div>
                            ) : (
                                allItems.map((item, idx) => {
                                    const statusInfo = getStatusInfo(item.status);
                                    const StatusIcon = statusInfo.icon;
                                    return (
                                        <div key={`${item.id}-${idx}`} className="p-4 flex gap-4 hover:bg-gray-50 transition-colors">
                                            <div className="w-16 h-16 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0">
                                                <ChefHat size={24} className="text-teal-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <h3 className="font-bold text-gray-800 text-sm">{item.name}</h3>
                                                        <p className="text-xs text-gray-500">SL: {item.quantity}</p>
                                                    </div>
                                                    <span
                                                        className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap"
                                                        style={{ backgroundColor: `${statusInfo.color}15`, color: statusInfo.color }}
                                                    >
                                                        <StatusIcon size={12} />
                                                        {statusInfo.text}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between mt-2">
                                                    <span className="text-sm font-bold" style={{ color: colors.red }}>
                                                        {formatPrice(item.price)} × {item.quantity}
                                                    </span>
                                                    <span className="font-black text-gray-800">
                                                        {formatPrice(item.price * item.quantity)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>

                    {/* Payment Summary - 2 columns */}
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="md:col-span-2 space-y-4"
                    >
                        {/* Tip Section */}
                        <div className="bg-white rounded-2xl shadow-lg p-4">
                            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                                <Percent size={18} style={{ color: colors.brightTeal }} />
                                Tiền tip (tuỳ chọn)
                            </h3>
                            <div className="grid grid-cols-5 gap-2 mb-3">
                                {tipPresets.map((tip) => (
                                    <button
                                        key={tip}
                                        onClick={() => { setSelectedTip(tip); setCustomTip(''); }}
                                        className={`py-2 rounded-lg text-sm font-bold transition-all ${selectedTip === tip && !customTip
                                                ? 'bg-teal-500 text-white shadow-md'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                    >
                                        {tip}%
                                    </button>
                                ))}
                            </div>
                            <div className="relative">
                                <input
                                    type="number"
                                    placeholder="Nhập % tuỳ chỉnh..."
                                    value={customTip}
                                    onChange={(e) => setCustomTip(e.target.value)}
                                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                            </div>
                            {tipAmount > 0 && (
                                <p className="text-sm text-teal-600 font-medium mt-2">
                                    Tiền tip: {formatPrice(tipAmount)}
                                </p>
                            )}
                        </div>

                        {/* Payment Methods */}
                        <div className="bg-white rounded-2xl shadow-lg p-4">
                            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                                <CreditCard size={18} style={{ color: colors.red }} />
                                Phương thức thanh toán
                            </h3>
                            <div className="grid grid-cols-2 gap-2">
                                {paymentMethods.map((method) => {
                                    const Icon = method.icon;
                                    return (
                                        <button
                                            key={method.id}
                                            onClick={() => setSelectedPayment(method.id)}
                                            className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1 ${selectedPayment === method.id
                                                    ? 'border-teal-500 bg-teal-50'
                                                    : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                        >
                                            <Icon size={24} style={{ color: method.color }} />
                                            <span className="text-xs font-bold text-gray-700">{method.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Total Summary */}
                        <div className="bg-white rounded-2xl shadow-lg p-4">
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Tạm tính</span>
                                    <span className="font-semibold">{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Thuế VAT (10%)</span>
                                    <span className="font-semibold">{formatPrice(taxAmount)}</span>
                                </div>
                                {tipAmount > 0 && (
                                    <div className="flex justify-between text-teal-600">
                                        <span>Tiền tip ({tipPercent}%)</span>
                                        <span className="font-semibold">{formatPrice(tipAmount)}</span>
                                    </div>
                                )}
                                <div className="h-px bg-gray-200 my-2" />
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-gray-800">Tổng cộng</span>
                                    <span className="text-2xl font-black" style={{ color: colors.red }}>
                                        {formatPrice(total)}
                                    </span>
                                </div>
                            </div>

                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handlePayment}
                                disabled={!selectedPayment}
                                style={{ backgroundColor: selectedPayment ? colors.red : '#d1d5db' }}
                                className="w-full py-4 rounded-xl text-white font-black uppercase tracking-wider mt-4 shadow-lg disabled:cursor-not-allowed"
                            >
                                {selectedPayment ? 'Xác nhận thanh toán' : 'Chọn phương thức'}
                            </motion.button>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default InvoicePage;

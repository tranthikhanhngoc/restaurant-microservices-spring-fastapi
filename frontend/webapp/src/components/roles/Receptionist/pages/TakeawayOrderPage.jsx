import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ShoppingBag, Search, Filter, Plus, Trash2, RefreshCw, X,
    CheckCircle2, Clock, XCircle, ChefHat, Package,
    User, Phone, StickyNote, Minus, ShoppingCart,
    CreditCard, Banknote, QrCode, Printer, AlertCircle,
    ArrowRight, Check, Receipt
} from 'lucide-react';
import { orderAPI } from '../../../../services/orderAPI';
import paymentAPI from '../../../../services/paymentAPI';
import { toast } from '../../../../utils/toast';
import Swal from 'sweetalert2';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n || 0);

const STATUS_CONFIG = {
    CONFIRMED_BY_RECEPTION: { label: 'Đã xác nhận', bg: 'bg-blue-100', text: 'text-blue-700', icon: CheckCircle2 },
    PREPARING: { label: 'Đang nấu', bg: 'bg-amber-100', text: 'text-amber-700', icon: ChefHat },
    READY_FOR_DELIVERY: { label: 'Bếp xong', bg: 'bg-orange-100', text: 'text-orange-700', icon: Package },
    READY_AT_COUNTER: { label: 'Tại quầy', bg: 'bg-teal-100', text: 'text-teal-700', icon: CheckCircle2 },
    COMPLETED: { label: 'Hoàn thành', bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle2 },
    CANCELLED: { label: 'Đã hủy', bg: 'bg-red-100', text: 'text-red-700', icon: XCircle },
};

const PAYMENT_METHODS = [
    { key: 'CASH', label: 'Tiền mặt', icon: Banknote, color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200' },
    { key: 'VNPAY', label: 'VNPAY', icon: QrCode, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
    { key: 'SEPAY', label: 'SePay', icon: QrCode, color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200' },
];

// ─── MenuSearchModal: Tìm & thêm món ─────────────────────────────────────────
const MenuSearchModal = ({ onAdd, onClose }) => {
    const [q, setQ] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef(null);

    useEffect(() => { inputRef.current?.focus(); }, []);

    const search = useCallback(async (keyword) => {
        setLoading(true);
        try {
            const base = import.meta.env.VITE_API_BASE_URL;
            const res = await fetch(`${base}/api/menus?keyword=${encodeURIComponent(keyword)}&size=50`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            const json = await res.json();
            // Handle paginated or flat list
            const items = json?.data?.content ?? json?.data ?? json?.content ?? (Array.isArray(json) ? json : []);
            setResults(items);
        } catch {
            setResults([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const t = setTimeout(() => search(q), 350);
        return () => clearTimeout(t);
    }, [q, search]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden max-h-[80vh]">
                {/* Header */}
                <div className="bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 px-6 py-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-white font-bold text-lg">Thêm món</h2>
                        <p className="text-admin-primary-100 text-xs mt-0.5">Tìm theo tên hoặc danh mục</p>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors">
                        <X className="w-4 h-4 text-white" />
                    </button>
                </div>

                {/* Search input */}
                <div className="px-5 py-4 border-b border-gray-100">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        {loading && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-admin-primary-400 border-t-transparent rounded-full animate-spin" />}
                        <input
                            ref={inputRef}
                            type="text"
                            value={q}
                            onChange={e => setQ(e.target.value)}
                            placeholder="Nhập tên món ăn..."
                            className="w-full pl-9 pr-10 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-admin-primary-400 transition-colors"
                        />
                    </div>
                </div>

                {/* Results */}
                <div className="flex-1 overflow-y-auto p-4">
                    {results.length === 0 && !loading && (
                        <div className="text-center py-8 text-gray-400">
                            <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <p className="text-sm">Không có dữ liệu món ăn</p>
                        </div>
                    )}
                    <div className="space-y-2">
                        {results.map(item => {
                            const price = parseFloat(item.price ?? item.unitPrice ?? 0);
                            return (
                                <div key={item.id ?? item.menuItemId}
                                    className="flex items-center gap-3 p-3 rounded-2xl border border-gray-100 hover:border-admin-primary-200 hover:bg-admin-primary-50/40 transition-all group cursor-pointer"
                                    onClick={() => { onAdd({ menuItemId: item.id ?? item.menuItemId, name: item.name, price }); }}>
                                    {item.image ? (
                                        <img src={item.image} alt={item.name} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                                    ) : (
                                        <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                                            <ShoppingBag className="w-5 h-5 text-gray-400" />
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-sm text-gray-800 truncate">{item.name}</p>
                                        <p className="text-xs text-admin-primary-600 font-bold mt-0.5">{fmt(price)}</p>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-admin-primary-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                        <Plus className="w-4 h-4 text-white" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="px-5 py-4 border-t border-gray-100">
                    <button onClick={onClose} className="w-full py-2.5 border-2 border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors font-medium">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

// ─── StatusBadge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
    const cfg = STATUS_CONFIG[status] ?? { label: status, bg: 'bg-gray-100', text: 'text-gray-600', icon: Clock };
    const Icon = cfg.icon;
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
            <Icon className="w-3 h-3" />
            {cfg.label}
        </span>
    );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const TakeawayOrderPage = () => {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const staffId = user.userId || 'receptionist-staff';
    const staffName = user.fullName || user.name || staffId;

    // ─ Cart state ─
    const [cartItems, setCartItems] = useState([]);   // [{ menuItemId, name, price, qty }]
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [note, setNote] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [showMenuModal, setShowMenuModal] = useState(false);
    const [creating, setCreating] = useState(false);

    // ─ Orders list state ─
    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);

    // ─ Filter state ─
    const [searchQ, setSearchQ] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // ─ Fetch orders ─
    const fetchOrders = useCallback(async () => {
        setLoadingOrders(true);
        try {
            const res = await orderAPI.getTakeawayOrders();
            const list = res?.data ?? res ?? [];
            // Sort newest first
            list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setOrders(list);
        } catch (err) {
            console.error('Failed to fetch takeaway orders', err);
        } finally {
            setLoadingOrders(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        const t = setInterval(fetchOrders, 15000);
        return () => clearInterval(t);
    }, [fetchOrders]);

    // ─ Cart helpers ─
    const addToCart = ({ menuItemId, name, price }) => {
        setCartItems(prev => {
            const idx = prev.findIndex(i => i.menuItemId === menuItemId);
            if (idx >= 0) {
                const next = [...prev];
                next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
                return next;
            }
            return [...prev, { menuItemId, name, price, qty: 1 }];
        });
    };

    const changeQty = (menuItemId, delta) => {
        setCartItems(prev => {
            const next = prev.map(i => i.menuItemId === menuItemId ? { ...i, qty: Math.max(1, i.qty + delta) } : i);
            return next;
        });
    };

    const removeItem = (menuItemId) => {
        setCartItems(prev => prev.filter(i => i.menuItemId !== menuItemId));
    };

    const cartSubtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    const cartTax = cartSubtotal * 0.1;
    const cartTotal = cartSubtotal + cartTax;

    // ─ Create order ─
    const handleCreateOrder = async () => {
        if (cartItems.length === 0) { toast.error('Giỏ hàng trống!'); return; }
        setCreating(true);
        try {
            const res = await orderAPI.createTakeawayOrder({
                staffId,
                staffName,
                customerId: null,
                customerName: customerName.trim() || null,
                customerPhone: customerPhone.trim() || null,
                items: cartItems.map(i => ({ menuItemId: i.menuItemId, quantity: i.qty })),
                note: note.trim() || null,
            });
            const orderId = res?.data?.id ?? res?.id;
            const orderCode = res?.data?.orderCode ?? res?.orderCode;
            toast.success(`Đã tạo đơn Takeaway${orderId ? ' #' + orderCode : ''}!`);

            if (paymentMethod === 'VNPAY' || paymentMethod === 'SEPAY') {
                try {
                    const paymentResult = await paymentAPI.createPayment({
                        orderId: orderId,
                        amount: cartTotal,
                        orderAmount: cartTotal,
                        shippingFee: 0,
                        method: paymentMethod,
                        currency: 'VND',
                        description: `Takeaway ${orderCode}`,
                    });
                    
                    if (paymentMethod === 'VNPAY') {
                        if (paymentResult?.paymentUrl) {
                            window.location.href = paymentResult.paymentUrl;
                        } else {
                            toast.error('Không thể tạo link thanh toán VNPay.');
                        }
                    } else if (paymentMethod === 'SEPAY') {
                        navigate(`/payment/${orderId}/sepay`, {
                            state: {
                                amount: cartTotal,
                                method: 'SEPAY',
                                qrUrl: paymentResult?.paymentUrl,
                                transactionId: paymentResult?.transactionId,
                                returnUrl: '/receptionist/serving/takeaway'
                            }
                        });
                    }
                    return;
                } catch (e) {
                    toast.error(`Lỗi tạo phiên thanh toán ${paymentMethod}`);
                }
            }

            // Reset cart
            setCartItems([]);
            setCustomerName('');
            setCustomerPhone('');
            setNote('');
            fetchOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi tạo đơn Takeaway.');
        } finally {
            setCreating(false);
        }
    };


    // ─ Cancel order ─
    const handleCancel = async (order) => {
        try {
            await orderAPI.cancelOrder(order.id, 'Lễ tân hủy đơn Takeaway', staffId);
            toast.success('Đã hủy đơn!');
            fetchOrders();
            if (selectedOrder?.id === order.id) setSelectedOrder(null);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi hủy đơn.');
        }
    };

    // ─ Complete order (Deliver to customer) ─
    const handleCompleteOrder = async (order) => {
        try {
            await orderAPI.updateOrderStatus(order.id, 'COMPLETED');
            toast.success('Đã giao món cho khách!');
            fetchOrders();
            if (selectedOrder?.id === order.id) {
                setSelectedOrder({ ...order, orderStatus: 'COMPLETED' });
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi cập nhật trạng thái.');
        }
    };

    // ─ Print invoice ─
    const handlePrintInvoice = async (o) => {
        try {
            const res = await orderAPI.generateInvoice(o.id);
            const invoice = res?.data ?? res;
            
            let cancelledItems = [];
            if (o.orderRounds) {
                o.orderRounds.forEach(r => {
                    (r.items || []).forEach(i => {
                        if (i.itemStatus === 'CANCELLED' || i.status === 'CANCELLED') {
                            cancelledItems.push({ name: i.name, qty: i.qty || i.quantity, price: i.price ?? i.unitPrice ?? i.subtotal });
                        }
                    });
                });
            } else if (o.items) {
                o.items.forEach(i => {
                    if (i.itemStatus === 'CANCELLED') {
                        cancelledItems.push({ name: i.name, qty: i.qty || i.quantity, price: i.price ?? i.unitPrice ?? i.subtotal });
                    }
                });
            }
            
            const extraData = {
                walletDeduction: o.pricing?.walletDeduction ?? 0,
                cancelledItems
            };
            
            sessionStorage.setItem('invoice_print', JSON.stringify({ invoice, extraData }));
            window.open('/invoice-print', '_blank');
            toast.success('Đã mở trang in hóa đơn!');
        } catch (err) {
            toast.error('Lỗi khi tạo hóa đơn.');
        }
    };

    // ─ Filtered orders list ─
    const filteredOrders = orders.filter(o => {
        const matchStatus = statusFilter === 'all' || o.orderStatus === statusFilter;
        const q = searchQ.toLowerCase();
        const matchSearch = !q || (o.orderCode ?? '').toLowerCase().includes(q)
            || (o.customer?.name ?? '').toLowerCase().includes(q)
            || (o.customer?.phone ?? '').includes(q);
        return matchStatus && matchSearch;
    });

    // ─ Stats ─
    const stats = {
        total: orders.length,
        pending: orders.filter(o => o.orderStatus === 'CONFIRMED_BY_RECEPTION').length,
        preparing: orders.filter(o => o.orderStatus === 'PREPARING').length,
        ready: orders.filter(o => o.orderStatus === 'READY_FOR_DELIVERY').length,
        atCounter: orders.filter(o => o.orderStatus === 'READY_AT_COUNTER').length,
        done: orders.filter(o => o.orderStatus === 'COMPLETED').length,
    };

    // ─ Selected order detail ─
    const orderDetail = selectedOrder
        ? orders.find(o => o.id === selectedOrder.id) ?? selectedOrder
        : null;

    return (
        <div className="font-['Inter',sans-serif]">
            {/* ── Menu Search Modal ── */}
            {showMenuModal && (
                <MenuSearchModal onAdd={(item) => { addToCart(item); }} onClose={() => setShowMenuModal(false)} />
            ) }

            {/* ── Main Grid ── */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">

                {/* ═══ LEFT: Create Order Panel ═══ */}
                <div className="xl:col-span-2 sticky top-2 h-[calc(100vh-110px)] flex flex-col px-2">
                    <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-200/50 overflow-hidden flex flex-col h-full">
                        {/* Header */}
                        <div className="bg-admin-primary-500 px-5 py-2.5">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-white/20 rounded flex items-center justify-center">
                                    <ShoppingCart className="w-3.5 h-3.5 text-white" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-white font-black text-sm tracking-tight uppercase leading-none">Tạo đơn mới</h2>
                                    <p className="text-admin-primary-100 text-[9px] font-medium opacity-80 mt-0.5 truncate leading-none">NHẬP THÔNG TIN VÀ CHỌN MÓN</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-3.5 space-y-3 flex-1 overflow-hidden flex flex-col">
                            {/* Customer info */}
                            <div className="space-y-1.5">
                                <h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5 leading-none">
                                    <User className="w-3 h-3" /> THÔNG TIN KHÁCH
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <input
                                        type="text"
                                        value={customerName}
                                        onChange={e => setCustomerName(e.target.value)}
                                        placeholder="Tên khách..."
                                        className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-admin-primary-500/10 transition-all"
                                    />
                                    <div className="relative">
                                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                        <input
                                            type="tel"
                                            value={customerPhone}
                                            onChange={e => setCustomerPhone(e.target.value)}
                                            placeholder="SĐT..."
                                            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-admin-primary-500/10 transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Cart items */}
                            <div className="space-y-1.5 flex-1 flex flex-col min-h-0 overflow-hidden">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5 leading-none">
                                        <ShoppingBag className="w-3 h-3" /> DANH SÁCH MÓN
                                    </h3>
                                    <button
                                        onClick={() => setShowMenuModal(true)}
                                        className="flex items-center gap-1 px-2 py-1 bg-admin-primary-500 text-white rounded text-[8px] font-black uppercase tracking-wider hover:bg-admin-primary-600 transition-all shadow-sm active:scale-95 leading-none">
                                        <Plus className="w-2.5 h-2.5" /> THÊM MÓN
                                    </button>
                                </div>

                                {cartItems.length === 0 ? (
                                    <div className="border-2 border-dashed border-gray-100 rounded-[1.5rem] py-12 text-center bg-gray-50/50">
                                        <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Giỏ hàng trống</p>
                                        <p className="text-xs text-gray-400 mt-2">Chọn "THÊM MÓN" để bắt đầu</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2 flex-1 overflow-y-auto pr-2 custom-scrollbar min-h-0">
                                        {cartItems.map(item => (
                                            <div key={item.menuItemId} className="flex items-center gap-2 p-2.5 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all group">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-black text-gray-800 truncate leading-tight">{item.name}</p>
                                                    <p className="text-[10px] text-admin-primary-600 font-black mt-0.5">{fmt(item.price)}</p>
                                                </div>
                                                <div className="flex items-center gap-2 flex-shrink-0 bg-gray-50 p-1 rounded-lg">
                                                    <button onClick={() => changeQty(item.menuItemId, -1)}
                                                        className="w-6 h-6 rounded-md bg-white border border-gray-100 flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-colors shadow-sm">
                                                        <Minus className="w-2.5 h-2.5" />
                                                    </button>
                                                    <span className="w-4 text-center text-[11px] font-black text-gray-900">{item.qty}</span>
                                                    <button onClick={() => changeQty(item.menuItemId, 1)}
                                                        className="w-6 h-6 rounded-md bg-admin-primary-500 flex items-center justify-center hover:bg-admin-primary-600 shadow-sm transition-colors">
                                                        <Plus className="w-2.5 h-2.5 text-white" />
                                                    </button>
                                                </div>
                                                <button onClick={() => removeItem(item.menuItemId)}
                                                    className="w-6 h-6 rounded-md text-gray-300 hover:text-red-500 transition-all flex items-center justify-center">
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Note */}
                            <div className="space-y-1">
                                <h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5 leading-none">
                                    <StickyNote className="w-3 h-3" /> GHI CHÚ
                                </h3>
                                <textarea
                                    value={note}
                                    onChange={e => setNote(e.target.value)}
                                    placeholder="Có yêu cầu đặc biệt nào không?"
                                    rows={1}
                                    className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-admin-primary-500/10 transition-all resize-none"
                                />
                            </div>

                            {/* Payment method */}
                            <div className="space-y-1.5">
                                <h3 className="text-[9px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5 leading-none">
                                    <CreditCard className="w-2.5 h-2.5" /> THANH TOÁN
                                </h3>
                                <div className="grid grid-cols-3 gap-2">
                                    {PAYMENT_METHODS.map(pm => (
                                        <button
                                            key={pm.key}
                                            onClick={() => setPaymentMethod(pm.key)}
                                            className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all ${paymentMethod === pm.key
                                                ? `${pm.bg} ${pm.border} ${pm.color} shadow-sm font-bold`
                                                : 'bg-white border-gray-100 text-gray-500 hover:border-gray-200'
                                                }`}
                                        >
                                            <pm.icon className={`w-4 h-4 ${paymentMethod === pm.key ? pm.color : 'text-gray-400'}`} />
                                            <span className="text-[9px] uppercase font-black">{pm.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Pricing summary */}
                            {cartItems.length > 0 && (
                                <div className="bg-admin-primary-50 px-3 py-2 rounded-lg space-y-1 border border-admin-primary-100/50 shadow-inner">
                                    <div className="flex justify-between text-[10px] font-bold text-gray-500">
                                        <span>TẠM TÍNH</span>
                                        <span>{fmt(cartSubtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-[10px] font-bold text-admin-primary-600">
                                        <span>THUẾ VAT (10%)</span>
                                        <span>+{fmt(cartTax)}</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-1.5 border-t border-admin-primary-200/50">
                                        <span className="text-[10px] font-black text-gray-900 uppercase">TỔNG CỘNG</span>
                                        <span className="text-sm font-black text-admin-primary-600">{fmt(cartTotal)}</span>
                                    </div>
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                onClick={handleCreateOrder}
                                disabled={cartItems.length === 0 || creating}
                                className="w-full py-3 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-lg font-black text-xs uppercase tracking-widest hover:from-admin-primary-600 hover:to-admin-primary-700 transition-all shadow-md shadow-admin-primary-100 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed flex items-center justify-center gap-1.5 active:scale-95">
                                {creating ? (
                                    <><div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> XỬ LÝ...</>
                                ) : (
                                    <><ArrowRight className="w-4 h-4" /> TẠO ĐƠN & HOÀN TẤT</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* ═══ RIGHT: Orders List ═══ */}
                <div className="xl:col-span-3 space-y-6">
                    {/* Filters */}
                    <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm flex flex-col md:flex-row items-center gap-4">
                        <div className="relative flex-1 w-full">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input type="text" value={searchQ} onChange={e => setSearchQ(e.target.value)}
                                placeholder="Tìm theo mã đơn, khách hàng, SĐT..."
                                className="w-full pl-11 pr-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-admin-primary-500/20 transition-all" />
                        </div>
                        <div className="w-full md:w-56">
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                                className="w-full px-5 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-admin-primary-500/20 transition-all cursor-pointer">
                                <option value="all">Tất cả trạng thái</option>
                                <option value="CONFIRMED_BY_RECEPTION">Đã xác nhận</option>
                                <option value="PREPARING">Bếp đang nấu</option>
                                <option value="READY_FOR_DELIVERY">Bếp đã xong</option>
                                <option value="READY_AT_COUNTER">Chờ khách lấy</option>
                                <option value="COMPLETED">Đã hoàn thành</option>
                                <option value="CANCELLED">Đã hủy</option>
                            </select>
                        </div>
                    </div>

                    {/* Orders list */}
                    <div className="space-y-4">
                        {loadingOrders && orders.length === 0 && (
                            <div className="bg-white rounded-[2rem] border border-gray-100 py-20 text-center">
                                <div className="w-10 h-10 border-4 border-admin-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                                <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Đang đồng bộ dữ liệu...</p>
                            </div>
                        )}
                        {!loadingOrders && filteredOrders.length === 0 && (
                            <div className="bg-white rounded-[2rem] border border-gray-100 py-20 text-center shadow-inner bg-gray-50/30">
                                <ShoppingBag className="w-16 h-16 mx-auto mb-4 text-gray-200" />
                                <p className="text-gray-800 font-black uppercase tracking-widest text-sm">Không tìm thấy đơn hàng</p>
                                <p className="text-xs text-gray-400 mt-2 font-medium">Hãy thử điều chỉnh bộ lọc hoặc tạo đơn mới</p>
                            </div>
                        )}

                        {filteredOrders.map(order => {
                            const items = (order.orderRounds ?? []).flatMap(r => r.items ?? []);
                            const total = parseFloat(order.pricing?.totalAmount ?? 0);
                            const isSelected = selectedOrder?.id === order.id;
                            const isCancelable = ['CONFIRMED_BY_RECEPTION'].includes(order.orderStatus) && order.paymentStatus !== 'PAID';
                            const isPrintable = ['COMPLETED', 'PAID', 'CLOSED'].includes(order.orderStatus);

                            return (
                                <div key={order.id}
                                    className={`bg-white rounded-[2rem] border transition-all cursor-pointer shadow-sm hover:shadow-xl hover:shadow-gray-200/50 ${isSelected ? 'border-admin-primary-400 ring-4 ring-admin-primary-50' : 'border-gray-100 hover:border-admin-primary-200'}`}
                                    onClick={() => setSelectedOrder(isSelected ? null : order)}>

                                    {/* Order card header */}
                                    <div className="p-4 md:p-5">
                                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-3 flex-wrap mb-2">
                                                    <span className="font-black text-gray-900 tracking-tight">{order.orderCode ?? order.id}</span>
                                                    <StatusBadge status={order.orderStatus} />
                                                    {order.paymentStatus === 'PAID' && (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-green-50 text-green-600 border border-green-100 shadow-sm">
                                                            <Check className="w-3 h-3" /> ĐÃ THANH TOÁN
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-4 text-gray-500 flex-wrap">
                                                    {order.customer?.name && (
                                                        <span className="text-sm font-bold flex items-center gap-2">
                                                            <div className="w-6 h-6 bg-gray-100 rounded-lg flex items-center justify-center"><User className="w-3.5 h-3.5" /></div> {order.customer.name}
                                                        </span>
                                                    )}
                                                    {order.customer?.phone && (
                                                        <span className="text-sm font-bold flex items-center gap-2">
                                                            <div className="w-6 h-6 bg-gray-100 rounded-lg flex items-center justify-center"><Phone className="w-3.5 h-3.5" /></div> {order.customer.phone}
                                                        </span>
                                                    )}
                                                    <span className="text-sm font-medium flex items-center gap-2">
                                                        <Clock className="w-3.5 h-3.5 opacity-40" />
                                                        {order.createdAt ? new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="text-right flex-shrink-0 bg-gray-50 px-4 py-2 rounded-2xl border border-gray-100 group-hover:bg-admin-primary-50 group-hover:border-admin-primary-100 transition-colors">
                                                <p className="text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">TỔNG TIỀN</p>
                                                <p className="font-black text-admin-primary-600 text-xl tracking-tight">{fmt(total)}</p>
                                            </div>
                                        </div>

                                        {/* Items preview */}
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {items.slice(0, 5).map((it, idx) => (
                                                <span key={idx} className="text-[11px] font-black uppercase tracking-wider bg-gray-50 text-gray-600 px-3 py-1.5 rounded-xl border border-gray-100">
                                                    {it.name} <span className="text-admin-primary-400 ml-1">×{it.quantity}</span>
                                                </span>
                                            ))}
                                            {items.length > 5 && (
                                                <span className="text-[11px] font-black uppercase tracking-wider bg-admin-primary-50 text-admin-primary-600 px-3 py-1.5 rounded-xl border border-admin-primary-100">
                                                    +{items.length - 5} MÓN KHÁC
                                                </span>
                                            )}
                                        </div>

                                        {/* Actions */}
                                        <div className="mt-4 flex gap-2 flex-wrap" onClick={e => e.stopPropagation()}>
                                            {(order.paymentStatus !== 'PAID' && order.orderStatus !== 'CANCELLED') && (
                                                <button onClick={async (e) => {
                                                    e.stopPropagation();
                                                    const result = await Swal.fire({
                                                        title: 'Xác nhận thu tiền?',
                                                        text: `Xác nhận đã thu tiền mặt cho đơn ${order.orderCode}?`,
                                                        icon: 'question',
                                                        showCancelButton: true,
                                                        confirmButtonColor: '#14b8a6', // Teal
                                                        cancelButtonColor: '#6b7280',
                                                        confirmButtonText: 'Xác nhận đã thu',
                                                        cancelButtonText: 'Hủy',
                                                        reverseButtons: true,
                                                    });

                                                    if (result.isConfirmed) {
                                                        try {
                                                            await paymentAPI.createPayment({
                                                                orderId: order.id,
                                                                amount: parseFloat(order.pricing?.totalAmount || 0),
                                                                orderAmount: parseFloat(order.pricing?.totalAmount || 0),
                                                                shippingFee: 0,
                                                                method: 'CASH',
                                                                currency: 'VND',
                                                                description: `Thu tiền mặt Takeaway ${order.orderCode}`,
                                                            });
                                                            await orderAPI.markAsPaid(order.id, 'MANUAL_CASH', 'CASH');
                                                            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đã thu tiền thành công!', showConfirmButton: false, timer: 3000 });
                                                            fetchOrders();
                                                        } catch (err) {
                                                            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'Lỗi thu tiền mặt.', showConfirmButton: false, timer: 3500 });
                                                        }
                                                    }
                                                }}
                                                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-teal-200 text-teal-700 text-xs font-black uppercase tracking-wider bg-teal-50 hover:bg-teal-100 transition-all active:scale-95 shadow-sm">
                                                    <Banknote className="w-4 h-4" /> THU TIỀN MẶT
                                                </button>
                                            )}

                                            {order.refundDetails?.refundStatus === 'PENDING' && (
                                                <button onClick={async (e) => {
                                                    e.stopPropagation();
                                                    const result = await Swal.fire({
                                                        title: 'Xác nhận hoàn tiền?',
                                                        text: `Xác nhận đã hoàn tiền mặt cho khách (Đơn ${order.orderCode})?`,
                                                        icon: 'warning',
                                                        showCancelButton: true,
                                                        confirmButtonColor: '#8b5cf6', // Purple
                                                        cancelButtonColor: '#6b7280',
                                                        confirmButtonText: 'Đã hoàn tiền',
                                                        cancelButtonText: 'Hủy',
                                                        reverseButtons: true,
                                                    });

                                                    if (result.isConfirmed) {
                                                        try {
                                                            await orderAPI.refundOrder(order.id, 'Hoàn tiền mặt tại quầy');
                                                            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Xác nhận hoàn tiền thành công!', showConfirmButton: false, timer: 3000 });
                                                            fetchOrders();
                                                        } catch (err) {
                                                            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'Lỗi khi hoàn tiền.', showConfirmButton: false, timer: 3500 });
                                                        }
                                                    }
                                                }}
                                                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-purple-200 text-purple-700 text-xs font-black uppercase tracking-wider bg-purple-50 hover:bg-purple-100 transition-all active:scale-95 shadow-sm">
                                                    <Banknote className="w-4 h-4" /> HOÀN TIỀN KHÁCH
                                                </button>
                                            )}

                                            {order.orderStatus === 'READY_AT_COUNTER' && (
                                                <button onClick={() => handleCompleteOrder(order)}
                                                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-green-200 text-green-700 text-xs font-black uppercase tracking-wider bg-green-50 hover:bg-green-100 transition-all active:scale-95 shadow-sm">
                                                    <CheckCircle2 className="w-4 h-4" /> GIAO MÓN XONG
                                                </button>
                                            )}
                                            {isCancelable && (
                                                <button onClick={async (e) => {
                                                    e.stopPropagation();
                                                    const result = await Swal.fire({
                                                        title: 'Hủy đơn hàng?',
                                                        text: `Bạn có chắc chắn muốn hủy đơn takeaway ${order.orderCode}? Thao tác này không thể hoàn tác!`,
                                                        icon: 'warning',
                                                        showCancelButton: true,
                                                        confirmButtonColor: '#ef4444',
                                                        cancelButtonColor: '#6b7280',
                                                        confirmButtonText: 'Xác nhận hủy',
                                                        cancelButtonText: 'Đóng',
                                                        reverseButtons: true,
                                                    });

                                                    if (result.isConfirmed) {
                                                        handleCancel(order);
                                                    }
                                                }}
                                                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-100 text-red-600 text-xs font-black uppercase tracking-wider bg-red-50 hover:bg-red-100 transition-all active:scale-95 shadow-sm">
                                                    <XCircle className="w-4 h-4" /> HỦY ĐƠN
                                                </button>
                                            )}
                                            {isPrintable && (
                                                <button onClick={() => handlePrintInvoice(order)}
                                                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-black uppercase tracking-wider bg-white hover:bg-gray-50 transition-all active:scale-95 shadow-sm">
                                                    <Printer className="w-4 h-4 text-gray-400" /> IN HÓA ĐƠN
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Expanded detail */}
                                    {isSelected && (
                                        <div className="border-t border-gray-100 px-5 pb-5 pt-4 bg-gray-50/50 animate-fadeIn">
                                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                                                <Receipt className="w-4 h-4" /> CHI TIẾT ĐƠN HÀNG
                                            </h4>
                                            <div className="space-y-1.5 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                                                {items.map((it, idx) => (
                                                    <div key={idx} className="flex justify-between items-center text-sm">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center text-gray-400 font-black text-[10px]">{it.quantity}x</div>
                                                            <span className="text-gray-800 font-bold">{it.name}</span>
                                                        </div>
                                                        <span className="text-gray-900 font-black tracking-tight">{fmt((it.unitPrice ?? 0) * it.quantity)}</span>
                                                    </div>
                                                ))}
                                                <div className="mt-2 pt-2 border-t border-gray-100 space-y-1">
                                                    <div className="flex justify-between text-[11px] font-bold text-gray-400">
                                                        <span className="uppercase tracking-widest text-[9px]">TẠM TÍNH</span>
                                                        <span>{fmt(order.pricing?.subtotal)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-[11px] font-bold text-admin-primary-600">
                                                        <span className="uppercase tracking-widest text-[9px]">THUẾ VAT (10%)</span>
                                                        <span>{fmt(order.pricing?.taxFee)}</span>
                                                    </div>
                                                    <div className="flex justify-between items-center pt-1.5">
                                                        <span className="text-xs font-black text-gray-900 uppercase tracking-widest">TỔNG CỘNG</span>
                                                        <span className="text-lg font-black text-admin-primary-600 tracking-tight">{fmt(total)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            {order.note && (
                                                <div className="mt-4 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
                                                    <StickyNote className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                                    <p className="text-xs text-amber-700 font-medium leading-relaxed font-bold"><span className="font-black uppercase text-[10px] tracking-wider block mb-1">Ghi chú:</span> {order.note}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TakeawayOrderPage;

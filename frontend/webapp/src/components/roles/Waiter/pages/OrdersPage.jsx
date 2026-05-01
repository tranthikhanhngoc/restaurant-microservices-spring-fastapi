import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import {
    FaUtensils, FaCheckCircle, FaClock, FaCreditCard, FaFire, FaSync, FaFilter,
    FaShoppingBag, FaMotorcycle, FaConciergeBell,
} from 'react-icons/fa';
import { MdTableRestaurant, MdDeliveryDining } from 'react-icons/md';
import { HiArrowRight } from 'react-icons/hi';
import { orderAPI } from '../../../../services/orderAPI';
import tableAPI from '../../../../services/tableAPI';
import { useNotifications } from '../../../../hooks/useNotifications';
import { toast } from '../../../../utils/toast';

const fmt = (n) => n?.toLocaleString('vi-VN') + '₫';

// ─── Hằng số loại đơn ─────────────────────────────────────────────────────────
const ORDER_TYPE = {
    DINE_IN: {
        label: 'Tại bàn',
        badge: 'bg-blue-100 text-blue-700 border-blue-200',
        icon: MdTableRestaurant,
        serveText: '🍽️ Lấy món ra bàn',
        completeText: '✓ Đã đặt lên bàn',
    },
    DELIVERY: {
        label: 'Giao hàng',
        badge: 'bg-orange-100 text-orange-700 border-orange-200',
        icon: MdDeliveryDining,
        serveText: '🚶 Mang ra quầy',
        completeText: '✓ Đã để tại quầy',
    },
    TAKEAWAY: {
        label: 'Mang đi',
        badge: 'bg-purple-100 text-purple-700 border-purple-200',
        icon: FaShoppingBag,
        serveText: '🚶 Mang ra quầy',
        completeText: '✓ Đã để tại quầy',
    },
};

// ─── Round status config ──────────────────────────────────────────────────────
const ROUND_STATUS = {
    PENDING: { label: 'Chờ xác nhận', dot: 'bg-amber-400', text: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
    CONFIRMED: { label: 'Đã xác nhận', dot: 'bg-admin-primary-400', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    COOKING: { label: 'Đang nấu', dot: 'bg-orange-400', text: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
    READY: { label: 'Sẵn sàng lấy', dot: 'bg-green-400', text: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    SERVING: { label: 'Đang mang', dot: 'bg-admin-primary-400', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    COMPLETED: { label: 'Hoàn thành', dot: 'bg-gray-300', text: 'text-gray-500', bg: 'bg-gray-50 border-gray-200' },
};

const ORDER_STATUS = {
    OPENING: { label: 'Đang phục vụ', dot: 'bg-admin-primary-400', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    PAYMENT_WAITING: { label: 'Chờ thanh toán', dot: 'bg-admin-primary-500', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    PAID: { label: 'Đã thanh toán', dot: 'bg-green-400', text: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    // Online order statuses
    PREPARING: { label: 'Bếp đang nấu', dot: 'bg-orange-400', text: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
    READY_FOR_DELIVERY: { label: 'Nấu xong', dot: 'bg-green-400', text: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    READY_AT_COUNTER: { label: 'Đã tại quầy', dot: 'bg-teal-400', text: 'text-teal-700', bg: 'bg-teal-50 border-teal-200' },
};

const ITEM_STATUS_CONFIG = {
    PENDING_CONFIRM: { label: 'Chờ XN', color: 'text-amber-500 bg-amber-50 border-amber-200' },
    COOKING: { label: 'Đang nấu', color: 'text-orange-500 bg-orange-50 border-orange-200' },
    READY: { label: 'Sẵn sàng', color: 'text-green-600 bg-green-50 border-green-200' },
    SERVED: { label: 'Đã phục vụ', color: 'text-admin-primary-600 bg-admin-primary-50 border-admin-primary-200' },
};

const StatusChip = ({ status, isRound = false }) => {
    const cfg = (isRound ? ROUND_STATUS : ORDER_STATUS)[status] || ROUND_STATUS.PENDING;
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
};

/**
 * Badge hiển thị loại đơn (Tại bàn / Giao hàng / Mang đi)
 */
const OrderTypeBadge = ({ orderType }) => {
    const cfg = ORDER_TYPE[orderType] || ORDER_TYPE.DINE_IN;
    const Icon = cfg.icon;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badge}`}>
            <Icon className="w-2.5 h-2.5" />
            {cfg.label}
        </span>
    );
};

// ─── Bộ lọc: thêm "Cần mang ra" cho online/takeaway ──────────────────────────
const FILTERS = ['Tất cả', 'Chờ xác nhận', 'Đã xác nhận', 'Đang nấu', 'Cần mang ra', 'Đang phục vụ', 'Hoàn thành'];
const FILTER_ROUND_STATUS = {
    'Chờ xác nhận': 'PENDING',
    'Đã xác nhận': 'CONFIRMED',
    'Đang nấu': 'COOKING',
    'Cần mang ra': 'READY',            // round READY = cần Waiter lấy (dùng chung key)
    'Đang phục vụ': 'SERVING',
    'Hoàn thành': 'COMPLETED',
    'Chờ thanh toán': 'PAYMENT_WAITING',
};

// Các OrderStatus backend của đơn online cần hiện trước Waiter
const ONLINE_VISIBLE_STATUSES = ['PREPARING', 'READY_FOR_DELIVERY'];

const OrdersPage = () => {
    const [filter, setFilter] = useState('Tất cả');
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const lastNotifId = React.useRef(null);

    const { user, isSignedIn } = useUser();
    const { notifications } = useNotifications(user, isSignedIn);
    const staffId = user?.id || 'unknown-waiter';
    const staffName = user?.fullName || user?.firstName || '';

    /**
     * Lấy đơn hàng:
     *  - Dine-in đang mở (OPENING) + chờ thanh toán (PAYMENT_WAITING)
     *  - Online/Takeaway đang ở trạng thái Bếp nấu / Nấu xong (chờ Waiter mang ra quầy)
     */
    const fetchOrders = useCallback(async () => {
        try {
            const [openRes, payRes, tableRes, deliveryRes, takeawayRes] = await Promise.allSettled([
                orderAPI.getDineInActiveOrders(),
                orderAPI.getPaymentWaitingOrders(),
                tableAPI.tables.getAll(),
                // Lấy đơn DELIVERY đang trong quá trình nấu/nấu xong
                orderAPI.getOrdersByStatus('PREPARING'),
                orderAPI.getOrdersByStatus('READY_FOR_DELIVERY'),
            ]);

            const open      = openRes.status      === 'fulfilled' ? (openRes.value?.data      ?? openRes.value      ?? []) : [];
            const pay       = payRes.status        === 'fulfilled' ? (payRes.value?.data        ?? payRes.value        ?? []) : [];
            const tableData = tableRes.status      === 'fulfilled' ? (tableRes.value?.data     || tableRes.value     || []) : [];
            const delivery  = deliveryRes.status   === 'fulfilled' ? (deliveryRes.value?.data  ?? deliveryRes.value  ?? []) : [];
            const readyRaw  = takeawayRes.status  === 'fulfilled' ? (takeawayRes.value?.data  ?? takeawayRes.value  ?? []) : [];

            // Bảng tra cứu tên bàn theo id
            const tableMap = {};
            tableData.forEach(t => { tableMap[t.id] = t.name || `T-${t.id}`; });

            // Đơn Dine-in - bổ sung tableCode
            const dineInOrders = [...(Array.isArray(open) ? open : []), ...(Array.isArray(pay) ? pay : [])];
            dineInOrders.forEach(o => {
                if (o.restaurantDetails?.tableId) {
                    o.restaurantDetails.tableCode = tableMap[o.restaurantDetails.tableId] || o.restaurantDetails.tableId.substring(0, 6).toUpperCase();
                }
            });

            // Đơn Online/Takeaway cần Waiter mang ra quầy
            // Lọc đúng type (DELIVERY hoặc TAKEAWAY) và lọc bỏ trùng
            const onlineOrders = [...(Array.isArray(delivery) ? delivery : []), ...(Array.isArray(readyRaw) ? readyRaw : [])]
                .filter(o => o.orderType === 'DELIVERY' || o.orderType === 'TAKEAWAY');

            // Loại bỏ trùng id
            const seen = new Set();
            const uniqueOnline = onlineOrders.filter(o => {
                if (seen.has(o.id)) return false;
                seen.add(o.id);
                return true;
            });

            setOrders([...dineInOrders, ...uniqueOnline]);
        } catch (err) {
            console.error('Failed to fetch orders:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 30000); // Polling 30s
        return () => clearInterval(interval);
    }, [fetchOrders]);

    // WebSocket Update
    useEffect(() => {
        if (notifications.length > 0) {
            const latest = notifications[0];
            const triggerTypes = ['PENDING_ROUND', 'ORDER_READY', 'PAYMENT_WAITING', 'ORDER_CREATED', 'ORDER_PAID', 'ORDER_CANCELLED'];
            
            if (triggerTypes.includes(latest.type) && latest.id !== lastNotifId.current) {
                lastNotifId.current = latest.id;
                console.log(`🚀 Waiter OrdersPage update triggered by WebSocket: ${latest.type}`);
                fetchOrders();
                toast.info(`🔔 ${latest.title}: ${latest.message}`);
            }
        }
    }, [notifications, fetchOrders]);

    /**
     * Flatten orders thành danh sách rows để render:
     *  - Dine-in: mỗi lượt (round) là 1 row
     *  - Online/Takeaway: mỗi lượt (round) là 1 row, lấy orders theo trạng thái online
     */
    const flatRows = orders.flatMap(order => {
        const isOnline = order.orderType === 'DELIVERY' || order.orderType === 'TAKEAWAY';

        if (isOnline) {
            // Hiển thị lượt của đơn online đang ở trạng thái nấu/nấu xong
            if (ONLINE_VISIBLE_STATUSES.includes(order.orderStatus) && order.orderRounds?.length) {
                // Lấy lượt đang active (không cancelled/completed)
                const activeRounds = order.orderRounds.filter(r =>
                    ['CONFIRMED', 'COOKING', 'READY', 'SERVING'].includes(r.status)
                );
                if (activeRounds.length > 0) {
                    return activeRounds.map(round => ({ order, round, roundStatus: round.status }));
                }
                // Nếu không có rounds active cụ thể, hiển thị là order-level row
                return [{ order, round: null, roundStatus: order.orderStatus }];
            }
            return []; // Không hiển thị nếu trạng thái chưa đến lượt nấu
        }

        // Dine-in: hiển thị tất cả rounds
        if (order.orderRounds?.length) {
            return order.orderRounds.map(round => ({ order, round, roundStatus: round.status }));
        }
        return [{ order, round: null, roundStatus: order.orderStatus }];
    });

    /**
     * Logic lọc:
     *  - "Cần mang ra": lấy round READY (dine-in) + đơn online READY_FOR_DELIVERY
     */
    const filtered = filter === 'Tất cả'
        ? flatRows
        : flatRows.filter(r => {
            const targetStatus = FILTER_ROUND_STATUS[filter];
            if (!targetStatus) return true;
            if (filter === 'Cần mang ra') {
                // Round READY (Dine-in) hoặc đơn Online ở READY_FOR_DELIVERY
                return r.roundStatus === 'READY' || r.order.orderStatus === 'READY_FOR_DELIVERY';
            }
            return r.roundStatus === targetStatus || r.order.orderStatus === targetStatus;
        });

    // ── Actions ──────────────────────────────────────────────────────────────

    /** Phục vụ xác nhận lượt: PENDING → CONFIRMED */
    const handleConfirmRound = async (orderId, roundId) => {
        const key = `${orderId}-${roundId}`;
        setActionLoading(key);
        try {
            await orderAPI.confirmRoundByServer(orderId, roundId, staffId, staffName);
            toast.success('Đã xác nhận lượt gọi món!');
            await fetchOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi xác nhận lượt.');
        } finally {
            setActionLoading(null);
        }
    };

    /**
     * Phục vụ bắt đầu lấy/mang món: READY → SERVING
     * - Dine-in: "Lấy món ra bàn"
     * - Online/Takeaway: "Mang ra quầy"
     */
    const handleServeRound = async (orderId, roundId) => {
        const key = `${orderId}-${roundId}-serve`;
        setActionLoading(key);
        try {
            await orderAPI.updateRoundStatus(orderId, roundId, 'SERVING', staffId, staffName);
            // Backend sẽ tự cập nhật Order status → READY_AT_COUNTER nếu là DELIVERY/TAKEAWAY
            toast.success('Đang mang món...');
            await fetchOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi cập nhật trạng thái.');
        } finally {
            setActionLoading(null);
        }
    };

    /**
     * Phục vụ hoàn tất: SERVING → COMPLETED
     * - Dine-in: "Đã đặt lên bàn"
     * - Online/Takeaway: "Đã để tại quầy" → trigger READY_AT_COUNTER trên backend
     */
    const handleCompleteRound = async (orderId, roundId) => {
        const key = `${orderId}-${roundId}-complete`;
        setActionLoading(key);
        try {
            await orderAPI.updateRoundStatus(orderId, roundId, 'COMPLETED', staffId, staffName);
            toast.success('Hoàn thành!');
            await fetchOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi hoàn tất lượt.');
        } finally {
            setActionLoading(null);
        }
    };

    /** Phục vụ yêu cầu thanh toán: OPENING → PAYMENT_WAITING */
    const handleRequestPayment = async (orderId) => {
        setActionLoading(orderId);
        try {
            await orderAPI.requestPayment(orderId);
            toast.success('Đã gửi yêu cầu thanh toán đến lễ tân!');
            await fetchOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Lỗi khi yêu cầu thanh toán.');
        } finally {
            setActionLoading(null);
        }
    };

    const countByFilter = (f) => {
        if (f === 'Tất cả') return flatRows.length;
        if (f === 'Cần mang ra') {
            return flatRows.filter(r =>
                r.roundStatus === 'READY' || r.order.orderStatus === 'READY_FOR_DELIVERY'
            ).length;
        }
        const s = FILTER_ROUND_STATUS[f];
        return flatRows.filter(r => r.roundStatus === s || r.order.orderStatus === s).length;
    };

    // Đếm riêng đơn online cần mang ra để hiển thị badge alert
    const onlinePendingCount = flatRows.filter(r =>
        (r.order.orderType === 'DELIVERY' || r.order.orderType === 'TAKEAWAY') &&
        r.order.orderStatus === 'READY_FOR_DELIVERY'
    ).length;

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Quản lý Phục vụ</h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Theo dõi và xử lý tất cả lượt gọi món — tại bàn, mang đi và giao hàng.
                    </p>
                </div>
                <button onClick={fetchOrders} disabled={loading}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50">
                    <FaSync className={loading ? 'animate-spin text-admin-primary-400' : 'text-gray-400'} />
                    {loading ? 'Đang tải...' : 'Làm mới'}
                </button>
            </div>

            {/* Banner cảnh báo khi có đơn online cần mang ra quầy */}
            {onlinePendingCount > 0 && (
                <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl shadow-md text-white">
                    <span className="text-2xl animate-bounce">🔔</span>
                    <div className="flex-1">
                        <p className="font-bold text-sm">
                            Có {onlinePendingCount} đơn Online/Takeaway đã nấu xong — cần mang ra quầy lễ tân!
                        </p>
                        <p className="text-green-100 text-xs mt-0.5">
                            Lễ tân đang chờ. Hãy lấy món từ bếp và mang ra ngay.
                        </p>
                    </div>
                    <button
                        onClick={() => setFilter('Cần mang ra')}
                        className="flex-shrink-0 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-semibold transition-colors">
                        Xem ngay →
                    </button>
                </div>
            )}

            {/* Filters */}
            <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                    <FaFilter className="text-gray-400" /> Lọc:
                </span>
                {FILTERS.map(f => {
                    const count = countByFilter(f);
                    const isUrgent = f === 'Cần mang ra' && count > 0;
                    return (
                        <button key={f} onClick={() => setFilter(f)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${filter === f
                                ? isUrgent
                                    ? 'border border-green-300 bg-green-50 text-green-700 hover:bg-green-100'
                                    : 'border border-admin-primary-200 bg-admin-primary-50 text-admin-primary-700 hover:bg-admin-primary-100'
                                : isUrgent
                                    ? 'border border-green-200 text-green-700 hover:bg-green-50 bg-white'
                                    : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}>
                            {f}
                            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full leading-none ${filter === f
                                ? isUrgent ? 'bg-green-200 text-green-800' : 'bg-admin-primary-200 text-admin-primary-800'
                                : isUrgent ? 'bg-green-100 text-green-700 animate-pulse' : 'bg-gray-100 text-gray-500'
                            }`}>
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Orders list */}
            <div className="space-y-4">
                {loading ? (
                    <div className="py-16 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <FaSync className="mx-auto text-3xl text-admin-primary-200 animate-spin mb-3" />
                        <p className="text-sm text-gray-500">Đang tải lượt gọi món...</p>
                    </div>
                ) : filtered.map((row) => {
                    const { order, round, roundStatus } = row;
                    const isOnline = order.orderType === 'DELIVERY' || order.orderType === 'TAKEAWAY';
                    const typeCfg  = ORDER_TYPE[order.orderType] || ORDER_TYPE.DINE_IN;

                    // Đơn online nấu xong chưa mang ra = URGENT
                    const isReadyToServe = roundStatus === 'READY' || order.orderStatus === 'READY_FOR_DELIVERY';
                    const isUrgent = isReadyToServe || order.orderStatus === 'PAYMENT_WAITING';

                    const tableId = order.restaurantDetails?.tableCode || order.restaurantDetails?.tableId;
                    const roundId = round?.roundId;
                    const actKey  = round ? `${order.id}-${roundId}` : order.id;

                    // Label hiển thị danh tính đơn
                    const orderLabel = isOnline
                        ? (order.orderType === 'DELIVERY' ? 'Giao hàng' : 'Mang đi')
                        : (tableId ? `Bàn ${tableId}` : 'Tại bàn');

                    return (
                        <div key={`${order.id}-${roundId ?? 'order'}`}
                            className={`bg-white rounded-2xl shadow-sm border-2 transition-all ${
                                isReadyToServe && isOnline
                                    ? 'border-green-300 ring-1 ring-green-200'
                                    : isUrgent
                                        ? 'border-admin-primary-200'
                                        : 'border-gray-100'
                            }`}>
                            {/* Card header */}
                            <div className="flex items-start justify-between p-5 pb-3">
                                <div className="flex items-center gap-3">
                                    {/* Avatar icon */}
                                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-lg ${
                                        isReadyToServe && isOnline
                                            ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white'
                                            : isUrgent
                                                ? 'bg-admin-primary-500 text-white'
                                                : 'bg-gray-100 text-gray-700'
                                    }`}>
                                        {isOnline
                                            ? (order.orderType === 'DELIVERY' ? '🛵' : '🛍️')
                                            : (tableId ?? '?')}
                                    </div>

                                    <div>
                                        {/* Tên và round */}
                                        <p className="font-bold text-gray-900 flex items-center gap-2 flex-wrap">
                                            {orderLabel}
                                            {roundId !== undefined && roundId !== null && (
                                                <span className="text-gray-400 font-normal text-sm">• Lượt {roundId}</span>
                                            )}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            Mã {order.orderCode} · {order.createdAt
                                                ? new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                                                : '—'}
                                        </p>
                                        {/* Badge loại đơn */}
                                        <div className="mt-1">
                                            <OrderTypeBadge orderType={order.orderType} />
                                        </div>
                                    </div>
                                </div>

                                {/* Trạng thái */}
                                <div className="flex flex-col items-end gap-1.5">
                                    {round
                                        ? <StatusChip status={roundStatus} isRound />
                                        : <StatusChip status={order.orderStatus} />
                                    }
                                    {/* Label cảnh báo mang ra quầy */}
                                    {isOnline && order.orderStatus === 'READY_FOR_DELIVERY' && (
                                        <span className="text-[10px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full border border-green-200 animate-pulse">
                                            ⚡ Cần mang ra quầy
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Items list */}
                            {round && round.items && (
                                <div className="mx-5 overflow-hidden rounded-xl border border-gray-100 mb-4">
                                    {round.items.map((item) => {
                                        const iStat = ITEM_STATUS_CONFIG[item.itemStatus] || { label: item.itemStatus, color: 'text-gray-500 bg-gray-50 border-gray-200' };
                                        return (
                                            <div key={item.menuItemId}
                                                className="flex items-center gap-3 px-4 py-3 text-sm border-b border-gray-50 last:border-b-0">
                                                <span className="font-bold flex-shrink-0 text-admin-primary-500">{item.quantity}×</span>
                                                <span className="flex-1 text-gray-800">{item.name}</span>
                                                {item.note && <span className="text-xs text-gray-400 italic truncate max-w-[100px]">{item.note}</span>}
                                                <span className={`text-[10px] font-medium whitespace-nowrap px-1.5 py-0.5 rounded border ${iStat.color}`}>
                                                    {iStat.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Nếu là đơn online không có round cụ thể, hiện gợi ý */}
                            {isOnline && !round && order.orderStatus === 'READY_FOR_DELIVERY' && (
                                <div className="mx-5 mb-4 px-4 py-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-800">
                                    <p className="font-medium">✅ Bếp đã hoàn thành tất cả món.</p>
                                    <p className="text-xs text-green-600 mt-0.5">
                                        Hãy vào bếp lấy đơn <strong>#{order.orderCode}</strong> và mang ra quầy lễ tân để đóng gói giao shipper.
                                    </p>
                                </div>
                            )}

                            {/* Footer actions */}
                            <div className="flex items-center justify-between px-5 pb-4">
                                <p className="font-bold text-gray-900">
                                    {order.pricing?.totalAmount ? fmt(order.pricing.totalAmount) : '—'}
                                </p>
                                <div className="flex items-center gap-2 flex-wrap justify-end">

                                    {/* PENDING → CONFIRMED (Phục vụ xác nhận lượt) */}
                                    {roundStatus === 'PENDING' && round && (
                                        <button onClick={() => handleConfirmRound(order.id, roundId)}
                                            disabled={actionLoading === actKey}
                                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-xs font-bold shadow-sm hover:shadow-md hover:opacity-95 transition-all disabled:opacity-50">
                                            {actionLoading === actKey ? 'Đang xử lý...' : '✓ Xác nhận lượt'}
                                        </button>
                                    )}

                                    {/* READY → SERVING — text thay đổi theo loại đơn */}
                                    {(roundStatus === 'READY' || (isOnline && order.orderStatus === 'READY_FOR_DELIVERY')) && round && (
                                        <button onClick={() => handleServeRound(order.id, roundId)}
                                            disabled={actionLoading === `${actKey}-serve`}
                                            className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:shadow-md hover:opacity-95 transition-all disabled:opacity-50 ${
                                                isOnline
                                                    ? 'bg-gradient-to-r from-green-500 to-emerald-600'
                                                    : 'bg-gradient-to-r from-blue-500 to-blue-600'
                                            }`}>
                                            {actionLoading === `${actKey}-serve`
                                                ? 'Đang xử lý...'
                                                : typeCfg.serveText}
                                        </button>
                                    )}

                                    {/* SERVING → COMPLETED — text thay đổi theo loại đơn */}
                                    {roundStatus === 'SERVING' && round && (
                                        <button onClick={() => handleCompleteRound(order.id, roundId)}
                                            disabled={actionLoading === `${actKey}-complete`}
                                            className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-sm hover:shadow-md hover:opacity-95 transition-all disabled:opacity-50 ${
                                                isOnline
                                                    ? 'bg-gradient-to-r from-teal-500 to-teal-600'
                                                    : 'bg-gradient-to-r from-admin-primary-500 to-admin-secondary-600'
                                            }`}>
                                            {actionLoading === `${actKey}-complete`
                                                ? 'Đang xử lý...'
                                                : typeCfg.completeText}
                                        </button>
                                    )}

                                    {/* OPENING → PAYMENT_WAITING (chỉ dine-in) */}
                                    {order.orderStatus === 'OPENING' && !isOnline && !round && (
                                        <button onClick={() => handleRequestPayment(order.id)}
                                            disabled={actionLoading === order.id}
                                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-xs font-bold shadow-sm hover:shadow-md hover:opacity-95 transition-all disabled:opacity-50">
                                            <FaCreditCard className="inline w-3 h-3 mr-1" />
                                            {actionLoading === order.id ? 'Đang xử lý...' : 'Yêu cầu thanh toán'}
                                        </button>
                                    )}

                                    {order.orderStatus === 'PAYMENT_WAITING' && !isOnline && (
                                        <span className="px-4 py-2 rounded-xl bg-admin-primary-100 text-admin-primary-700 text-xs font-bold border border-admin-primary-200">
                                            <FaClock className="inline w-3 h-3 mr-1" /> Chờ lễ tân xác nhận
                                        </span>
                                    )}

                                    <button className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-all">
                                        Chi tiết <HiArrowRight className="inline" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {!loading && filtered.length === 0 && (
                    <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-gray-200 shadow-sm">
                        <FaUtensils className="mx-auto text-4xl text-gray-200 mb-3" />
                        <p className="text-sm text-gray-500">
                            {filter === 'Cần mang ra'
                                ? 'Không có đơn nào đang chờ mang ra.'
                                : 'Không có lượt gọi món nào.'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OrdersPage;

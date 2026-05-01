import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import {
    FaUtensils, FaCheckCircle, FaClock, FaCreditCard, FaFire,
} from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';
import { HiArrowRight, HiRefresh } from 'react-icons/hi';
import { orderAPI } from '../../../../services/orderAPI';
import tableAPI from '../../../../services/tableAPI';
import { useNotifications } from '../../../../hooks/useNotifications';
import { toast } from '../../../../utils/toast';

// ─── Format tiền ───────────────────────────────────────────────────────────────
const fmt = (n) => n?.toLocaleString('vi-VN') + '₫';

// ─── Trạng thái chip ──────────────────────────────────────────────────────────
const statusConfig = {
    // RoundStatus
    PENDING: { label: 'CHỜ DUYỆT', dot: 'bg-amber-400', text: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
    CONFIRMED: { label: 'ĐÃ XÁC NHẬN', dot: 'bg-blue-400', text: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
    COOKING: { label: 'ĐANG NẤU', dot: 'bg-orange-400', text: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
    READY: { label: 'SẴN SÀNG', dot: 'bg-green-400', text: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    SERVING: { label: 'ĐANG PHỤC VỤ', dot: 'bg-admin-primary-400', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    COMPLETED: { label: 'HOÀN THÀNH', dot: 'bg-gray-400', text: 'text-gray-700', bg: 'bg-gray-50 border-gray-200' },
    // OrderStatus
    OPENING: { label: 'ĐANG PHỤC VỤ', dot: 'bg-admin-primary-400', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    PAYMENT_WAITING: { label: 'CHỜ THANH TOÁN', dot: 'bg-admin-primary-500', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-200' },
    PAID: { label: 'ĐÃ THANH TOÁN', dot: 'bg-green-400', text: 'text-green-700', bg: 'bg-green-50 border-green-200' },
};

const StatusChip = ({ status }) => {
    const cfg = statusConfig[status] || { label: status, dot: 'bg-gray-400', text: 'text-gray-700', bg: 'bg-gray-50 border-gray-200' };
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
};

// ─── Stats Card ───────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, sub, color, bg, border }) => (
    <div className={`bg-white rounded-2xl shadow-sm border ${border || 'border-gray-100'} p-3 sm:p-5`}>
        <div className="flex items-start justify-between">
            <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium leading-tight truncate">{label}</p>
                <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${color}`}>{value}</p>
                {sub && <p className="text-[10px] sm:text-xs text-gray-400 mt-1 truncate">{sub}</p>}
            </div>
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-base sm:text-lg ${color} ${bg} flex-shrink-0 ml-2`}>
                {icon}
            </div>
        </div>
    </div>
);

// ─── Timer display ─────────────────────────────────────────────────────────────
const ElapsedBadge = ({ elapsed }) => (
    <div className="flex items-center gap-1 text-gray-500 text-xs font-mono">
        <FaClock className="text-gray-400 w-3 h-3" />
        {elapsed}
    </div>
);

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const getElapsedMinutes = (dateString) => {
    if (!dateString) return 0;
    const diff = Math.floor((new Date() - new Date(dateString)) / 60000);
    return Math.max(0, diff);
};

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const DashboardPage = () => {
    const { user } = useUser();
    const staffId = user?.id || 'unknown-waiter';
    const staffName = user?.fullName || user?.firstName || '';
    const [pickups, setPickups] = useState([]);
    const [activeTables, setActiveTables] = useState([]);
    const [payments, setPayments] = useState([]);
    const [stats, setStats] = useState({ openOrders: 0, kitchenCooking: 0, readyToServe: 0, paymentsPending: 0, avgWaitMin: 0 });
    const [unreadAlerts, setUnreadAlerts] = useState([]);
    const lastNotifId = React.useRef(null);
    const { notifications } = useNotifications(user, user !== null);

    const fetchData = useCallback(async () => {
        try {
            const [tables, activeData] = await Promise.all([
                tableAPI.tables.getAggregatedStatus(),
                orderAPI.getDineInActiveOrders()
            ]);

            let paymentData = activeData.filter(o => o.orderStatus === 'PAYMENT_WAITING' || o.orderStatus === 'PAID');

            setPayments(paymentData.map(p => ({
                id: p.id,
                shortCode: p.orderCode || p.id.substring(0, 6).toUpperCase(),
                total: p.totalAmount || 0
            })));

            const tableMap = {};
            // Assuming tables structure from getAggregatedStatus
            (tables || []).forEach(t => { tableMap[t.id] = t.name || `T-${t.id}`; });
            const getTableName = (tId) => tableMap[tId] || (tId ? tId.substring(0, 6).toUpperCase() : '?');

            const activeTablesList = activeData
                .filter(o => o.orderStatus !== 'CLOSED' && o.orderStatus !== 'PAID')
                .map(o => {
                    const sortedRounds = (o.orderRounds || []).sort((a, b) => b.roundId - a.roundId);
                    const latestRound = sortedRounds[0];
                    const pendingRound = (o.orderRounds || []).find(r => r.status === 'PENDING');
                    const elapsedMin = getElapsedMinutes(o.createdAt);
                    return {
                        id: o.id,
                        orderId: o.id,
                        tableNumber: getTableName(o.restaurantDetails?.tableId),
                        guests: 2,
                        orderStatus: o.orderStatus,
                        turnStatus: latestRound?.status || o.orderStatus,
                        pendingRoundId: pendingRound?.roundId ?? null,
                        elapsed: `${elapsedMin}m`,
                        actionRequired: o.orderStatus === 'PAYMENT_WAITING' || 
                                         latestRound?.status === 'READY' ||
                                         latestRound?.status === 'PENDING',
                        latestRound: latestRound,
                        total: o.totalAmount
                    };
                });
            setActiveTables(activeTablesList);

            const pickupsList = [];
            let cooking = 0, ready = 0, totalWait = 0, waitCount = 0;

            activeData.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        if (r.status === 'READY') {
                            ready++;
                            const minAgo = getElapsedMinutes(r.updatedAt || r.createdAt);
                            pickupsList.push({
                                id: `${o.id}-${r.roundId}`,
                                orderId: o.id,
                                roundId: r.roundId,
                                tableNumber: getTableName(o.restaurantDetails?.tableId),
                                tableLabel: `Lượt ${r.roundId}`,
                                priority: minAgo > 5,
                                readyAgo: `${minAgo}m`,
                                items: (r.items || []).map(i => `${i.quantity}x ${i.name}`)
                            });
                        } else if (r.status === 'COOKING') {
                            cooking++;
                            const minAgo = getElapsedMinutes(r.createdAt);
                            totalWait += minAgo;
                            waitCount++;
                        }
                    });
                }
            });
            setPickups(pickupsList);

            setStats({
                openOrders: activeData.filter(o => o.orderStatus === 'OPENING' || o.orderStatus === 'CONFIRMED_BY_RECEPTION').length,
                kitchenCooking: cooking,
                readyToServe: ready,
                paymentsPending: paymentData.length,
                avgWaitMin: waitCount > 0 ? Math.round(totalWait / waitCount) : 0
            });

            // Generate alerts based on data
            const alerts = [];
            paymentData.forEach(p => {
                const minAgo = getElapsedMinutes(p.updatedAt || p.createdAt);
                alerts.push({
                    id: `pay-${p.id}`,
                    type: 'warning',
                    title: 'Yêu cầu thanh toán',
                    message: `Bàn ${getTableName(p.restaurantDetails?.tableId)}: Cần thanh toán (${(p.totalAmount || 0).toLocaleString('vi-VN')}đ).`,
                });
            });

            activeData.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        if (r.status === 'READY') {
                            alerts.push({
                                id: `ready-${o.id}-${r.roundId}`,
                                type: 'success',
                                title: 'Món đã sẵn sàng',
                                message: `Bàn ${getTableName(o.restaurantDetails?.tableId)}: Lượt ${r.roundId} cần mang ra.`,
                            });
                        } else if (r.status === 'COOKING') {
                            const cookAgo = getElapsedMinutes(r.createdAt);
                            if (cookAgo > 15) {
                                alerts.push({
                                    id: `delay-${o.id}-${r.roundId}`,
                                    type: 'warning',
                                    title: 'Cảnh báo chậm trễ',
                                    message: `Bàn ${getTableName(o.restaurantDetails?.tableId)}: Lượt ${r.roundId} chờ >15p.`,
                                });
                            }
                        }
                    });
                }
            });

            setUnreadAlerts(alerts);

        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // Polling 30s vì đã có WebSocket
        return () => clearInterval(interval);
    }, [fetchData]);

    // ─── WebSocket Real-time Update ───────────────────────────────────────────
    useEffect(() => {
        if (notifications.length > 0) {
            const latest = notifications[0];
            // Lắng nghe các loại thông báo cần phục vụ can thiệp ngay
            // Trigger các loại thông báo quan trọng để làm mới dữ liệu
        const triggerTypes = ['PENDING_ROUND', 'ORDER_READY', 'PAYMENT_WAITING', 'ORDER_CREATED', 'ORDER_PAID', 'ORDER_CANCELLED'];
            
            if (triggerTypes.includes(latest.type) && latest.id !== lastNotifId.current) {
                lastNotifId.current = latest.id;
                console.log(`🚀 Waiter Dashboard update triggered by WebSocket: ${latest.type}`);
                fetchData();
                toast.info(`🔔 ${latest.title}: ${latest.message}`);
            }
        }
    }, [notifications, fetchData]);

    const handleServeNow = async (id) => {
        const item = pickups.find(p => p.id === id);
        if (item) {
            try {
                await orderAPI.updateRoundStatus(item.orderId, item.roundId, 'SERVING', staffId, staffName);
                fetchData();
            } catch (err) {
                console.error("Serve Now failed:", err);
                toast.error('Lỗi khi chuyển trạng thái.');
            }
        }
    };

    const handleConfirmTurn = async (orderId, roundId) => {
        if (roundId == null) {
            toast.warning('Không tìm thấy lượt cần xác nhận.');
            return;
        }
        try {
            await orderAPI.confirmRoundByServer(orderId, roundId, staffId, staffName);
            fetchData();
        } catch (err) {
            console.error(err);
            toast.error(err?.response?.data?.message || 'Lỗi khi xác nhận lượt.');
        }
    };

    const handleServeTable = async (orderId) => {
        const table = activeTables.find(t => t.id === orderId);
        if (table) {
            toast.info('Vui lòng qua trang "Serve Round" để phục vụ chi tiết từng đơn.');
        }
    };

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Page Header ──────────────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Hoạt động đang diễn ra</h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Theo dõi trạng thái phục vụ và đơn hàng theo thời gian thực.</p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                    <button className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg hover:opacity-95 transition-all">
                        <span className="text-base sm:text-lg font-bold">+</span>
                        Tạo đơn mới
                    </button>
                    <button onClick={fetchData} className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm font-medium text-gray-600 hover:bg-gray-50 shadow-sm transition-all">
                        <HiRefresh className="w-4 h-4" />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* ── Stats Cards ───────────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <StatCard
                    icon={<MdTableRestaurant />}
                    label="Bàn đang mở"
                    value={stats.openOrders}
                    sub="Bao gồm đơn chưa gửi bếp"
                    color="text-admin-primary-600"
                    bg="bg-admin-primary-50"
                    border="border-admin-primary-100"
                />
                <StatCard
                    icon={<FaFire />}
                    label="Đang nấu"
                    value={stats.kitchenCooking}
                    sub="Số lượt món đang xử lý"
                    color="text-orange-600"
                    bg="bg-orange-50"
                />
                <StatCard
                    icon={<FaCheckCircle />}
                    label="Chờ mang ra"
                    value={stats.readyToServe}
                    sub={`Chờ TB: ${stats.avgWaitMin} phút`}
                    color="text-emerald-600"
                    bg="bg-emerald-50"
                />
                <StatCard
                    icon={<FaCreditCard />}
                    label="Chờ thanh toán"
                    value={stats.paymentsPending}
                    sub="Cần xử lý nắp"
                    color="text-rose-600"
                    bg="bg-rose-50"
                    border="border-rose-100"
                />
            </div>

            {/* ── Main Row: 3-column layout ──────────────────────────────────────*/}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left column: Pick-up Station + Payment Pending + Turn Status */}
                <div className="lg:col-span-1 space-y-5 flex flex-col">

                    {/* Pick-up Station */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                    <span className="w-2 h-5 rounded bg-gradient-to-b from-admin-primary-500 to-admin-primary-600 inline-block" />
                                    Trạm chờ mang món
                                </h2>
                            </div>
                            <span className="text-xs bg-green-100 text-green-700 font-semibold px-2.5 py-1 rounded-full animate-pulse">
                                TRỰC TIẾP
                            </span>
                        </div>

                        <div className="space-y-3">
                            {pickups.length > 0 ? pickups.map(p => (
                                <div key={p.id} className={`rounded-xl border p-4 transition-all ${p.priority ? 'border-admin-primary-200 bg-admin-primary-50/40' : 'border-gray-100 hover:bg-gray-50/60'}`}>
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-lg font-extrabold text-gray-800">
                                                Bàn {p.tableNumber}
                                            </span>
                                            <span className="text-xs text-gray-500 font-semibold">#{p.tableLabel}</span>
                                            {p.priority && (
                                                <span className="text-xs bg-red-100 text-red-600 font-bold px-1.5 py-0.5 rounded-full">SẴN SÀNG 🔥</span>
                                            )}
                                        </div>
                                        <span className="text-xs text-gray-400">{p.readyAgo}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 truncate mb-3">{p.items.join(', ')}</p>
                                    <button
                                        onClick={() => handleServeNow(p.id)}
                                        className="w-full py-2 rounded-lg bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-sm font-bold shadow-sm hover:shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2"
                                    >
                                        <FaCheckCircle className="w-3.5 h-3.5" />
                                        MANG RA NGAY
                                    </button>
                                </div>
                            )) : (
                                <div className="py-6 text-center border border-dashed border-gray-200 rounded-xl text-gray-400">
                                    <FaUtensils className="mx-auto text-2xl mb-2 opacity-40" />
                                    <p className="text-sm">Không có món cần mang ra</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Payment Pending */}
                    <div className="bg-white rounded-2xl shadow-sm border border-admin-primary-100 p-5">
                        <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <span className="w-2 h-5 rounded bg-gradient-to-b from-rose-400 to-pink-500 inline-block" />
                            Đang chờ thanh toán
                        </h2>
                        <div className="grid grid-cols-2 gap-3">
                            {payments.map(pp => (
                                <div key={pp.id} className="border border-admin-primary-200 rounded-xl p-3 bg-admin-primary-50/30 text-center">
                                    <p className="text-lg font-extrabold text-gray-800">{pp.shortCode}</p>
                                    <span className="text-xs bg-admin-primary-100 text-admin-primary-700 font-semibold px-2 py-0.5 rounded-full">CHỜ THANH TOÁN</span>
                                    <p className="text-xs font-bold text-gray-700 mt-1">{fmt(pp.total)}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Turn Status Overview */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex-1">
                        <h2 className="text-base font-bold text-gray-900 mb-3">TỔNG QUAN LUỒNG PHỤC VỤ</h2>
                        {activeTables.slice(0, 1).map(t => (
                            <div key={t.id}>
                                <p className="text-sm font-semibold text-gray-700 mb-3">Trạng thái bàn {t.tableNumber}</p>
                                <div className="relative flex items-center gap-2">
                                    {['VỪA ĐẾN', 'ĐÃ CHỌN MÓN', 'ĐANG PHỤC VỤ', 'THANH TOÁN'].map((step, idx) => {
                                        const stepIdx = ['VỪA ĐẾN', 'ĐÃ CHỌN MÓN', 'ĐANG PHỤC VỤ', 'THANH TOÁN'].indexOf(
                                            t.orderStatus === 'COOKING' ? 'ĐÃ CHỌN MÓN' :
                                                t.orderStatus === 'SERVING' ? 'ĐANG PHỤC VỤ' :
                                                    t.orderStatus === 'PAYMENT_WAITING' ? 'THANH TOÁN' : 'VỪA ĐẾN'
                                        );
                                        const done = idx <= stepIdx;
                                        const active = idx === stepIdx;
                                        return (
                                            <React.Fragment key={step}>
                                                <div className="flex flex-col items-center gap-1">
                                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${done ? 'bg-admin-primary-500 border-admin-primary-500 text-white' : 'bg-white border-gray-200 text-gray-400'} ${active ? 'ring-2 ring-admin-primary-300 ring-offset-1' : ''}`}>
                                                        {done ? '✓' : idx + 1}
                                                    </div>
                                                    <span className="text-[10px] text-gray-400 whitespace-nowrap">{step}</span>
                                                </div>
                                                {idx < 3 && (
                                                    <div className={`flex-1 h-0.5 mb-4 ${done && idx < stepIdx ? 'bg-admin-primary-400' : 'bg-gray-200'}`} />
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Middle+Right: Active Tables + Workflow Guide + Alerts */}
                <div className="lg:col-span-2 space-y-5">

                    {/* Active Tables */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                    <MdTableRestaurant className="text-admin-primary-500" />
                                    Các bàn đang phục vụ
                                </h2>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {['PENDING', 'CONFIRMED', 'COOKING', 'READY'].map(s => {
                                    const cfg = statusConfig[s];
                                    return (
                                        <span key={s} className={`text-[9px] sm:text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.text}`}>
                                            {cfg.label}
                                        </span>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-4">
                            {activeTables.map((table) => (
                                <div
                                    key={table.id}
                                    className={`rounded-xl border transition-all ${table.actionRequired ? 'border-admin-primary-300 bg-admin-primary-50/30 shadow-sm' : 'border-gray-100 hover:bg-gray-50/40'}`}
                                >
                                    <div className="p-4">
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-lg ${table.actionRequired ? 'bg-admin-primary-500 text-white' : 'bg-gray-100 text-gray-700'}`}>
                                                    {table.tableNumber}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900">
                                                        Bàn {table.tableNumber}
                                                        <span className="text-gray-400 font-normal text-sm ml-1.5">• {table.guests} Khách</span>
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <StatusChip status={table.orderStatus} />
                                                        <span className="text-xs text-gray-400">Lượt: {statusConfig[table.turnStatus]?.label || table.turnStatus}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-gray-400 font-medium">Thời gian chờ</p>
                                                <p className={`text-xl font-bold font-mono ${table.actionRequired ? 'text-admin-primary-600' : 'text-gray-800'}`}>
                                                    {table.elapsed}
                                                </p>
                                                {table.total && (
                                                    <p className="text-xs font-bold text-admin-primary-600 mt-0.5">
                                                        Cần thu: {fmt(table.total)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Items preview */}
                                        <div className="mb-3 px-1">
                                            <div className={`h-1.5 rounded-full ${table.actionRequired ? 'bg-admin-primary-100' : 'bg-gray-100'} overflow-hidden`}>
                                                <div
                                                    className={`h-full rounded-full transition-all ${table.actionRequired ? 'bg-admin-primary-500 w-full' : table.orderStatus === 'COOKING' ? 'bg-orange-400 w-3/4' : table.orderStatus === 'PENDING' ? 'bg-amber-400 w-1/4' : 'bg-green-400 w-full'}`}
                                                />
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        {table.actionRequired ? (
                                            <button className="w-full py-3 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white font-bold text-sm shadow-md hover:shadow-lg hover:opacity-95 transition-all flex items-center justify-center gap-2">
                                                <FaCreditCard /> Xử lý thanh toán & Đóng đơn
                                            </button>
                                        ) : (
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                                <button
                                                    onClick={() => handleConfirmTurn(table.orderId, table.pendingRoundId)}
                                                    className="py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-admin-primary-50 hover:border-admin-primary-200 hover:text-admin-primary-600 transition-all"
                                                >
                                                    ✓ Xác nhận lượt
                                                </button>
                                                <button
                                                    onClick={() => handleServeTable(table.id)}
                                                    className="py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-green-50 hover:border-green-200 hover:text-green-600 transition-all"
                                                >
                                                    🍽 Phục vụ món
                                                </button>
                                                <button className="py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
                                                    ✎ Sửa
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <a href="/waiter/tables" className="flex items-center justify-center gap-1 mt-4 text-xs text-admin-primary-500 hover:text-admin-primary-600 font-medium hover:underline">
                            Xem tất cả bàn <HiArrowRight />
                        </a>
                    </div>

                    {/* Bottom row: Workflow Guide + Alerts */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                        {/* Workflow Guide */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                                🗂 Hướng dẫn quy trình
                            </h2>
                            <div className="mb-3 mt-4">
                                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-2">Vòng đời Đơn hàng</p>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    {['MỞ', 'PHỤC VỤ', 'THANH TOÁN'].map((step, i, arr) => (
                                        <React.Fragment key={step}>
                                            <span className="text-xs font-bold text-admin-primary-700 bg-admin-primary-50 border border-admin-primary-200 px-2 py-1 rounded-lg">{step}</span>
                                            {i < arr.length - 1 && <HiArrowRight className="text-gray-300 w-3 h-3" />}
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-2">Trạng thái món gọi</p>
                                <div className="grid grid-cols-2 gap-1.5">
                                    {[
                                        { label: 'CHỜ DUYỆT', dot: 'bg-amber-400' },
                                        { label: 'XÁC NHẬN', dot: 'bg-blue-400' },
                                        { label: 'ĐANG NẤU', dot: 'bg-orange-400' },
                                        { label: 'SẴN SÀNG', dot: 'bg-green-400' },
                                        { label: 'ĐANG MANG', dot: 'bg-admin-primary-400' },
                                        { label: 'HOÀN THÀNH', dot: 'bg-gray-400' },
                                    ].map(s => (
                                        <div key={s.label} className="flex items-center gap-1.5">
                                            <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                                            <span className="text-xs font-medium text-gray-600 truncate">{s.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Alerts */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                                    🔔 Cảnh báo & Nhắc nhở
                                </h2>
                                <a href="/waiter/notifications" className="text-xs text-admin-primary-500 hover:text-admin-primary-600 font-medium hover:underline flex items-center gap-1">
                                    Xem tất cả <HiArrowRight />
                                </a>
                            </div>
                            <div className="space-y-3">
                                {unreadAlerts.slice(0, 3).map(alert => (
                                    <div key={alert.id} className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                                        <div className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center text-xs ${alert.type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-admin-primary-100 text-admin-primary-600'}`}>
                                            {alert.type === 'warning' ? '⚠' : '👨‍🍳'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-gray-800 truncate">{alert.title}</p>
                                            <p className="text-xs text-gray-400 mt-0.5 leading-tight">{alert.message}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;

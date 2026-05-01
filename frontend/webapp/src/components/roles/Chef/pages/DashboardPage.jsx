import React, { useState, useEffect, useCallback } from 'react';
import { FaUtensils, FaCheckCircle, FaClock, FaFire, FaUsers } from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';
import { HiArrowRight } from 'react-icons/hi';
import { useUser } from '@clerk/clerk-react';
import { orderAPI } from '../../../../services/orderAPI';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import { useNotifications } from '../../../../hooks/useNotifications';
import { toast } from '../../../../utils/toast';

// ─── SVG Trend Chart (multi-type) ────────────────────────────────────────────
const TrendChart = ({ data, type = 'line' }) => {
    const W = 800, H = 160, PX = 40, PY = 20;
    const rawMax = Math.max(...data.map(d => d.value));
    const max = rawMax > 0 ? rawMax : 1; // tránh chia cho 0
    const xStep = (W - PX * 2) / (data.length - 1);
    const BAR_W = Math.max(20, xStep * 0.5);
    const pts = data.map((d, i) => ({
        x: PX + i * xStep,
        y: PY + (1 - d.value / max) * (H - PY * 2),
    }));
    const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
    const area = `${pts[0].x},${H - PY} ` + pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts[pts.length - 1].x},${H - PY}`;
    const grid = [0.25, 0.5, 0.75, 1].map((t, i) => {
        const y = PY + (1 - t) * (H - PY * 2);
        return <line key={i} x1={PX} y1={y} x2={W - PX} y2={y} stroke="#f3f4f6" strokeWidth="1" />;
    });
    const labels = data.map((d, i) => (
        <text key={i} x={pts[i].x} y={H - 3} textAnchor="middle" fontSize="11" fill="#9ca3af">{d.day}</text>
    ));

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36" preserveAspectRatio="none">
            <defs>
                <linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f472b6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#f472b6" stopOpacity="0.02" />
                </linearGradient>
            </defs>
            {grid}
            {type === 'line' && (<>
                <polygon points={area} fill="url(#dashFill)" />
                <polyline points={polyline} fill="none" stroke="#f472b6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4" fill="white" stroke="#f472b6" strokeWidth="2.5" />)}
            </>)}
            {type === 'bar' && data.map((d, i) => {
                const bh = (d.value / max) * (H - PY * 2);
                return (
                    <g key={i}>
                        <rect x={pts[i].x - BAR_W / 2} y={H - PY - bh} width={BAR_W} height={bh} rx="4" fill="#f472b6" fillOpacity="0.82" />
                        <rect x={pts[i].x - BAR_W / 2} y={H - PY - bh} width={BAR_W} height={4} rx="2" fill="#06b6d4" />
                    </g>
                );
            })}
            {type === 'area' && (<>
                <polygon points={area} fill="url(#dashFill)" />
                <polyline points={polyline} fill="none" stroke="#f472b6" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 3" />
            </>)}
            {labels}
        </svg>
    );
};

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const DashboardPage = () => {
    const [pendingOrders, setPendingOrders] = useState([]);
    const [cookingOrder, setCookingOrder] = useState(null);
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState({ completed: 0, avgTime: 0, efficiency: '0%' });
    const [chartType, setChartType] = useState('line');
    const [chartData, setChartData] = useState([]);
    const [totalCompletedWeek, setTotalCompletedWeek] = useState(0);
    const lastNotifId = React.useRef(null);

    // Lấy user hiện tại (chef)
    const { user, isSignedIn } = useUser();
    const { notifications } = useNotifications(user, isSignedIn);
    const chefId = isSignedIn && user ? user.id : null;
    const chefName = isSignedIn && user ? (user.fullName || user.username || '') : '';

    const fetchData = useCallback(async () => {
        try {
            // Fetch lấy tất cả đơn để tính thống kê thực
            const results = await Promise.allSettled([
                orderAPI.getKitchenOrders(),
                orderAPI.getOrdersByStatus('OPENING'),
                orderAPI.getOrdersByStatus('PAYMENT_WAITING'),
                orderAPI.getOrdersByStatus('PAID'),
                orderAPI.getOrdersByStatus('CLOSED'),
                orderAPI.getOrdersByStatus('PREPARING'),
                orderAPI.getOrdersByStatus('READY_FOR_DELIVERY'),
                orderAPI.getOrdersByStatus('DELIVERED'),
                orderAPI.getOrdersByStatus('COMPLETED'),
                orderAPI.getOrdersByStatus('CANCELLED'),
                orderAPI.getOrdersByStatus('CONFIRMED_BY_RECEPTION'),
                shippingRestAPI.getPendingShipments(), // index 11
            ]);

            const extract = (res) =>
                res.status === 'fulfilled' ? (res.value?.data || res.value || []) : [];

            // Kitchen orders (cho pending/cooking UI)
            const kitchenOrders = extract(results[0]);

            // Merge tất cả orders để tính stats
            let allOrders = results.flatMap(extract);
            const seen = new Set();
            allOrders = allOrders.filter(o => {
                if (seen.has(o.id)) return false;
                seen.add(o.id);
                return true;
            });

            const pending = [];
            let cooking = null;
            const hist = [];
            let completedCount = 0;
            let totalCookTime = 0;
            let cookTimeCount = 0;
            let onTimeCount = 0;

            const COOKED = new Set(['READY', 'SERVING', 'COMPLETED']);

            // Lấy IDLE shipments để filter đơn DELIVERY chưa có shipper
            const idleShipments = extract(results[11]);
            const idleOrderIds = new Set(Array.isArray(idleShipments) ? idleShipments.map(s => s.orderId) : []);

            // Process kitchen orders for pending/cooking UI
            kitchenOrders.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        const minAgo = Math.floor((new Date() - new Date(r.createdAt)) / 60000);
                        const tableCode = o.restaurantDetails?.tableId || '?';

                        if (r.status === 'CONFIRMED') {
                            // Đơn DELIVERY: chỉ hiện khi shipper đã nhận (không có IDLE shipment)
                            if (o.orderType === 'DELIVERY' && idleOrderIds.has(o.id)) return;
                            pending.push({
                                id: `${o.id}-${r.roundId}`,
                                orderId: o.id,
                                roundId: r.roundId,
                                orderNumber: o.orderCode || o.id.toString().substring(0, 6).toUpperCase(),
                                tableCode: tableCode,
                                waitMins: Math.max(0, minAgo),
                                time: `${Math.max(0, minAgo)} min`,
                                priority: Math.max(0, minAgo) >= 8,
                                items: r.items || []
                            });
                        } else if (r.status === 'COOKING' && !cooking) {
                            cooking = {
                                id: `${o.id}-${r.roundId}`,
                                orderId: o.id,
                                roundId: r.roundId,
                                orderNumber: o.orderCode || o.id.toString().substring(0, 6).toUpperCase(),
                                tableCode: tableCode,
                                receivedAgo: `${Math.max(0, minAgo)} phút trước`,
                                items: (r.items || []).map((i, idx) => ({
                                    id: idx,
                                    name: i.name,
                                    quantity: i.quantity,
                                    status: 'cooking'
                                }))
                            };
                        }
                    });
                }
            });

            // Process ALL orders for stats + history + chart
            allOrders.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        // History & stats: rounds đã qua bếp
                        if (COOKED.has(r.status)) {
                            completedCount++;

                            // Tính thời gian nấu (từ cookingAt đến readyAt)
                            if (r.cookingAt && r.readyAt) {
                                const cookStart = new Date(r.cookingAt);
                                const cookEnd = new Date(r.readyAt);
                                const cookMin = Math.max(0, Math.floor((cookEnd - cookStart) / 60000));
                                totalCookTime += cookMin;
                                cookTimeCount++;
                                if (cookMin <= 30) onTimeCount++;
                            } else if (r.cookingAt) {
                                // Chỉ có cookingAt (ví dụ round đang serving chưa có readyAt)
                                cookTimeCount++;
                                onTimeCount++; // giả định đúng giờ
                            }

                            // History items (5 món gần nhất)
                            const minAgo = Math.floor((new Date() - new Date(r.updatedAt || r.createdAt)) / 60000);
                            const tableCode = o.restaurantDetails?.tableId || '?';
                            if (hist.length < 5 && r.items) {
                                r.items.filter(i => i.itemStatus !== 'CANCELLED').forEach(i => {
                                    hist.push({
                                        name: i.name,
                                        table: tableCode,
                                        qty: i.quantity,
                                        finishedAt: `${Math.max(0, minAgo)} phút trước`,
                                        time: new Date(r.updatedAt || r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                    });
                                });
                            }
                        }
                    });
                }
            });

            setPendingOrders(pending);
            if (cooking) {
                setCookingOrder(prev => {
                    if (prev && prev.id === cooking.id) return prev;
                    return cooking;
                });
            } else {
                setCookingOrder(null);
            }

            setHistory(hist.slice(0, 5));

            // Tính stats thực
            const avgTime = cookTimeCount > 0 ? Math.round(totalCookTime / cookTimeCount) : 0;
            const efficiency = cookTimeCount > 0 ? Math.round((onTimeCount / cookTimeCount) * 100) : 0;
            setStats({
                completed: completedCount,
                avgTime: avgTime,
                efficiency: `${efficiency}%`,
            });

            // 7-day trend
            const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
            const todayDate = new Date();
            const last7Days = Array.from({ length: 7 }, (_, i) => {
                const d = new Date(todayDate);
                d.setDate(todayDate.getDate() - (6 - i));
                return {
                    dateString: d.toDateString(),
                    day: days[d.getDay()],
                    value: 0
                };
            });

            allOrders.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        if (COOKED.has(r.status)) {
                            const dStr = new Date(r.updatedAt || r.createdAt).toDateString();
                            const dayObj = last7Days.find(d => d.dateString === dStr);
                            if (dayObj) dayObj.value += 1;
                        }
                    });
                }
            });

            const totalWeek = last7Days.reduce((sum, d) => sum + d.value, 0);
            setChartData(last7Days.map(({ day, value }) => ({ day, value })));
            setTotalCompletedWeek(totalWeek);

        } catch (e) {
            console.error(e);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // Polling giãn ra 30s vì đã có WebSocket
        return () => clearInterval(interval);
    }, [fetchData]);

    // ─── WebSocket Update ─────────────────────────────────────────────────────
    useEffect(() => {
        if (notifications.length > 0) {
            const latest = notifications[0];
            // Nếu có thông báo lượt món mới và chưa được xử lý ở Dashboard này
            if ((latest.type === 'NEW_ROUND' || latest.type === 'ORDER_CREATED') && latest.id !== lastNotifId.current) {
                lastNotifId.current = latest.id;
                console.log('🚀 New order/round detected via WebSocket, refreshing dashboard...');
                fetchData();
                toast.info(`🔔 ${latest.title}: ${latest.message}`);
                
                // Audio alert (optional - if you want sound)
                try {
                    const audio = new Audio('/assets/sounds/notification.mp3');
                    audio.play().catch(() => {}); // catch silent play errors
                } catch(e) {}
            }
        }
    }, [notifications, fetchData]);

    const doneItems = cookingOrder?.items?.filter(i => i.status === 'done').length ?? 0;
    const totalItems = cookingOrder?.items?.length ?? 0;
    const pendingItems = cookingOrder?.items?.filter(i => i.status !== 'done') ?? [];
    const pct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

    const handleAccept = async (orderId) => {
        const o = pendingOrders.find(x => x.id === orderId);
        if (!o) return;
        try {
            await orderAPI.updateRoundStatus(o.orderId, o.roundId, 'COOKING', chefId, chefName);
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    const handleCompleteItem = itemId => {
        setCookingOrder(prev => prev ? { ...prev, items: prev.items.map(i => i.id === itemId ? { ...i, status: 'done' } : i) } : prev);
    };

    const handleCompleteOrder = async () => {
        if (!cookingOrder) return;
        try {
            await orderAPI.updateRoundStatus(cookingOrder.orderId, cookingOrder.roundId, 'READY', chefId, chefName);
            setCookingOrder(null);
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Stat cards ─────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Hoàn thành hôm nay', value: stats?.completed ?? 18, sub: 'đơn', icon: <FaCheckCircle />, color: 'text-admin-primary-600', bg: 'bg-admin-primary-50', border: 'border-admin-primary-100' },
                    { label: 'Đơn đang chờ', value: pendingOrders.length, sub: 'đơn', icon: <FaUtensils />, color: 'text-amber-600', bg: 'bg-amber-50' },
                    { label: 'Thời gian nấu TB', value: stats?.avgTime ?? 14, sub: 'phút', icon: <FaClock />, color: 'text-admin-primary-600', bg: 'bg-admin-primary-50' },
                    { label: 'Hiệu suất', value: stats?.efficiency ?? '92%', sub: 'Mục tiêu: >90%', icon: <FaFire />, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                ].map((s, i) => (
                    <div key={i} className={`bg-white rounded-2xl shadow-sm border ${s.border || 'border-gray-100'} p-5`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs text-gray-500 font-medium leading-tight">{s.label}</p>
                                <p className={`text-3xl font-extrabold mt-1 ${s.color}`}>{s.value}</p>
                                {s.sub && <p className="text-xs text-gray-400 mt-1">{s.sub}</p>}
                            </div>
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg ${s.color} ${s.bg} flex-shrink-0`}>
                                {s.icon}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Row 2: Pending Orders + Cooking ────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Pending Orders list (như ảnh) */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <FaUtensils className="text-amber-400" /> Pending Orders
                            </h2>
                            <p className="text-sm text-gray-500 mt-0.5">{pendingOrders.length} đơn chờ xử lý</p>
                        </div>
                        <a href="/chef/pending-orders" className="text-sm text-admin-primary-500 hover:text-admin-primary-600 font-medium flex items-center gap-1 hover:underline">
                            View All <HiArrowRight />
                        </a>
                    </div>

                    {pendingOrders.length > 0 ? (
                        <div className="space-y-3">
                            {pendingOrders.map(order => {
                                const isUrgent = order.priority || order.waitMins >= 8;
                                return (
                                    <div key={order.id}
                                        className={`flex items-center gap-4 px-4 py-4 rounded-xl border transition-colors ${isUrgent ? 'border-admin-primary-200 bg-admin-primary-50/30' : 'border-gray-100 hover:bg-gray-50/60'}`}>
                                        {/* Icon */}
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${isUrgent ? 'bg-admin-primary-100 text-admin-primary-600' : 'bg-gray-100 text-gray-500'}`}>
                                            <FaUtensils />
                                        </div>

                                        {/* Order info */}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-gray-900 text-sm">#{order.orderNumber}</p>
                                            <p className="text-xs text-gray-500 truncate mt-0.5">
                                                {order.items?.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                                            </p>
                                        </div>

                                        {/* Table */}
                                        <div className="text-center flex-shrink-0">
                                            <p className="text-xs text-gray-400 uppercase tracking-wide">TABLE</p>
                                            <p className="font-bold text-gray-800 text-sm">{order.tableCode}</p>
                                        </div>

                                        {/* Wait time */}
                                        <div className={`flex items-center gap-1 text-xs font-medium flex-shrink-0 ${isUrgent ? 'text-amber-600' : 'text-gray-500'}`}>
                                            <FaClock className={isUrgent ? 'text-amber-500' : 'text-gray-400'} />
                                            {order.time}
                                        </div>

                                        {/* CTA */}
                                        <button onClick={() => handleAccept(order.id)}
                                            className={`px-4 py-2 rounded-full text-xs font-bold text-white whitespace-nowrap transition-all active:scale-95 shadow-sm flex-shrink-0 ${isUrgent ? 'bg-admin-primary-500 hover:bg-admin-primary-600' : 'bg-gray-500 hover:bg-gray-600'
                                                }`}>
                                            START COOKING
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-12 text-center border border-dashed border-gray-200 rounded-xl">
                            <MdTableRestaurant className="mx-auto text-4xl text-gray-200 mb-3" />
                            <p className="text-sm text-gray-500">Không có đơn nào đang chờ</p>
                        </div>
                    )}
                </div>

                {/* Right: Cooking order */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">Đang chế biến</h2>
                            <p className="text-sm text-gray-500 mt-0.5">
                                {cookingOrder ? `Đơn #${cookingOrder.orderNumber} · Bàn ${cookingOrder.tableCode}` : 'Chưa có đơn'}
                            </p>
                        </div>
                        {cookingOrder && (
                            <div className="relative w-14 h-14 flex-shrink-0">
                                <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90">
                                    <circle cx="28" cy="28" r="22" fill="none" stroke="#f3f4f6" strokeWidth="6" />
                                    <circle cx="28" cy="28" r="22" fill="none" stroke={pct === 100 ? '#22c55e' : '#f472b6'} strokeWidth="6"
                                        strokeDasharray={2 * Math.PI * 22} strokeDashoffset={2 * Math.PI * 22 * (1 - pct / 100)} strokeLinecap="round" />
                                </svg>
                                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-700">{pct}%</span>
                            </div>
                        )}
                    </div>

                    {cookingOrder ? (
                        <>
                            <div className="overflow-hidden rounded-xl border border-gray-100 flex-1">
                                {cookingOrder.items?.map((item, idx) => {
                                    const done = item.status === 'done';
                                    return (
                                        <div key={idx} className={`flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0 text-sm ${done ? 'opacity-50' : ''}`}>
                                            <span className={`font-semibold flex-shrink-0 ${done ? 'text-gray-400 line-through' : 'text-admin-primary-500'}`}>{item.quantity}×</span>
                                            <span className={`flex-1 truncate ${done ? 'line-through text-gray-400' : 'text-gray-800'}`}>{item.name}</span>
                                            {done
                                                ? <FaCheckCircle className="text-green-500 flex-shrink-0" />
                                                : <button onClick={() => handleCompleteItem(item.id)}
                                                    className="text-xs text-admin-primary-500 hover:underline flex-shrink-0">Xong</button>}
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="flex gap-2">
                                {pendingItems.length > 0 && (
                                    <button onClick={() => handleCompleteItem(pendingItems[0]?.id)}
                                        className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                                        Xong món tiếp
                                    </button>
                                )}
                                <button onClick={handleCompleteOrder} disabled={pendingItems.length > 0}
                                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium text-white ${pendingItems.length === 0 ? 'bg-admin-primary-500 hover:bg-admin-primary-600' : 'bg-gray-200 cursor-not-allowed'}`}>
                                    Hoàn tất đơn
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center py-10 border border-dashed border-gray-200 rounded-xl text-center">
                            <FaFire className="text-3xl text-admin-primary-200 mb-2" />
                            <p className="text-sm text-gray-400">Nhận đơn để bắt đầu nấu</p>
                        </div>
                    )}
                </div>
            </div>

            {/* ── Row 3: Daily Order Trend (giống ảnh) ─────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <h2 className="text-base font-bold text-gray-900">Daily Order Trend</h2>
                        <p className="text-xs text-gray-400 mt-0.5">Performance overview for the last 7 days</p>
                    </div>
                    <div className="flex items-start gap-6">
                        {/* Total completed */}
                        <div className="text-right">
                            <p className="text-3xl font-extrabold text-admin-primary-500">{totalCompletedWeek}</p>
                            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Total Completed</p>
                        </div>
                        {/* Chart type toggle */}
                        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                            {[{ val: 'line', label: 'Line' }, { val: 'bar', label: 'Bar' }, { val: 'area', label: 'Area' }].map(opt => (
                                <button key={opt.val} onClick={() => setChartType(opt.val)}
                                    className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${chartType === opt.val ? 'bg-white text-admin-primary-600 shadow-sm font-semibold' : 'text-gray-500 hover:text-gray-700'
                                        }`}>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                {chartData.length > 0 && <TrendChart data={chartData} type={chartType} />}
            </div>

            {/* ── Row 4: History panel ──────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900">Lịch sử hôm nay</h2>
                    <a href="/chef/history" className="text-xs text-admin-primary-500 hover:text-admin-primary-600 font-medium flex items-center gap-1 hover:underline">
                        Xem tất cả <HiArrowRight />
                    </a>
                </div>
                {history?.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-gray-100">
                        {history.slice(0, 5).map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors text-sm">
                                <span className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-gray-800 truncate">{item.name}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">Bàn {item.table} • {item.finishedAt}</p>
                                </div>
                                <span className="text-xs text-gray-400 flex-shrink-0">{item.time}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="py-8 text-center border border-dashed border-gray-200 rounded-xl">
                        <FaCheckCircle className="mx-auto text-3xl text-green-200 mb-2" />
                        <p className="text-sm text-gray-500">Chưa có lịch sử hôm nay</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardPage;

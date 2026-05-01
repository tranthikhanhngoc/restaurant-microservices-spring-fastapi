import React, { useState, useEffect, useCallback } from 'react';
import {
    FaFilter, FaFileExport, FaUtensils, FaGlobe,
    FaChevronLeft, FaChevronRight, FaSync,
} from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';
import { HiCalendar, HiClock } from 'react-icons/hi';
import { orderAPI } from '../../../../services/orderAPI';
import tableAPI from '../../../../services/tableAPI';

const PAGE_SIZE = 8;

// ─── Status badge config ──────────────────────────────────────────────────────
const ROUND_STATUS_CFG = {
    COMPLETED: { label: 'Hoàn thành', cls: 'bg-green-50 text-green-700 border-green-200' },
    SERVING:   { label: 'Đã bưng',    cls: 'bg-admin-primary-50 text-admin-primary-700 border-admin-primary-200' },
    READY:     { label: 'Sẵn sàng',   cls: 'bg-blue-50 text-blue-700 border-blue-200' },
    PAID:      { label: 'Đã thanh toán', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

// ─── Mini SVG Trend Chart ─────────────────────────────────────────────────────
const TrendChart = ({ data }) => {
    const W = 800, H = 160, PX = 40, PY = 20;
    if (!data || data.length < 2) {
        return (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32">
                <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="14" fill="#d1d5db">Chưa có dữ liệu</text>
            </svg>
        );
    }
    const rawMax = Math.max(...data.map(d => d.value));
    const max = rawMax > 0 ? rawMax : 1;
    const xStep = (W - PX * 2) / (data.length - 1);
    const pts = data.map((d, i) => ({
        x: PX + i * xStep,
        y: PY + (1 - d.value / max) * (H - PY * 2),
    }));
    const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
    const area = `${pts[0].x},${H - PY} ` + pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts[pts.length - 1].x},${H - PY}`;
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32" preserveAspectRatio="none">
            <defs>
                <linearGradient id="waiterFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.02" />
                </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((t, i) => {
                const y = PY + (1 - t) * (H - PY * 2);
                return <line key={i} x1={PX} y1={y} x2={W - PX} y2={y} stroke="#f3f4f6" strokeWidth="1" />;
            })}
            <polygon points={area} fill="url(#waiterFill)" />
            <polyline points={polyline} fill="none" stroke="#06b6d4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4" fill="white" stroke="#06b6d4" strokeWidth="2.5" />)}
            {data.map((d, i) => (
                <text key={i} x={pts[i].x} y={H - 4} textAnchor="middle" fontSize="11" fill="#9ca3af">{d.day}</text>
            ))}
        </svg>
    );
};

// ─── Source badge ─────────────────────────────────────────────────────────────
const SourceBadge = ({ source }) => {
    if (source === 'dine-in')
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200"><MdTableRestaurant /> Tại bàn</span>;
    if (source === 'web')
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200"><FaGlobe /> Đặt Web</span>;
    return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><FaUtensils /> Mang đi</span>;
};

// ─── Summary stat card — chuẩn theo phong cách DashboardPage ────────────────
const StatCard = ({ icon, label, value, sub, color, bg, border }) => (
    <div className={`bg-white rounded-2xl shadow-sm border ${border || 'border-gray-100'} p-5`}>
        <div className="flex items-start justify-between">
            <div>
                <p className="text-xs text-gray-500 font-medium leading-tight">{label}</p>
                <p className={`text-3xl font-extrabold mt-1 ${color}`}>{value}</p>
                {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
            </div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg ${color} ${bg} flex-shrink-0`}>
                {icon}
            </div>
        </div>
    </div>
);

// ─── Main page ────────────────────────────────────────────────────────────────
const ServedOrdersPage = () => {
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [allOrders, setAllOrders] = useState([]);
    const [trendData, setTrendData] = useState([]);
    const [filterDate, setFilterDate] = useState('Hôm nay');
    const [filterShift, setFilterShift] = useState('Tất cả ca');
    const [filterSource, setFilterSource] = useState('Tất cả nguồn');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const results = await Promise.allSettled([
                orderAPI.getOrdersByStatus('OPENING'),
                orderAPI.getOrdersByStatus('PAYMENT_WAITING'),
                orderAPI.getOrdersByStatus('PAID'),
                orderAPI.getOrdersByStatus('CLOSED'),
            ]);
            const extract = (res) => res.status === 'fulfilled' ? (res.value?.data || res.value || []) : [];

            // Also get table names
            let tableMap = {};
            try {
                const tRes = await tableAPI.tables.getAll();
                const tableData = tRes?.data || tRes || [];
                tableData.forEach(t => { tableMap[t.id] = t.name || `T-${t.id}`; });
            } catch (_) {}

            let merged = results.flatMap(extract);
            const seen = new Set();
            merged = merged.filter(o => { if (seen.has(o.id)) return false; seen.add(o.id); return true; });

            const parseLocal = (s) => s ? new Date(s) : null;
            const SERVED = new Set(['SERVING', 'COMPLETED']);
            const ONLINE_OK = new Set(['COMPLETED', 'PAID', 'CLOSED']);

            const rows = [];

            merged.forEach(o => {
                if (o.orderType === 'DINE_IN' && Array.isArray(o.orderRounds)) {
                    o.orderRounds
                        .filter(r => SERVED.has(r.status) || r.status === 'READY')
                        .forEach(round => {
                            const serveStart  = parseLocal(round.cookingAt || round.createdAt);
                            const serveEnd    = parseLocal(round.completedAt || round.readyAt);
                            const displayDate = parseLocal(round.completedAt || round.readyAt || round.cookingAt || round.createdAt) || new Date();
                            const mins = (serveStart && serveEnd)
                                ? Math.max(0, Math.floor((serveEnd - serveStart) / 60000))
                                : null;
                            const tableId = o.restaurantDetails?.tableId;
                            const tableName = tableMap[tableId] || (tableId ? `Bàn ${String(tableId).substring(0, 6).toUpperCase()}` : '?');

                            rows.push({
                                id: `${o.orderCode || o.id.toString().substring(0,8).toUpperCase()}-L${round.roundId}`,
                                orderCode: o.orderCode,
                                source: 'dine-in',
                                table: tableName,
                                roundLabel: `Lượt ${round.roundId}`,
                                time: displayDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                                dateStr: displayDate.toLocaleDateString('vi-VN'),
                                rawDate: displayDate,
                                duration: mins !== null ? `${mins} phút` : '—',
                                durationOk: mins === null || mins <= 20,
                                roundStatus: round.status,
                                items: round.items?.length ?? 0,
                                totalAmount: o.pricing?.totalAmount,
                                staffName: round.servingStaff?.name || '—',
                            });
                        });
                } else if (o.orderType !== 'DINE_IN' && ONLINE_OK.has(o.orderStatus)) {
                    const doneDate  = parseLocal(o.updatedAt) || parseLocal(o.createdAt) || new Date();
                    const startDate = parseLocal(o.createdAt) || new Date();
                    const diff = Math.max(0, Math.floor((doneDate - startDate) / 60000));
                    rows.push({
                        id: o.orderCode || o.id.toString().substring(0, 8).toUpperCase(),
                        orderCode: o.orderCode,
                        source: o.orderType === 'DELIVERY' ? 'web' : 'takeaway',
                        table: '—',
                        roundLabel: '—',
                        time: doneDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                        dateStr: doneDate.toLocaleDateString('vi-VN'),
                        rawDate: doneDate,
                        duration: `${diff} phút`,
                        durationOk: diff <= 30,
                        roundStatus: 'COMPLETED',
                        items: o.items?.length ?? 0,
                        totalAmount: o.pricing?.totalAmount,
                        staffName: '—',
                    });
                }
            });

            rows.sort((a, b) => b.rawDate - a.rawDate);
            setAllOrders(rows);

            // 7-day trend
            const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
            const today = new Date();
            const last7 = Array.from({ length: 7 }, (_, i) => {
                const d = new Date(today);
                d.setDate(today.getDate() - (6 - i));
                return { dateStr: d.toDateString(), day: days[d.getDay()], value: 0 };
            });
            rows.forEach(r => {
                const obj = last7.find(d => d.dateStr === r.rawDate.toDateString());
                if (obj) obj.value++;
            });
            setTrendData(last7.map(({ day, value }) => ({ day, value })));

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const iv = setInterval(fetchData, 30000);
        return () => clearInterval(iv);
    }, [fetchData]);

    // Apply date filter
    const todayStr = new Date().toLocaleDateString('vi-VN');
    const filteredOrders = allOrders.filter(o => {
        if (filterDate === 'Hôm nay' && o.dateStr !== todayStr) return false;
        if (filterSource === 'Tại bàn' && o.source !== 'dine-in') return false;
        if (filterSource === 'Đặt Web' && o.source !== 'web') return false;
        if (filterSource === 'Mang đi' && o.source !== 'takeaway') return false;
        return true;
    });

    const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
    const visibleOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const totalToday = allOrders.filter(o => o.dateStr === todayStr).length;
    const totalAmount = allOrders
        .filter(o => o.dateStr === todayStr && o.totalAmount)
        .reduce((s, o) => s + (o.totalAmount || 0), 0);
    const fmt = (n) => n?.toLocaleString('vi-VN') + '₫';

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Page header ────────────────────────────────────── */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Lịch sử phục vụ</h1>
                    <p className="text-sm text-gray-500 mt-0.5">Danh sách đơn hàng đã phục vụ tại bàn và đặt online.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchData}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50"
                    >
                        <FaSync className={loading ? 'animate-spin text-admin-primary-400' : 'text-gray-400'} />
                        {loading ? 'Đang tải...' : 'Làm mới'}
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2.5 bg-admin-primary-500 hover:bg-admin-primary-600 text-white rounded-xl text-sm font-medium transition-colors shadow-sm">
                        <FaFileExport /> Xuất CSV
                    </button>
                </div>
            </div>

            {/* ── Stat cards ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    icon={<MdTableRestaurant />}
                    label="Đơn phục vụ hôm nay"
                    value={totalToday}
                    sub="Tất cả loại đơn"
                    color="text-admin-primary-600"
                    bg="bg-admin-primary-50"
                    border="border-admin-primary-100"
                />
                <StatCard
                    icon={<FaUtensils />}
                    label="Tổng lượt phục vụ"
                    value={allOrders.length}
                    sub="Toàn thời gian"
                    color="text-receptionist-primary-600"
                    bg="bg-receptionist-primary-50"
                    border="border-receptionist-primary-100"
                />
                <StatCard
                    icon="✓"
                    label="Doanh thu hôm nay"
                    value={totalAmount > 0 ? fmt(totalAmount) : '—'}
                    sub="Tổng giá trị đơn"
                    color="text-emerald-600"
                    bg="bg-emerald-50"
                />
                <StatCard
                    icon={<HiClock />}
                    label="Đang phục vụ"
                    value={allOrders.filter(o => o.roundStatus === 'SERVING').length}
                    sub="Lượt đang bưng món"
                    color="text-amber-600"
                    bg="bg-amber-50"
                    border="border-amber-100"
                />
            </div>

            {/* ── Trend chart ────────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-gray-800">Xu hướng phục vụ (7 ngày qua)</h2>
                    <span className="text-xs text-gray-400">Tự động làm mới mỗi 30 giây</span>
                </div>
                {trendData.length > 0 && <TrendChart data={trendData} />}
            </div>

            {/* ── Table section ──────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

                {/* Filters — phong cách chef */}
                <div className="flex flex-wrap items-center gap-3 mb-5">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                        <FaFilter className="text-gray-400" /> Lọc:
                    </span>

                    {/* Date filter */}
                    {['Hôm nay', 'Tất cả'].map(opt => (
                        <button
                            key={opt}
                            onClick={() => { setFilterDate(opt); setPage(1); }}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors ${
                                filterDate === opt
                                    ? 'border border-admin-primary-200 bg-admin-primary-50 text-admin-primary-700 hover:bg-admin-primary-100'
                                    : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <HiCalendar className={filterDate === opt ? 'text-admin-primary-500' : 'text-gray-400'} />
                            {opt} {filterDate === opt && '▾'}
                        </button>
                    ))}

                    {/* Shift filter */}
                    {['Tất cả ca', 'Ca sáng', 'Ca chiều', 'Ca tối'].map(opt => (
                        <button
                            key={opt}
                            onClick={() => { setFilterShift(opt); setPage(1); }}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors ${
                                filterShift === opt
                                    ? 'border border-receptionist-primary-200 bg-receptionist-primary-50 text-receptionist-primary-700 hover:bg-receptionist-primary-100'
                                    : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <HiClock className={filterShift === opt ? 'text-receptionist-primary-500' : 'text-gray-400'} />
                            {opt}
                        </button>
                    ))}

                    {/* Source filter */}
                    {['Tất cả nguồn', 'Tại bàn', 'Đặt Web', 'Mang đi'].map(opt => (
                        <button
                            key={opt}
                            onClick={() => { setFilterSource(opt); setPage(1); }}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors ${
                                filterSource === opt
                                    ? 'border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                                    : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <FaGlobe className={filterSource === opt ? 'text-orange-500' : 'text-gray-400'} />
                            {opt}
                        </button>
                    ))}

                    <span className="ml-auto text-xs text-gray-500">
                        Hiển thị <strong className="text-gray-800">{filteredOrders.length}</strong> lượt phục vụ
                    </span>
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <th className="px-4 py-3">Mã đơn / Lượt</th>
                                <th className="px-4 py-3">Nguồn</th>
                                <th className="px-4 py-3">Bàn / Kênh</th>
                                <th className="px-4 py-3">Số món</th>
                                <th className="px-4 py-3">Giờ phục vụ</th>
                                <th className="px-4 py-3">T.gian xử lý</th>
                                <th className="px-4 py-3">Nhân viên</th>
                                <th className="px-4 py-3">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="py-16 text-center">
                                        <FaSync className="mx-auto text-3xl text-admin-primary-200 animate-spin mb-3" />
                                        <p className="text-sm text-gray-500">Đang tải lịch sử phục vụ...</p>
                                    </td>
                                </tr>
                            ) : visibleOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="py-16 text-center text-gray-400">
                                        <FaUtensils className="mx-auto text-4xl mb-3 text-admin-primary-200 opacity-60" />
                                        <p className="text-base font-medium text-gray-500">Chưa có lịch sử phục vụ</p>
                                    </td>
                                </tr>
                            ) : visibleOrders.map(order => {
                                const sc = ROUND_STATUS_CFG[order.roundStatus] || ROUND_STATUS_CFG.COMPLETED;
                                return (
                                    <tr key={order.id} className="hover:bg-gray-50/60 transition-colors">
                                        <td className="px-4 py-3.5">
                                            <p className="font-semibold text-gray-700 text-xs">{order.orderCode || order.id}</p>
                                            {order.roundLabel && order.roundLabel !== '—' && (
                                                <span className="text-xs bg-admin-primary-100 text-admin-primary-700 px-1.5 py-0.5 rounded-full font-medium mt-0.5 inline-block">
                                                    {order.roundLabel}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5"><SourceBadge source={order.source} /></td>
                                        <td className="px-4 py-3.5 text-gray-600">
                                            {order.source === 'dine-in' ? (
                                                <span className="flex items-center gap-1.5">
                                                    <MdTableRestaurant className="text-admin-primary-400" /> {order.table}
                                                </span>
                                            ) : order.source === 'web' ? (
                                                <span className="flex items-center gap-1.5">
                                                    <FaGlobe className="text-orange-400" /> Đặt web
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1.5">
                                                    <FaUtensils className="text-emerald-400" /> Mang đi
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-gray-700 font-medium">{order.items} món</td>
                                        <td className="px-4 py-3.5 text-gray-600">
                                            <div>{order.time}</div>
                                            <div className="text-xs text-gray-400">{order.dateStr}</div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span className="flex items-center gap-1.5">
                                                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${order.durationOk ? 'bg-green-500' : 'bg-amber-400'}`} />
                                                <span className="text-gray-600">{order.duration}</span>
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {order.staffName !== '—' ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200">
                                                    🧑‍🍽 {order.staffName}
                                                </span>
                                            ) : (
                                                <span className="text-gray-400 text-xs">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${sc.cls}`}>
                                                {sc.label}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                    <span className="text-xs text-gray-500">
                        Hiển thị {filteredOrders.length === 0 ? 0 : Math.min((page - 1) * PAGE_SIZE + 1, filteredOrders.length)}–{Math.min(page * PAGE_SIZE, filteredOrders.length)} / {filteredOrders.length} kết quả
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <FaChevronLeft size={11} />
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).slice(
                            Math.max(0, page - 3), Math.min(totalPages, page + 2)
                        ).map(n => (
                            <button
                                key={n}
                                onClick={() => setPage(n)}
                                className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border transition-colors ${
                                    n === page
                                        ? 'bg-admin-primary-500 text-white border-admin-primary-500 shadow-sm'
                                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                {n}
                            </button>
                        ))}
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <FaChevronRight size={11} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ServedOrdersPage;

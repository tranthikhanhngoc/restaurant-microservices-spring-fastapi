import React, { useState, useEffect, useCallback } from 'react';
import { FaFileExport, FaPlus, FaFilter, FaChevronLeft, FaChevronRight, FaUtensils, FaGlobe } from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';
import { HiCalendar, HiClock } from 'react-icons/hi';
import { useUser } from '@clerk/clerk-react';
import { orderAPI } from '../../../../services/orderAPI';

const PAGE_SIZE = 5;

// ─── SVG Trend Chart (multi-type) ────────────────────────────────────────────
const TrendChart = ({ data, type = 'line' }) => {
    const W = 800, H = 180, PX = 40, PY = 24;

    // Guard: không đủ dữ liệu để vẽ
    if (!data || data.length < 2) {
        return (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36">
                <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="14" fill="#d1d5db">Chưa có dữ liệu</text>
            </svg>
        );
    }

    const rawMax = Math.max(...data.map(d => d.value));
    const max = rawMax > 0 ? rawMax : 1;   // tránh chia cho 0 khi tất cả = 0
    const xStep = (W - PX * 2) / (data.length - 1);
    const BAR_W = Math.max(20, xStep * 0.5);

    const pts = data.map((d, i) => ({
        x: PX + i * xStep,
        y: PY + (1 - d.value / max) * (H - PY * 2),
    }));
    const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
    const area = `${pts[0].x},${H - PY} ` + pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts[pts.length - 1].x},${H - PY}`;

    const gridLines = [0.25, 0.5, 0.75, 1].map((t, i) => {
        const y = PY + (1 - t) * (H - PY * 2);
        return <line key={i} x1={PX} y1={y} x2={W - PX} y2={y} stroke="#f3f4f6" strokeWidth="1" />;
    });

    const xLabels = data.map((d, i) => (
        <text key={i} x={pts[i].x} y={H - 4} textAnchor="middle" fontSize="11" fill="#9ca3af">{d.day}</text>
    ));

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36" preserveAspectRatio="none">
            <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f472b6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#f472b6" stopOpacity="0.02" />
                </linearGradient>
            </defs>
            {gridLines}

            {/* LINE */}
            {type === 'line' && (
                <>
                    <polygon points={area} fill="url(#trendFill)" />
                    <polyline points={polyline} fill="none" stroke="#f472b6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                    {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4.5" fill="white" stroke="#f472b6" strokeWidth="2.5" />)}
                </>
            )}

            {/* BAR */}
            {type === 'bar' && data.map((d, i) => {
                const barH = (d.value / max) * (H - PY * 2);
                return (
                    <g key={i}>
                        <rect x={pts[i].x - BAR_W / 2} y={H - PY - barH} width={BAR_W} height={barH}
                            rx="4" fill="#f472b6" fillOpacity="0.85" />
                        <rect x={pts[i].x - BAR_W / 2} y={H - PY - barH} width={BAR_W} height={4}
                            rx="2" fill="#06b6d4" />
                    </g>
                );
            })}

            {/* AREA */}
            {type === 'area' && (
                <>
                    <polygon points={area} fill="url(#trendFill)" />
                    <polyline points={polyline} fill="none" stroke="#f472b6" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 3" />
                </>
            )}

            {xLabels}
        </svg>
    );
};


// ─── SVG Donut Chart with callout labels ──────────────────────────────────────
const DonutChart = ({ data }) => {
    const R = 80, r = 50, cx = 160, cy = 145;
    const LABEL_R = R + 36;
    const LABEL_RX = R + 60;
    const total = data.reduce((s, d) => s + d.pct, 0);

    // Guard: không có dữ liệu
    if (total === 0) {
        return (
            <svg viewBox="0 0 320 290" className="w-full h-56">
                <circle cx={cx} cy={cy} r={R} fill="#f3f4f6" />
                <circle cx={cx} cy={cy} r={r} fill="white" />
                <text x={cx} y={cy} textAnchor="middle" fontSize="12" fill="#d1d5db" dominantBaseline="middle">Chưa có dữ liệu</text>
            </svg>
        );
    }

    let cumAngle = -Math.PI / 2;
    const GAP = 0.05;

    const segments = data.map(d => {
        const angle = (d.pct / total) * 2 * Math.PI - GAP;
        const startA = cumAngle + GAP / 2;
        cumAngle += angle + GAP;
        const endA = startA + angle;
        const mid = startA + angle / 2;

        const x1o = cx + R * Math.cos(startA), y1o = cy + R * Math.sin(startA);
        const x2o = cx + R * Math.cos(endA), y2o = cy + R * Math.sin(endA);
        const x1i = cx + r * Math.cos(endA), y1i = cy + r * Math.sin(endA);
        const x2i = cx + r * Math.cos(startA), y2i = cy + r * Math.sin(startA);
        const large = angle > Math.PI ? 1 : 0;
        const path = `M${x1o},${y1o} A${R},${R},0,${large},1,${x2o},${y2o} L${x1i},${y1i} A${r},${r},0,${large},0,${x2i},${y2i} Z`;

        const elbowX = cx + LABEL_R * Math.cos(mid);
        const elbowY = cy + LABEL_R * Math.sin(mid);
        const isLeft = Math.cos(mid) < 0;
        const lineEndX = cx + LABEL_RX * (isLeft ? -1.1 : 1.1) * Math.abs(Math.cos(mid)) + (isLeft ? -10 : 10);
        const labelX = isLeft ? elbowX - 28 : elbowX + 28;

        return { ...d, path, mid, elbowX, elbowY, labelX, lineEndX, isLeft };
    });

    return (
        <svg viewBox="0 0 320 290" className="w-full h-56">
            <circle cx={cx} cy={cy} r={R + 10} fill="#f9fafb" />
            <circle cx={cx} cy={cy} r={r - 8} fill="white" />

            {segments.map((seg, i) => (
                <path key={i} d={seg.path} fill={seg.color}
                    className="transition-opacity duration-200 hover:opacity-80" />
            ))}

            <text x={cx} y={cy - 8} textAnchor="middle" fontSize="22" fontWeight="bold" fill="#1f2937">{total}</text>
            <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="#9ca3af">lượt nấu</text>

            {segments.map((seg, i) => {
                const midOnR = { x: cx + (R + 2) * Math.cos(seg.mid), y: cy + (R + 2) * Math.sin(seg.mid) };
                const anchor = seg.isLeft ? 'end' : 'start';
                const lx = seg.elbowX + (seg.isLeft ? -32 : 32);
                return (
                    <g key={`label-${i}`}>
                        <circle cx={midOnR.x} cy={midOnR.y} r="3" fill={seg.color} />
                        <polyline
                            points={`${midOnR.x},${midOnR.y} ${seg.elbowX},${seg.elbowY} ${lx},${seg.elbowY}`}
                            fill="none" stroke={seg.color} strokeWidth="1.5"
                            strokeLinecap="round" strokeLinejoin="round"
                        />
                        <text x={lx + (seg.isLeft ? -4 : 4)} y={seg.elbowY - 7}
                            textAnchor={anchor} fontSize="13" fontWeight="bold" fill={seg.color}>
                            {seg.pct}%
                        </text>
                        <text x={lx + (seg.isLeft ? -4 : 4)} y={seg.elbowY + 9}
                            textAnchor={anchor} fontSize="10.5" fill="#6b7280">
                            {seg.label}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
};


// ─── Source badge ────────────────────────────────────────────────────────────
const SourceBadge = ({ source }) => {
    if (source === 'dine-in')
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200">
                <MdTableRestaurant /> Tại bàn
            </span>
        );
    if (source === 'web')
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200">
                <FaGlobe /> Đặt Web
            </span>
        );
    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <FaUtensils /> Mang đi
        </span>
    );
};

// ─── Trang chính ──────────────────────────────────────────────────────────────
const OrderHistoryPage = () => {
    const [page, setPage] = useState(1);
    const [chartType, setChartType] = useState('line');   // 'line' | 'bar' | 'area'
    const [allOrders, setAllOrders] = useState([]);
    const [sourceData, setSourceData] = useState([]);
    const [trendData, setTrendData] = useState([]);

    // Lấy user đang đăng nhập (chef hiện tại)
    const { user, isSignedIn } = useUser();
    const currentChefId = isSignedIn && user ? user.id : null;

    const fetchData = useCallback(async () => {
        try {
            // Fetch tất cả trạng thái liên quan đến bếp/sau bếp:
            const results = await Promise.allSettled([
                orderAPI.getOrdersByStatus('OPENING'),
                orderAPI.getOrdersByStatus('PAYMENT_WAITING'),
                orderAPI.getOrdersByStatus('PAID'),
                orderAPI.getOrdersByStatus('CLOSED'),
                orderAPI.getOrdersByStatus('PREPARING'),
                orderAPI.getOrdersByStatus('READY_FOR_DELIVERY'),

                orderAPI.getOrdersByStatus('SHIPPING'),
                orderAPI.getOrdersByStatus('DELIVERED'),
                orderAPI.getOrdersByStatus('COMPLETED'),
                orderAPI.getOrdersByStatus('CANCELLED'),
                orderAPI.getOrdersByStatus('CONFIRMED_BY_RECEPTION'),
            ]);

            const extract = (res) =>
                res.status === 'fulfilled' ? (res.value?.data || res.value || []) : [];

            let merged = results.flatMap(extract);

            // Dedup theo order ID
            const seen = new Set();
            merged = merged.filter(o => {
                if (seen.has(o.id)) return false;
                seen.add(o.id);
                return true;
            });

            const parseLocal = (s) => s ? new Date(s) : null;

            // Trạng thái round đã qua bếp (bao gồm CANCELLED do bếp từ chối)
            const COOKED = new Set(['COOKING', 'READY', 'SERVING', 'COMPLETED', 'CANCELLED']);
            
            // Trạng thái đơn (flat) đã xong phần nấu (chuẩn bị giao / đang giao / hoàn thành)
            const FLAT_DONE = new Set([
                'READY_FOR_DELIVERY', 'READY_AT_COUNTER', 'ASSIGNING', 'PICKING_UP', 'SHIPPING', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'PAID', 'CLOSED'
            ]);

            const tableOrders = [];

            merged.forEach(o => {
                // Source type
                const source = o.orderType === 'DINE_IN' ? 'dine-in'
                             : o.orderType === 'DELIVERY' ? 'web'
                             : 'takeaway';

                // Xử lý DINE_IN (sử dụng order_rounds)
                if (Array.isArray(o.orderRounds) && o.orderRounds.length > 0) {
                    o.orderRounds
                        .filter(r => COOKED.has(r.status))
                        .filter(r => {
                            // Chỉ hiện các lượt mà chef hiện tại đã nấu
                            if (!currentChefId) return true;
                            return r.chef && r.chef.id === currentChefId;
                        })
                        .forEach(round => {
                            const cookStart = parseLocal(round.cookingAt || round.createdAt);
                            const cookEnd   = parseLocal(round.readyAt || round.completedAt || round.cancelledAt);
                            const displayDate = parseLocal(round.cancelledAt || round.readyAt || round.completedAt || round.cookingAt || round.createdAt) || new Date();
                            const cookMin = (cookStart && cookEnd)
                                ? Math.max(0, Math.floor((cookEnd - cookStart) / 60000))
                                : null;

                            const allItems = round.items || [];
                            const cancelledItems = allItems.filter(i => i.itemStatus === 'CANCELLED');
                            const readyItems     = allItems.filter(i => i.itemStatus === 'READY');

                            tableOrders.push({
                                id:           `${o.orderCode ?? o.id}-L${round.roundId}`,
                                orderId:      o.id,
                                source,
                                table:        source === 'dine-in' ? `Bàn ${o.restaurantDetails?.tableId || '?'}` : '—',
                                roundLabel:   `Lượt ${round.roundId}`,
                                roundStatus:  round.status,
                                cancelReason: round.cancelReason ?? null,
                                time:         displayDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                                duration:     cookMin !== null ? `${cookMin} phút` : '—',
                                durationOk:   cookMin === null || cookMin <= 30,
                                rawDate:      displayDate,
                                chefNames:    round.chef ? (round.chef.name || round.chef.id || '—') : '—',
                                items:        allItems.length,
                                cancelledItems: cancelledItems.length,
                                readyItems:     readyItems.length,
                                itemDetails:  allItems.map(i => ({
                                    name:         i.name,
                                    quantity:     i.quantity,
                                    itemStatus:   i.itemStatus,
                                    cancelReason: i.cancelReason ?? null,
                                })),
                            });
                        });
                } 
                // Xử lý DELIVERY/TAKEAWAY (phẳng — không dùng order_rounds)
                else if (Array.isArray(o.items) && o.items.length > 0) {
                    // Lọc theo chef: nếu đơn có order_rounds, kiểm tra chef; nếu không có thì bỏ qua
                    if (currentChefId) {
                        const hasChefRound = Array.isArray(o.orderRounds) && o.orderRounds.some(r => r.chef && r.chef.id === currentChefId);
                        if (!hasChefRound) return;
                    }
                    if (FLAT_DONE.has(o.orderStatus)) {
                        const cookEnd = parseLocal(o.updatedAt || o.createdAt);
                        const displayDate = cookEnd || new Date();
                        
                        const allItems = o.items || [];
                        const cancelledItems = allItems.filter(i => i.itemStatus === 'CANCELLED');
                        const readyItems     = allItems.filter(i => i.itemStatus === 'READY' || i.itemStatus === 'COMPLETED');
                        
                        tableOrders.push({
                            id:           o.orderCode ?? o.id,
                            orderId:      o.id,
                            source,
                            table:        '—',
                            roundLabel:   'Toàn đơn',
                            roundStatus:  o.orderStatus === 'CANCELLED' ? 'CANCELLED' : 'COMPLETED',
                            cancelReason: o.note ?? null,
                            time:         displayDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                            duration:     '—',
                            durationOk:   true,
                            rawDate:      displayDate,
                            chefNames:    '—',
                            items:        allItems.length,
                            cancelledItems: cancelledItems.length,
                            readyItems:     readyItems.length,
                            itemDetails:  allItems.map(i => ({
                                name:         i.name,
                                quantity:     i.quantity,
                                itemStatus:   i.itemStatus,
                                cancelReason: i.cancelReason ?? null,
                            })),
                        });
                    }
                }
            });

            tableOrders.sort((a, b) => b.rawDate - a.rawDate);
            setAllOrders(tableOrders);

            const sourceCounts = { 'dine-in': 0, 'web': 0, 'takeaway': 0 };
            tableOrders.forEach(o => sourceCounts[o.source]++);
            const total = tableOrders.length || 1;

            setSourceData([
                { label: 'Tại bàn (Dine-in)', pct: Math.round(sourceCounts['dine-in'] / total * 100), color: '#f472b6', icon: <MdTableRestaurant /> },
                { label: 'Đặt trên Web',       pct: Math.round(sourceCounts['web']     / total * 100), color: '#fb923c', icon: <FaGlobe /> },
                { label: 'Mang đi',            pct: Math.round(sourceCounts['takeaway'] / total * 100), color: '#34d399', icon: <FaUtensils /> }
            ]);

            // 7-day trend
            const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
            const todayDate = new Date();
            const last7Days = Array.from({ length: 7 }, (_, i) => {
                const d = new Date(todayDate);
                d.setDate(todayDate.getDate() - (6 - i));
                return { dateString: d.toDateString(), day: days[d.getDay()], value: 0 };
            });

            tableOrders.forEach(o => {
                const dStr = o.rawDate.toDateString();
                const dayObj = last7Days.find(d => d.dateString === dStr);
                if (dayObj) dayObj.value += 1;
            });

            setTrendData(last7Days.map(({ day, value }) => ({ day, value })));

        } catch (e) {
            console.error(e);
        }
    }, [currentChefId]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // 30s
        return () => clearInterval(interval);
    }, [fetchData]);

    const totalPages = Math.max(1, Math.ceil(allOrders.length / PAGE_SIZE));
    const visibleOrders = allOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Row 1: Trend + Donut ─────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Trend chart + type selector */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-semibold text-gray-800">Xu hướng đơn hoàn thành (7 ngày)</h2>
                        {/* Chart type toggle */}
                        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                            {[{ val: 'line', label: 'Line' }, { val: 'bar', label: 'Bar' }, { val: 'area', label: 'Area' }].map(opt => (
                                <button key={opt.val} onClick={() => setChartType(opt.val)}
                                    className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${chartType === opt.val
                                        ? 'bg-white text-admin-primary-600 shadow-sm font-semibold'
                                        : 'text-gray-500 hover:text-gray-700'
                                        }`}>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    {trendData.length > 0 && <TrendChart data={trendData} type={chartType} />}
                </div>

                <div className="bg-white rounded-2xl shadow border border-gray-100/80 p-6 flex flex-col items-center gap-6">
                    <h2 className="text-lg font-semibold text-gray-900 self-start">
                        Phân bổ theo nguồn
                    </h2>

                    <DonutChart data={sourceData} />

                    {/* Legend dạng grid 2 cột nếu nhiều nguồn */}
                    <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                        {sourceData.map((d, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <span
                                    className="w-4 h-4 rounded-full flex-shrink-0 shadow-sm"
                                    style={{ backgroundColor: d.color }}
                                />
                                <div className="flex-1 min-w-0">
                                    <p className="text-gray-700 font-medium truncate">{d.label}</p>
                                    <p className="text-gray-500">{d.pct}%</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Row 2: Table ─────────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Lịch sử đơn hàng</h1>
                        <p className="text-sm text-gray-500 mt-1">Xem lại đơn đã hoàn thành — tại bàn lẫn đặt web.</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">

                        <button className="flex items-center gap-2 px-4 py-2.5 bg-admin-primary-500 hover:bg-admin-primary-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
                            <FaFileExport className="text-gray-500" /> Xuất CSV
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mb-5">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                        <FaFilter className="text-gray-400" /> Lọc:
                    </span>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-full text-sm text-gray-700 hover:bg-gray-50">
                        <HiCalendar className="text-admin-primary-500" /> Hôm nay ▾
                    </button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-admin-primary-200 bg-admin-primary-50 rounded-full text-sm text-admin-primary-700 hover:bg-admin-primary-100">
                        <HiClock className="text-admin-primary-500" /> Tất cả ca ▾
                    </button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-orange-200 bg-orange-50 rounded-full text-sm text-orange-700 hover:bg-orange-100">
                        <FaGlobe className="text-orange-500" /> Tất cả nguồn ▾
                    </button>
                    <span className="ml-auto text-xs text-gray-500">
                        Hiển thị <strong className="text-gray-800">{allOrders.length}</strong> lượt nấu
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
                                <th className="px-4 py-3">Giờ nấu</th>
                                <th className="px-4 py-3">T.gian nấu</th>
                                <th className="px-4 py-3">Đầu bếp</th>
                                <th className="px-4 py-3">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {visibleOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="py-16 text-center text-gray-400">
                                        <MdTableRestaurant className="mx-auto text-4xl mb-3 text-admin-primary-200 opacity-60" />
                                        <p className="text-base font-medium text-gray-500">Chưa có lịch sử nấu nào</p>
                                    </td>
                                </tr>
                            ) : visibleOrders.map(order => {
                                const statusConfig = {
                                    COOKING:   { label: 'Đang nấu',         cls: 'bg-orange-50 text-orange-700 border-orange-200' },
                                    READY:     { label: 'Đã xong',          cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                                    SERVING:   { label: 'Đang bưng',        cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
                                    COMPLETED: { label: 'Hoàn thành',       cls: 'bg-green-50 text-green-700 border-green-200' },
                                    CANCELLED: { label: 'Bếp từ chối',      cls: 'bg-red-50 text-red-700 border-red-200' },
                                };
                                const sc = statusConfig[order.roundStatus] || { label: 'Hoàn thành', cls: 'bg-green-50 text-green-700 border-green-200' };
                                const hasCancelled = order.cancelledItems > 0;
                                return (
                                <tr key={order.id} className={`hover:bg-gray-50/60 transition-colors ${order.roundStatus === 'CANCELLED' ? 'bg-red-50/30' : ''}`}>
                                    <td className="px-4 py-3.5">
                                        <p className="font-semibold text-gray-700 text-xs">{order.id}</p>
                                        <span className="text-xs bg-admin-primary-100 text-admin-primary-700 px-1.5 py-0.5 rounded-full font-medium mt-0.5 inline-block">{order.roundLabel}</span>
                                    </td>
                                    <td className="px-4 py-3.5"><SourceBadge source={order.source} /></td>
                                    <td className="px-4 py-3.5 text-gray-600">
                                        {order.source === 'dine-in' ? (
                                            <span className="flex items-center gap-1.5"><MdTableRestaurant className="text-admin-primary-400" /> {order.table}</span>
                                        ) : order.source === 'web' ? (
                                            <span className="flex items-center gap-1.5"><FaGlobe className="text-orange-400" /> Đặt web</span>
                                        ) : (
                                            <span className="flex items-center gap-1.5"><FaUtensils className="text-emerald-400" /> Mang đi</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        {/* Số món + breakdown cancelled */}
                                        <div className="flex flex-col gap-1">
                                            <span className="text-gray-700 font-medium text-xs">
                                                {order.items} món
                                                {hasCancelled && (
                                                    <span className="ml-1 text-red-500">({order.cancelledItems} hủy)</span>
                                                )}
                                            </span>
                                            {/* Chi tiết từng item */}
                                            {order.itemDetails?.map((item, idx) => (
                                                <div key={idx} className={`flex items-start gap-1 text-xs leading-tight ${item.itemStatus === 'CANCELLED' ? 'text-red-500' : 'text-gray-500'}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1 ${item.itemStatus === 'CANCELLED' ? 'bg-red-400' : item.itemStatus === 'READY' ? 'bg-blue-400' : 'bg-gray-300'}`} />
                                                    <span>
                                                        {item.name} ×{item.quantity}
                                                        {item.itemStatus === 'CANCELLED' && item.cancelReason && (
                                                            <span className="ml-1 text-red-400 italic">— {item.cancelReason}</span>
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3.5 text-gray-600 text-xs">{order.time}</td>
                                    <td className="px-4 py-3.5">
                                        <span className="flex items-center gap-1.5">
                                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${order.roundStatus === 'CANCELLED' ? 'bg-red-400' : order.durationOk ? 'bg-green-500' : 'bg-amber-400'}`} />
                                            <span className="text-gray-600 text-xs">{order.duration}</span>
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        {order.chefNames !== '—' ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200">
                                                🧑‍🍳 {order.chefNames}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 text-xs">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <div className="flex flex-col gap-1.5">
                                            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${sc.cls} w-fit`}>
                                                {sc.label}
                                            </span>
                                            {/* Lý do hủy lượt (nếu có) */}
                                            {order.roundStatus === 'CANCELLED' && order.cancelReason && (
                                                <span className="text-xs text-red-400 italic leading-tight max-w-[140px]">
                                                    {order.cancelReason.replace('[Bếp từ chối] ', '')}
                                                </span>
                                            )}
                                        </div>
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
                        Hiển thị {Math.min((page - 1) * PAGE_SIZE + 1, allOrders.length)}–{Math.min(page * PAGE_SIZE, allOrders.length)} / {allOrders.length} kết quả
                    </span>
                    <div className="flex items-center gap-1">
                        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                            <FaChevronLeft size={11} />
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                            <button key={n} onClick={() => setPage(n)}
                                className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border transition-colors ${n === page ? 'bg-admin-primary-500 text-white border-admin-primary-500 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                    }`}>
                                {n}
                            </button>
                        ))}
                        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                            <FaChevronRight size={11} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderHistoryPage;
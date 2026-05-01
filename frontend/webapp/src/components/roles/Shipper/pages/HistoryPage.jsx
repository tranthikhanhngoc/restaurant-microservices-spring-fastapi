import React, { useState, useEffect, useCallback } from 'react';
import {
    FaTruck, FaBoxOpen, FaMoneyBillWave, FaFilter,
    FaChevronLeft, FaChevronRight, FaSync,
} from 'react-icons/fa';
import { MdDeliveryDining } from 'react-icons/md';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import { useUser } from '@clerk/clerk-react';

// ─── SVG Trend Chart (Line / Bar / Area) ──────────────────────────────────────
const TrendChart = ({ data, type = 'line' }) => {
    const W = 800, H = 160, PX = 40, PY = 20;
    if (!data || data.length < 2) {
        return (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36">
                <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="14" fill="#9ca3af">Chưa có đủ dữ liệu</text>
            </svg>
        );
    }
    const max    = Math.max(...data.map(d => d.value), 1);
    const xStep  = (W - PX * 2) / (data.length - 1);
    const BAR_W  = Math.max(20, xStep * 0.5);
    const pts    = data.map((d, i) => ({ x: PX + i * xStep, y: PY + (1 - d.value / max) * (H - PY * 2) }));
    const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
    const area   = `${pts[0].x},${H - PY} ` + pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts[pts.length - 1].x},${H - PY}`;

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36" preserveAspectRatio="none">
            <defs>
                <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#06b6d4" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.02" />
                </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((t, i) => {
                const y = PY + (1 - t) * (H - PY * 2);
                return <line key={i} x1={PX} y1={y} x2={W - PX} y2={y} stroke="#f3f4f6" strokeWidth="1" />;
            })}
            {type === 'line' && (<>
                <polygon points={area} fill="url(#histFill)" />
                <polyline points={polyline} fill="none" stroke="#06b6d4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4" fill="white" stroke="#06b6d4" strokeWidth="2.5" />)}
            </>)}
            {type === 'bar' && data.map((d, i) => {
                const bh = Math.max(4, (d.value / max) * (H - PY * 2));
                return (
                    <g key={i}>
                        <rect x={pts[i].x - BAR_W / 2} y={H - PY - bh} width={BAR_W} height={bh} rx="4" fill="#06b6d4" fillOpacity="0.82" />
                        <rect x={pts[i].x - BAR_W / 2} y={H - PY - bh} width={BAR_W} height={4} rx="2" fill="#0891b2" />
                    </g>
                );
            })}
            {type === 'area' && (<>
                <polygon points={area} fill="url(#histFill)" />
                <polyline points={polyline} fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 3" />
            </>)}
            {data.map((d, i) => (
                <text key={i} x={pts[i].x} y={H - 3} textAnchor="middle" fontSize="11" fill="#9ca3af">{d.day}</text>
            ))}
        </svg>
    );
};

// ─── Constants ────────────────────────────────────────────────────────────────
const PAGE_SIZE = 8;

// ─── History Page ─────────────────────────────────────────────────────────────
const HistoryPage = () => {
    const { user } = useUser();
    const [allOrders, setAllOrders]   = useState([]);
    const [filter, setFilter]         = useState('all');
    const [page, setPage]             = useState(1);
    const [chartType, setChartType]   = useState('line');
    const [chartData, setChartData]   = useState([]);
    const [loading, setLoading]       = useState(true);

    const fetchData = useCallback(async () => {
        const driverId = user?.id;
        if (!driverId) return;

        try {
            const res  = await shippingRestAPI.getHistoryByDriver(driverId);
            const data = res?.data?.data || res?.data || [];

            const fetchedOrders = data.map(o => ({
                id:       o.packageDescription || o.id.toString().substring(0, 8).toUpperCase(),
                customer: o.customerInfo?.recipientName || 'Khách hàng',
                address:  o.deliveryInfo?.deliveryAddress || o.packageDescription || 'N/A',
                fee:      Number(o.shippingFee) || 15000,
                time:     new Date(o.updatedAt || o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                date:     new Date(o.updatedAt || o.createdAt).toLocaleDateString('vi-VN'),
                status:   o.status === 'FAILED' ? 'failed' : 'completed',
                rawDate:  new Date(o.updatedAt || o.createdAt),
            })).sort((a, b) => b.rawDate - a.rawDate);

            setAllOrders(fetchedOrders);

            // Build 7-day chart
            const days   = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
            const todayDate = new Date();
            const last7  = Array.from({ length: 7 }, (_, i) => {
                const d = new Date(todayDate);
                d.setDate(todayDate.getDate() - (6 - i));
                return { dateString: d.toDateString(), day: days[d.getDay()], value: 0 };
            });

            fetchedOrders.forEach(o => {
                const slot = last7.find(d => d.dateString === o.rawDate.toDateString());
                if (slot) slot.value += 1;
            });

            setChartData(last7.map(({ day, value }) => ({ day, value })));
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        fetchData();
        const iv = setInterval(fetchData, 30000);
        return () => clearInterval(iv);
    }, [fetchData]);

    const filtered   = filter === 'failed'    ? allOrders.filter(o => o.status === 'failed')
                     : filter === 'completed' ? allOrders.filter(o => o.status === 'completed')
                     : allOrders;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const visible    = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const totalFee   = allOrders.filter(o => o.status === 'completed').reduce((s, o) => s + o.fee, 0);
    const TOTAL_WEEK = chartData.reduce((s, d) => s + d.value, 0);

    const pillBase   = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors cursor-pointer select-none';
    const pillActive = 'border-admin-primary-300 bg-admin-primary-50 text-admin-primary-700 font-semibold';
    const pillOff    = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';

    return (
        <div className="space-y-4 sm:space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ─── Stats row ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {/* Tổng đơn */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-admin-primary-50 flex items-center justify-center flex-shrink-0">
                        <FaBoxOpen className="text-admin-primary-500 text-lg" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs text-gray-500 leading-tight">Tổng đơn</p>
                        <p className="text-xl font-extrabold text-gray-900">{allOrders.length}</p>
                    </div>
                </div>

                {/* Đã giao */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
                        <FaTruck className="text-green-500 text-lg" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs text-gray-500 leading-tight">Đã giao</p>
                        <p className="text-xl font-extrabold text-green-600">
                            {allOrders.filter(o => o.status === 'completed').length}
                        </p>
                    </div>
                </div>

                {/* Doanh thu — chiếm cả hàng trên mobile nếu grid-cols-2 */}
                <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl border border-admin-primary-100 shadow-sm p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-admin-primary-50 flex items-center justify-center flex-shrink-0">
                        <FaMoneyBillWave className="text-admin-primary-500 text-lg" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs text-gray-500 leading-tight">Doanh thu</p>
                        <p className="text-lg font-extrabold text-admin-primary-600 truncate">
                            {totalFee.toLocaleString('vi-VN')}₫
                        </p>
                    </div>
                </div>
            </div>

            {/* ─── Trend chart (full width) ──────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                    <h2 className="text-sm font-semibold text-gray-800">Đơn giao thành công (7 ngày)</h2>
                    <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                        {[{ val: 'line', label: 'Line' }, { val: 'bar', label: 'Bar' }, { val: 'area', label: 'Area' }].map(opt => (
                            <button key={opt.val} onClick={() => setChartType(opt.val)}
                                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${chartType === opt.val
                                    ? 'bg-white text-admin-primary-600 shadow-sm font-semibold'
                                    : 'text-gray-500 hover:text-gray-700'}`}>
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
                <TrendChart data={chartData} type={chartType} />
                <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-gray-500">Tổng tuần</span>
                    <span className="font-extrabold text-admin-primary-500 text-xl">{TOTAL_WEEK} đơn</span>
                </div>
            </div>

            {/* ─── History list ──────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Lịch sử giao hàng</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {allOrders.length} đơn · Doanh thu:{' '}
                            <span className="text-admin-primary-600 font-semibold">{totalFee.toLocaleString('vi-VN')}₫</span>
                        </p>
                    </div>
                    <button onClick={fetchData} disabled={loading}
                        className="self-start sm:self-auto flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50">
                        <FaSync className={loading ? 'animate-spin text-admin-primary-400' : 'text-gray-400'} />
                        Làm mới
                    </button>
                </div>

                {/* Filter pills */}
                <div className="flex flex-wrap items-center gap-2 mb-5">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                        <FaFilter className="text-gray-400" /> Lọc:
                    </span>
                    {[{ val: 'all', label: 'Tất cả' }, { val: 'completed', label: '✓ Đã giao' }, { val: 'failed', label: '✕ Thất bại' }].map(opt => (
                        <button key={opt.val} onClick={() => { setFilter(opt.val); setPage(1); }}
                            className={`${pillBase} ${filter === opt.val ? pillActive : pillOff}`}>
                            {opt.label}
                        </button>
                    ))}
                    <span className="ml-auto text-xs text-gray-500">
                        <strong className="text-gray-800">{filtered.length}</strong> đơn
                    </span>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="py-12 text-center">
                        <FaSync className="mx-auto text-3xl text-admin-primary-200 animate-spin mb-3" />
                        <p className="text-sm text-gray-400">Đang tải...</p>
                    </div>
                )}

                {/* ─ Responsive card list (mobile) / table (desktop) ─ */}
                {!loading && visible.length === 0 && (
                    <div className="py-12 text-center border-2 border-dashed border-gray-100 rounded-xl">
                        <MdDeliveryDining className="mx-auto text-4xl text-gray-200 mb-2" />
                        <p className="text-sm text-gray-400">Không có đơn hàng nào.</p>
                    </div>
                )}

                {!loading && visible.length > 0 && (<>
                    {/* ── Mobile card list (hidden on md+) ─────────────── */}
                    <div className="md:hidden space-y-3">
                        {visible.map(o => (
                            <div key={o.id}
                                className="border border-gray-100 rounded-2xl p-4 hover:border-admin-primary-100 hover:shadow-sm transition-all">
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-lg bg-admin-primary-50 flex items-center justify-center flex-shrink-0">
                                            <MdDeliveryDining className="text-admin-primary-500 text-base" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800 text-sm leading-tight">#{o.id}</p>
                                            <p className="text-xs text-gray-400">{o.date} · {o.time}</p>
                                        </div>
                                    </div>
                                    {o.status === 'completed'
                                        ? <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">Đã giao</span>
                                        : <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">Thất bại</span>
                                    }
                                </div>
                                <p className="text-sm text-gray-700 font-medium">{o.customer}</p>
                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{o.address}</p>
                                <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                                    <span className="text-xs text-gray-400">{o.duration}</span>
                                    <span className="text-sm font-bold text-admin-primary-600">{o.fee.toLocaleString('vi-VN')}₫</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* ── Desktop table (hidden on mobile) ─────────────── */}
                    <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-100">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    <th className="px-4 py-3">Mã đơn</th>
                                    <th className="px-4 py-3">Khách hàng</th>
                                    <th className="px-4 py-3">Địa chỉ giao</th>
                                    <th className="px-4 py-3 whitespace-nowrap">Ngày · Giờ</th>
                                    <th className="px-4 py-3">Phí giao</th>
                                    <th className="px-4 py-3">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {visible.map(o => (
                                    <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                                        <td className="px-4 py-3.5 font-semibold text-gray-700">#{o.id}</td>
                                        <td className="px-4 py-3.5 text-gray-600">{o.customer}</td>
                                        <td className="px-4 py-3.5 text-gray-500 max-w-[220px] truncate">{o.address}</td>
                                        <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap">{o.date} · {o.time}</td>
                                        <td className="px-4 py-3.5 font-semibold text-admin-primary-600 whitespace-nowrap">
                                            {o.fee.toLocaleString('vi-VN')}₫
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {o.status === 'completed'
                                                ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">Đã giao</span>
                                                : <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">Thất bại</span>
                                            }
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>)}

                {/* ─ Pagination ─────────────────────────────────────────── */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 gap-2 flex-wrap">
                        <span className="text-xs text-gray-500">
                            {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
                        </span>
                        <div className="flex items-center gap-1 flex-wrap">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40">
                                <FaChevronLeft size={11} />
                            </button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                /* Show max 5 page buttons to avoid overflow on mobile */
                                .filter(n => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
                                .reduce((acc, n, i, arr) => {
                                    if (i > 0 && n - arr[i - 1] > 1) acc.push('…');
                                    acc.push(n);
                                    return acc;
                                }, [])
                                .map((n, i) => n === '…'
                                    ? <span key={`e-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">…</span>
                                    : <button key={n} onClick={() => setPage(n)}
                                        className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border transition-colors ${n === page
                                            ? 'bg-admin-primary-500 text-white border-admin-primary-500'
                                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{n}</button>
                                )}
                            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40">
                                <FaChevronRight size={11} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HistoryPage;

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DollarSign, TrendingUp, CreditCard, Banknote, Receipt, Filter, Calendar, RefreshCw, Truck, ShoppingBag } from 'lucide-react';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement,
    Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import paymentAPI from '../../../../services/paymentAPI';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

/* ─── Convert backend payment → UI row ─── */
const toUiPayment = (p) => {
    const rawDate = p.createdAt ?? p.updatedAt ?? p.paidAt ?? null;
    const dateObj = rawDate ? new Date(rawDate) : null;
    return {
        id: p.id ?? p.paymentId ?? '',
        orderId: p.orderId ?? '',
        invoiceCode: p.transactionCode ?? p.orderCode ?? `PAY-${(p.id ?? '').toString().slice(-6).toUpperCase()}`,
        time: dateObj ? dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '--:--',
        timeLabel: dateObj ? dateObj.toLocaleDateString('vi-VN') : '',
        dateObj,
        total: p.amount ?? p.totalAmount ?? 0,
        orderAmount: p.orderAmount ?? null,
        shippingFee: p.shippingFee ?? null,
        rawMethod: p.method ?? 'CASH',
        paymentMethod:
            p.method === 'CASH' ? 'Tiền mặt' :
            p.method === 'BANK_TRANSFER' ? 'Chuyển khoản' :
            p.method === 'CARD' ? 'Thẻ Visa' :
            p.method === 'VNPAY' ? 'VNPAY' :
            p.method === 'MOMO' ? 'MoMo' :
            p.method === 'SEPAY' ? 'Sepay' :
            p.method === 'COD' ? 'COD' :
            p.method === 'WALLET' ? 'Ví tài khoản' :
            (p.paymentMethod ?? p.method ?? 'Khác'),
        staff: p.staffName ?? p.processedBy ?? 'Hệ thống',
        status: p.status ?? 'PENDING',
        currency: p.currency ?? 'VND',
    };
};

/* ─── Helper: chỉ payment thành công mới tính doanh thu ─── */
const isSuccessPayment = (p) => p.status === 'SUCCESS' || p.status === 'PAID';

/* ─── Compute stats from UI payments ─── */
const computeStats = (payments) => {
    const today = new Date().toDateString();
    // Chỉ tính doanh thu từ payment SUCCESS/PAID
    const todaySuccessPayments = payments.filter(p => p.dateObj && p.dateObj.toDateString() === today && isSuccessPayment(p));
    const todayRevenue = todaySuccessPayments.reduce((s, p) => {
        const orderVal = p.orderAmount != null ? p.orderAmount : p.total;
        return s + (orderVal ?? 0);
    }, 0);
    const todayShippingFee = todaySuccessPayments.reduce((s, p) => s + (p.shippingFee ?? 0), 0);
    const todayOrders = todaySuccessPayments.length;
    const avgTx = todayOrders > 0 ? Math.round(todayRevenue / todayOrders) : 0;

    const methodMap = {};
    payments.forEach(p => {
        const m = p.paymentMethod ?? 'Khác';
        methodMap[m] = (methodMap[m] || 0) + 1;
    });
    const total = payments.length || 1;
    const METHOD_COLORS = {
        'Tiền mặt': '#06b6d4', 'Chuyển khoản': '#3b82f6', 'Thẻ Visa': '#22c55e',
        'VNPAY': '#0066cc', 'MoMo': '#a50064', 'Sepay': '#00875a', 'COD': '#f59e0b', 'Ví tài khoản': '#8b5cf6', 'Khác': '#9ca3af',
    };
    const paymentMethods = Object.entries(methodMap).map(([method, count]) => ({
        method, count, percentage: Math.round((count / total) * 100), color: METHOD_COLORS[method] ?? '#9ca3af',
    }));

    return { todayRevenue, todayShippingFee, todayOrders, avgTransaction: avgTx, paymentMethods };
};

/* ═══════════════════════════════════════════
   CHART COMPONENTS (Real data from payments)
   ═══════════════════════════════════════════ */

// 1. Revenue Line Chart - 7 days
const RevenueLineChart = ({ payments }) => {
    const chartData = useMemo(() => {
        const now = new Date();
        const labels = [];
        const thisWeek = [];

        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            const dayStr = d.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric' });
            labels.push(dayStr);

            const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
            const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);

            const dayRevenue = payments
                .filter(p => p.dateObj && p.dateObj >= dayStart && p.dateObj < dayEnd && isSuccessPayment(p))
                .reduce((s, p) => s + (p.orderAmount ?? p.total ?? 0), 0);
            thisWeek.push(dayRevenue);
        }

        return {
            labels,
            datasets: [{
                label: '7 ngày gần nhất',
                data: thisWeek,
                borderColor: '#06b6d4',
                backgroundColor: 'rgba(6, 182, 212, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#06b6d4',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 6,
            }]
        };
    }, [payments]);

    const options = {
        responsive: true, maintainAspectRatio: false,
        plugins: {
            legend: { position: 'top', align: 'end', labels: { usePointStyle: true, pointStyle: 'circle', padding: 20, font: { size: 12 } } },
            tooltip: {
                backgroundColor: 'rgba(255,255,255,0.95)', titleColor: '#1f2937', bodyColor: '#6b7280',
                borderColor: '#e5e7eb', borderWidth: 1, padding: 12,
                callbacks: { label: (ctx) => ` ${new Intl.NumberFormat('vi-VN').format(ctx.raw)}đ` }
            }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 11 } } },
            y: { grid: { color: '#f3f4f6' }, ticks: { color: '#9ca3af', font: { size: 11 }, callback: (v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v } }
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Doanh thu 7 ngày gần nhất</h3>
                    <p className="text-sm text-gray-500 mt-1">Tổng tiền đơn hàng theo ngày</p>
                </div>
                <div className="p-2 bg-admin-primary-100 rounded-xl">
                    <TrendingUp className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
            <div className="h-64">
                <Line data={chartData} options={options} />
            </div>
        </div>
    );
};

// 2. Orders by Hour - Bar Chart
const OrdersByHourChart = ({ payments }) => {
    const chartData = useMemo(() => {
        const today = new Date().toDateString();
        const todayPayments = payments.filter(p => p.dateObj && p.dateObj.toDateString() === today);

        const hours = ['08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22'];
        const todaySuccess = todayPayments.filter(p => isSuccessPayment(p));
        const counts = hours.map(h => {
            const hr = parseInt(h);
            return todaySuccess.filter(p => p.dateObj.getHours() === hr).length;
        });

        return {
            labels: hours.map(h => `${h}:00`),
            datasets: [{
                label: 'Số đơn',
                data: counts,
                backgroundColor: (ctx) => {
                    const chart = ctx.chart;
                    const { ctx: c, chartArea } = chart;
                    if (!chartArea) return '#FCC2FC';
                    const gradient = c.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
                    gradient.addColorStop(0, '#FCC2FC');
                    gradient.addColorStop(1, '#06b6d4');
                    return gradient;
                },
                borderRadius: 6,
                borderSkipped: false,
            }]
        };
    }, [payments]);

    const options = {
        responsive: true, maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(255,255,255,0.95)', titleColor: '#1f2937', bodyColor: '#6b7280',
                borderColor: '#e5e7eb', borderWidth: 1, padding: 12, displayColors: false,
                callbacks: { label: (ctx) => `${ctx.raw} đơn hàng` }
            }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 10 } } },
            y: { grid: { color: '#f3f4f6' }, ticks: { color: '#9ca3af', font: { size: 11 }, stepSize: 1 } }
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Đơn hàng theo giờ</h3>
                    <p className="text-sm text-gray-500 mt-1">Hôm nay</p>
                </div>
                <div className="p-2 bg-admin-primary-100 rounded-xl">
                    <ShoppingBag className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
            <div className="h-48">
                <Bar data={chartData} options={options} />
            </div>
        </div>
    );
};

// 3. Payment Methods Doughnut
const PaymentMethodsDoughnut = ({ payments }) => {
    const chartData = useMemo(() => {
        const methodMap = {};
        const METHOD_COLORS = {
            'Tiền mặt': '#06b6d4', 'Chuyển khoản': '#3b82f6', 'Thẻ Visa': '#22c55e',
            'VNPAY': '#0066cc', 'MoMo': '#a50064', 'Sepay': '#00875a', 'COD': '#f59e0b', 'Ví tài khoản': '#8b5cf6', 'Khác': '#9ca3af',
        };
        payments.forEach(p => {
            const m = p.paymentMethod ?? 'Khác';
            methodMap[m] = (methodMap[m] || 0) + 1;
        });
        const labels = Object.keys(methodMap);
        const data = Object.values(methodMap);
        const colors = labels.map(l => METHOD_COLORS[l] ?? '#9ca3af');

        return {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 8,
            }]
        };
    }, [payments]);

    const options = {
        responsive: true, maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
            legend: { position: 'right', labels: { usePointStyle: true, pointStyle: 'circle', padding: 15, font: { size: 12 }, color: '#6b7280' } },
            tooltip: {
                backgroundColor: 'rgba(255,255,255,0.95)', titleColor: '#1f2937', bodyColor: '#6b7280',
                borderColor: '#e5e7eb', borderWidth: 1, padding: 12,
                callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.raw} đơn` }
            }
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Phương thức thanh toán</h3>
                    <p className="text-sm text-gray-500 mt-1">Phân bố tất cả giao dịch</p>
                </div>
                <div className="p-2 bg-admin-primary-100 rounded-xl">
                    <CreditCard className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
            <div className="h-48 flex items-center justify-center">
                {payments.length > 0 ? <Doughnut data={chartData} options={options} /> : <p className="text-gray-400 text-sm">Chưa có dữ liệu</p>}
            </div>
        </div>
    );
};

/* ═══════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════ */
const PaymentHistoryPage = () => {
    const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('today');
    const [realPayments, setRealPayments] = useState([]);
    const [loading, setLoading] = useState(false);

    const fetchPayments = useCallback(async () => {
        setLoading(true);
        try {
            const res = await paymentAPI.getAllPayments();
            const raw = res?.data ?? res?.value ?? res ?? [];
            const mapped = Array.isArray(raw) ? raw.map(toUiPayment) : [];
            setRealPayments(mapped);
        } catch (err) {
            console.error('Failed to fetch payments:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPayments();
        const interval = setInterval(fetchPayments, 30000);
        return () => clearInterval(interval);
    }, [fetchPayments]);

    const stats = computeStats(realPayments);

    const filterByDate = (p) => {
        if (dateFilter === 'all') return true;
        if (!p.dateObj) return false;
        const now = new Date();
        if (dateFilter === 'today') return p.dateObj.toDateString() === now.toDateString();
        if (dateFilter === 'week') {
            const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
            return p.dateObj >= weekAgo;
        }
        if (dateFilter === 'month') {
            return p.dateObj.getMonth() === now.getMonth() && p.dateObj.getFullYear() === now.getFullYear();
        }
        return true;
    };

    const filteredPayments = realPayments.filter(p => {
        const methodOk = paymentMethodFilter === 'all' || p.paymentMethod === paymentMethodFilter;
        return methodOk && filterByDate(p);
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-gradient-to-r from-admin-primary-400 to-admin-primary-600 rounded-full" />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Lịch sử thanh toán</h1>
                        <p className="text-sm text-gray-500">
                            Quản lý và theo dõi các giao dịch thanh toán
                            {realPayments.length > 0 && <span className="ml-1 text-admin-primary-600 font-semibold">• {realPayments.length} giao dịch thực</span>}
                        </p>
                    </div>
                </div>
                <button
                    onClick={fetchPayments}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-admin-primary-400' : 'text-gray-400'}`} />
                    {loading ? 'Đang tải...' : 'Làm mới'}
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl shadow-sm border border-admin-primary-100 p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs text-gray-500 font-medium leading-tight">Doanh thu hôm nay</p>
                            <p className="text-2xl font-extrabold mt-1 text-admin-primary-600 leading-tight">{stats.todayRevenue.toLocaleString()}đ</p>
                            <p className="text-xs text-gray-400 font-medium mt-1">chỉ tính đơn thành công</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-admin-primary-600 bg-admin-primary-50 flex-shrink-0">
                            <DollarSign className="w-5 h-5" />
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs text-gray-500 font-medium leading-tight">Phí vận chuyển hôm nay</p>
                            <p className="text-2xl font-extrabold mt-1 text-blue-600 leading-tight">{stats.todayShippingFee.toLocaleString()}đ</p>
                            <p className="text-xs text-gray-400 font-medium mt-1">tổng phí ship</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-blue-600 bg-blue-50 flex-shrink-0">
                            <Truck className="w-5 h-5" />
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-admin-primary-100 p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs text-gray-500 font-medium leading-tight">Số lượng đơn hàng</p>
                            <p className="text-3xl font-extrabold mt-1 text-admin-primary-600">{stats.todayOrders}</p>
                            <p className="text-xs text-admin-primary-500 font-medium mt-1">hôm nay</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-admin-primary-600 bg-admin-primary-50 flex-shrink-0">
                            <Receipt className="w-5 h-5" />
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs text-gray-500 font-medium leading-tight">Trung bình/đơn</p>
                            <p className="text-2xl font-extrabold mt-1 text-emerald-600 leading-tight">{stats.avgTransaction.toLocaleString()}đ</p>
                            <p className="text-xs text-gray-400 font-medium mt-1">trung bình</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-emerald-600 bg-emerald-50 flex-shrink-0">
                            <TrendingUp className="w-5 h-5" />
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════ CHARTS SECTION (Removed per request) ═══════ */}

            {/* Filters */}
            <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                    <Filter className="w-5 h-5 text-admin-primary-600" />
                    <h3 className="font-semibold text-gray-800">Bộ lọc</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium text-gray-600 mb-2 block">Thời gian</label>
                        <select value={dateFilter} onChange={e => setDateFilter(e.target.value)}
                            className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-admin-primary-400">
                            <option value="today">Hôm nay</option>
                            <option value="week">Tuần này</option>
                            <option value="month">Tháng này</option>
                            <option value="all">Tất cả</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-600 mb-2 block">Phương thức</label>
                        <select value={paymentMethodFilter} onChange={e => setPaymentMethodFilter(e.target.value)}
                            className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-admin-primary-400">
                            <option value="all">Tất cả</option>
                            <option value="Tiền mặt">Tiền mặt</option>
                            {/* <option value="Chuyển khoản">Chuyển khoản</option> */}
                            <option value="VNPAY">VNPAY</option>
                            {/* <option value="MoMo">MoMo</option> */}
                            <option value="Sepay">Sepay</option>
                            <option value="COD">COD</option>
                            {/* <option value="Ví tài khoản">Ví tài khoản</option> */}
                            {/* <option value="Thẻ Visa">Thẻ Visa</option> */}
                        </select>
                    </div>
                </div>
            </div>

            {/* Payment History Table */}
            <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gradient-to-r from-admin-primary-50 to-admin-primary-50 border-b-2 border-admin-primary-100">
                            <tr>
                                {['Đơn hàng', 'Mã giao dịch', 'Thời gian', 'Tiền đơn hàng', 'Phí vận chuyển', 'Tổng tiền', 'Phương thức', 'Trạng thái'].map(h => (
                                    <th key={h} className="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredPayments.map((payment) => (
                                <tr key={payment.id} className="hover:bg-admin-primary-50/40 transition-colors">
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        {payment.orderId ? (
                                            <p className="text-sm font-semibold text-admin-primary-600">{payment.orderId.slice(-8).toUpperCase()}</p>
                                        ) : (
                                            <p className="text-sm text-gray-400">—</p>
                                        )}
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <p className="text-sm font-semibold text-gray-800">{payment.invoiceCode}</p>
                                        <p className="text-xs text-gray-400">{payment.id?.toString().slice(-8)}</p>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <p className="text-sm font-medium text-gray-800">{payment.time}</p>
                                        <p className="text-xs text-gray-500">{payment.timeLabel}</p>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <p className="text-sm font-bold text-admin-primary-600">
                                            {payment.orderAmount != null
                                                ? `${payment.orderAmount.toLocaleString()}đ`
                                                : <span className="text-gray-400 font-normal">—</span>
                                            }
                                        </p>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <p className="text-sm font-medium">
                                            {payment.shippingFee != null && payment.shippingFee > 0
                                                ? <span className="text-blue-600">{payment.shippingFee.toLocaleString()}đ</span>
                                                : <span className="text-gray-400">—</span>
                                            }
                                        </p>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <p className="text-sm font-bold text-emerald-600">{payment.total.toLocaleString()}đ</p>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-2">
                                            {payment.paymentMethod === 'Tiền mặt' || payment.paymentMethod === 'COD'
                                                ? <Banknote className="w-4 h-4 text-green-600" />
                                                : <CreditCard className="w-4 h-4 text-admin-primary-600" />
                                            }
                                            <span className="text-sm text-gray-700">{payment.paymentMethod}</span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                        {payment.status === 'SUCCESS' || payment.status === 'PAID' ? (
                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">Đã thanh toán</span>
                                        ) : payment.status === 'PENDING' ? (
                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">Chờ xử lý</span>
                                        ) : payment.status === 'FAILED' ? (
                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">Thất bại</span>
                                        ) : (
                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">{payment.status}</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                        Hiển thị {filteredPayments.length} / {realPayments.length} giao dịch
                    </p>
                </div>
            </div>

            {filteredPayments.length === 0 && (
                <div className="bg-white rounded-2xl p-12 text-center border-2 border-gray-100">
                    <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Receipt className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 font-medium">Không có giao dịch nào</p>
                </div>
            )}
        </div>
    );
};

export default PaymentHistoryPage;

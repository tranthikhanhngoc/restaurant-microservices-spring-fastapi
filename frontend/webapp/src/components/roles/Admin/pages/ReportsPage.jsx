import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { reportAPI } from '../../../../services/reportAPI';
import paymentAPI from '../../../../services/paymentAPI';
import tableAPI from '../../../../services/tableAPI';
import { orderAPI } from '../../../../services/orderAPI';
import {
    BarChart3, TrendingUp, ShoppingBag, DollarSign,
    Calendar, Download, PieChart, Activity, Trophy,
    ArrowUpRight, Hash, CreditCard, Banknote, Receipt,
    Filter, RefreshCw, Truck, MapPin, Search, ChevronRight,
    Utensils, LayoutDashboard
} from 'lucide-react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Legend, PieChart as RechartsPieChart, Pie, Cell, Area, AreaChart, LabelList
} from 'recharts';
import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// --- HELPERS ---
const fmt = (val) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

const COLORS = ['#0891b2', '#2563eb', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#06b6d4'];

const typeLabel = (key) => {
    if (key === 'DINE_IN') return 'Tại bàn';
    if (key === 'TAKEAWAY') return 'Mang về';
    if (key === 'DELIVERY') return 'Giao hàng';
    return key;
};

/* --- Convert backend payment → UI row (From PaymentHistoryPage) --- */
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

const isSuccessPayment = (p) => p.status === 'SUCCESS' || p.status === 'PAID';

const isTopupTransaction = (p) => 
    p.orderId?.startsWith('TOPUP') || 
    p.description?.toLowerCase().includes('nạp tiền vào ví') ||
    p.transactionCode?.startsWith('TOPUP');

// --- COMPONENTS ---

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-white border border-gray-100 rounded-2xl shadow-xl px-4 py-3 min-w-[160px]">
            <p className="text-xs font-semibold text-gray-400 mb-1">{label}</p>
            {payload.map((p, i) => (
                <p key={i} className="text-sm font-bold" style={{ color: p.color }}>
                    {p.name === 'Doanh thu' ? fmt(p.value) : `${p.value} đơn/món`}
                </p>
            ))}
        </div>
    );
};

const StatCard = ({ title, value, icon: Icon, color, bg, delay = 0, badge }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
        className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 relative overflow-hidden group"
    >
        <div className={`absolute -right-5 -top-5 w-20 h-20 rounded-full opacity-40 group-hover:scale-150 transition-transform duration-500 ${bg}`} />
        <div className="flex items-start justify-between relative z-10">
            <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</p>
                <h3 className="text-xl font-bold text-gray-800 mt-1.5 truncate">{value}</h3>
                {badge && (
                    <span className="inline-flex items-center gap-1 mt-2 text-xs text-emerald-600 font-medium">
                        <ArrowUpRight className="w-3 h-3" /> {badge}
                    </span>
                )}
            </div>
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 ${bg}`}>
                <Icon className={`w-5 h-5 ${color}`} />
            </div>
        </div>
    </motion.div>
);

// --- MAIN PAGE ---
const ReportsPage = () => {
    const [dayData, setDayData] = useState(null);
    const [monthData, setMonthData] = useState(null);
    const [allData, setAllData] = useState(null);
    
    const [payments, setPayments] = useState([]);
    const [areas, setAreas] = useState([]);
    const [tables, setTables] = useState([]);
    const [dineInOrders, setDineInOrders] = useState([]);
    const [allOrders, setAllOrders] = useState([]);
    
    const [loading, setLoading] = useState(true);
    const [mainTab, setMainTab] = useState('reports'); // reports | finance | orders
    const [chartMode, setChartMode] = useState('revenue');
    const [timeTab, setTimeTab] = useState('MONTH');
    
    const [paymentFilter, setPaymentFilter] = useState({ date: 'all', method: 'all' });
    const [orderFilters, setOrderFilters] = useState({ status: 'all', type: 'all', search: '' });
    const [selectedOrder, setSelectedOrder] = useState(null);

    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        const tab = query.get('tab');
        if (tab === 'finance' || tab === 'payments') setMainTab('finance');
        else if (tab === 'orders') setMainTab('orders');
        else setMainTab('reports');
    }, []);

    const fetchAll = useCallback(async () => {
        try {
            setLoading(true);
            const now = new Date();
            const todayRange = {
                start: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString(),
                end: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString()
            };
            const monthRange = {
                start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).toISOString(),
                end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString()
            };

            const [d, m, a, pays, areaRes, tableRes, dineInRes, allOrdersRes] = await Promise.all([
                reportAPI.getAdminReport(todayRange.start, todayRange.end, 'DAY'),
                reportAPI.getAdminReport(monthRange.start, monthRange.end, 'DAY'),
                reportAPI.getAdminReport(null, null, 'YEAR'),
                paymentAPI.getAllPayments(),
                tableAPI.areas.getAll(),
                tableAPI.tables.getAll(),
                orderAPI.getOrdersByType('DINE_IN'),
                orderAPI.getAllOrders({ limit: 400 })
            ]);

            setDayData(d);
            setMonthData(m);
            setAllData(a);
            
            // Payments extraction
            const rawPays = Array.isArray(pays) ? pays : (Array.isArray(pays?.data) ? pays.data : []);
            setPayments(rawPays.map(toUiPayment));

            setAreas(areaRes?.data || areaRes || []);
            setTables(tableRes?.data || tableRes || []);
            setDineInOrders(dineInRes?.data || dineInRes || []);
            
            const rawAllOrders = Array.isArray(allOrdersRes) ? allOrdersRes : (Array.isArray(allOrdersRes?.data) ? allOrdersRes.data : []);
            setAllOrders(rawAllOrders);
        } catch (err) {
            console.error(err);
            toast.error('Không thể tải dữ liệu báo cáo tổng hợp');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    // --- Computed Data ---
    const totalAllTime = allData?.totalRevenueAllTime ?? allData?.totalRevenue ?? 0;
    const activeData = timeTab === 'DAY' ? dayData : timeTab === 'MONTH' ? monthData : allData;
    
    const pieData = useMemo(() => {
        const src = monthData?.revenueByType || {};
        return Object.entries(src).map(([key, val]) => ({ name: typeLabel(key), value: val }));
    }, [monthData]);

    const topItems = monthData?.topSellingItems ?? [];

    const areaRevenueData = useMemo(() => {
        if (!areas.length || !dineInOrders.length) return [];
        
        const areaMap = {};
        areas.forEach(a => { areaMap[a.id] = { name: a.name, revenue: 0, orders: 0 }; });
        
        const tableAreaMap = {};
        tables.forEach(t => { tableAreaMap[t.id] = t.areaId; });

        dineInOrders.forEach(order => {
            if (order.orderStatus === 'CLOSED' || order.orderStatus === 'COMPLETED' || order.orderStatus === 'PAID') {
                const areaId = tableAreaMap[order.restaurantDetails?.tableId];
                if (areaId && areaMap[areaId]) {
                    areaMap[areaId].revenue += (order.pricing?.totalAmount || 0);
                    areaMap[areaId].orders += 1;
                }
            }
        });

        return Object.entries(areaMap).map(([id, data]) => ({ id, ...data })).sort((a,b) => b.revenue - a.revenue);
    }, [areas, tables, dineInOrders]);

    const filteredPayments = useMemo(() => {
        return payments.filter(p => {
            // Lọc bỏ nạp tiền ví (User muốn tách riêng)
            if (isTopupTransaction(p)) return false;

            const methodOk = paymentFilter.method === 'all' || p.paymentMethod === paymentFilter.method;
            let dateOk = true;
            if (paymentFilter.date !== 'all') {
                const now = new Date();
                if (paymentFilter.date === 'today') dateOk = p.dateObj?.toDateString() === now.toDateString();
                else if (paymentFilter.date === 'week') {
                    const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
                    dateOk = p.dateObj >= weekAgo;
                }
                else if (paymentFilter.date === 'month') {
                    dateOk = p.dateObj?.getMonth() === now.getMonth() && p.dateObj?.getFullYear() === now.getFullYear();
                }
            }
            return methodOk && dateOk;
        });
    }, [payments, paymentFilter]);

    const filteredOrders = useMemo(() => {
        return allOrders.filter(o => {
            const statusOk = orderFilters.status === 'all' || o.orderStatus === orderFilters.status;
            const typeOk = orderFilters.type === 'all' || o.orderType === orderFilters.type;
            const searchOk = !orderFilters.search || 
                o.orderCode?.toLowerCase().includes(orderFilters.search.toLowerCase()) ||
                o.customer?.name?.toLowerCase().includes(orderFilters.search.toLowerCase());
            return statusOk && typeOk && searchOk;
        });
    }, [allOrders, orderFilters]);

    // --- Export Logic ---
    const handleExportExcel = () => {
        if (!monthData || !allData || !dayData) {
            toast.error('Dữ liệu chưa sẵn sàng');
            return;
        }
        
        const wb = XLSX.utils.book_new();

        // Sheet 1: Tổng quan
        const overview = [
            { 'Kỳ báo cáo': 'Hôm nay', 'Doanh thu': dayData.totalRevenue, 'Đơn hàng': dayData.totalOrders, 'Món bán': dayData.totalItemsSold },
            { 'Kỳ báo cáo': 'Tháng này', 'Doanh thu': monthData.totalRevenue, 'Đơn hàng': monthData.totalOrders, 'Món bán': monthData.totalItemsSold },
            { 'Kỳ báo cáo': 'Tất cả', 'Doanh thu': totalAllTime, 'Đơn hàng': allData.totalOrders, 'Món bán': allData.totalItemsSold }
        ];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overview), 'Tổng quan');

        // Sheet 2: Chi tiết món ăn
        const itemsSheet = topItems.map((it, idx) => ({
            'STT': idx + 1,
            'Tên món': it.name,
            'Số lượng đã bán': it.quantity,
            'Doanh thu ước tính': it.revenueGenerated || 0
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemsSheet), 'Chi tiết món ăn');

        // Sheet 3: Doanh thu khu vực
        const areaSheet = areaRevenueData.map(a => ({
            'Khu vực': a.name,
            'Doanh thu (Dine-in)': a.revenue,
            'Số đơn hàng': a.orders
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(areaSheet), 'Doanh thu khu vực');

        // Sheet 4: Lịch sử thanh toán
        const paysSheet = payments.map(p => ({
            'Mã đơn': p.invoiceCode,
            'Thời gian': `${p.time} ${p.timeLabel}`,
            'Tổng tiền': p.total,
            'Phương thức': p.paymentMethod,
            'Trạng thái': p.status
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(paysSheet), 'Lịch sử thanh toán');

        // Sheet 5: Danh sách đơn hàng (Chi tiết)
        const ordersSheet = allOrders.map(o => ({
            'Mã đơn': o.orderCode,
            'Ngày tạo': new Date(o.createdAt).toLocaleString('vi-VN'),
            'Khách hàng': o.customer?.name || 'Khách vãng lai',
            'Loại đơn': typeLabel(o.orderType),
            'Tổng tiền': o.pricing?.totalAmount || 0,
            'Trạng thái': o.orderStatus,
            'Ghi chú': o.note || ''
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ordersSheet), 'Danh sách đơn hàng');

        XLSX.writeFile(wb, `BaoCao_TongHop_${new Date().toISOString().slice(0, 10)}.xlsx`);
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-admin-primary-500" />
                <p className="text-sm text-gray-400">Đang khởi tạo báo cáo thông minh...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 tracking-tight flex items-center gap-3">
                        <BarChart3 className="w-7 h-7 text-admin-primary-600" />
                        Quản trị Báo cáo & Tài chính
                    </h2>
                    <p className="text-gray-500 text-sm mt-1">Hệ thống phân tích dữ liệu kinh doanh đa chiều</p>
                </div>
                <div className="flex items-center gap-3 w-full lg:w-auto">
                    <button
                        onClick={fetchAll}
                        className="p-2.5 rounded-xl border-2 border-gray-100 bg-white text-gray-500 hover:bg-gray-50 transition-all shadow-sm"
                        title="Làm mới dữ liệu"
                    >
                        <RefreshCw className="w-5 h-5" />
                    </button>
                    <button
                        onClick={handleExportExcel}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-gradient-to-r from-admin-primary-600 to-admin-primary-700 text-white px-6 py-2.5 rounded-xl shadow-lg hover:shadow-xl transition-all font-semibold text-sm"
                    >
                        <Download className="w-4 h-4" />
                        Xuất báo cáo (Excel)
                    </button>
                </div>
            </div>

            {/* Main Tabs Navigation */}
            <div className="flex p-1.5 bg-gray-100/80 backdrop-blur-sm rounded-2xl w-full max-w-2xl overflow-x-auto no-scrollbar">
                {[
                    { id: 'reports', label: 'Báo cáo tổng hợp', icon: BarChart3 },
                    { id: 'finance', label: 'Lịch sử Tài chính', icon: Receipt },
                    { id: 'orders', label: 'Danh sách Đơn hàng', icon: ShoppingBag },
                ].map(tab => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setMainTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                                mainTab === tab.id
                                    ? 'bg-white text-admin-primary-600 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <tab.icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <AnimatePresence mode="wait">
                {/* 1. REPORTS TAB (Combined Overview + Items + Areas) */}
                {mainTab === 'reports' && (
                    <motion.div
                        key="overview"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-6"
                    >
                        {/* Highlights Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <StatCard
                                title="Doanh Thu Ngày"
                                value={fmt(dayData?.totalRevenue)}
                                icon={Calendar}
                                color="text-admin-primary-600"
                                bg="bg-admin-primary-50"
                                badge={`${dayData?.totalOrders} đơn hàng`}
                            />
                            <StatCard
                                title="Doanh Thu Tháng"
                                value={fmt(monthData?.totalRevenue)}
                                icon={TrendingUp}
                                color="text-emerald-600"
                                bg="bg-emerald-50"
                                badge={`TB ${fmt(monthData?.averageOrderValue)}/đơn`}
                            />
                            <StatCard
                                title="Món Đã Phục Vụ"
                                value={monthData?.totalItemsSold?.toLocaleString()}
                                icon={ShoppingBag}
                                color="text-amber-600"
                                bg="bg-amber-50"
                                badge="Tháng này"
                            />
                            <StatCard
                                title="Tổng Tài Sản (Doanh Thu)"
                                value={fmt(totalAllTime)}
                                icon={DollarSign}
                                color="text-rose-600"
                                bg="bg-rose-50"
                                badge="Toàn thời gian"
                            />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Revenue Chart */}
                            <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                        <Activity className="w-5 h-5 text-admin-primary-500" />
                                        Xu hướng doanh thu
                                    </h3>
                                    <div className="flex bg-gray-100 p-1 rounded-xl">
                                        {['DAY', 'MONTH', 'YEAR'].map(t => (
                                            <button
                                                key={t}
                                                onClick={() => setTimeTab(t)}
                                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                                    timeTab === t ? 'bg-white text-admin-primary-600 shadow-sm' : 'text-gray-500 hover:bg-white/50'
                                                }`}
                                            >
                                                {t === 'DAY' ? 'Ngày' : t === 'MONTH' ? 'Tháng' : 'Năm'}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="h-[320px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={activeData?.revenueOverTime || []}>
                                            <defs>
                                                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#0891b2" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#0891b2" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={10} />
                                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => `${(v/1e6).toFixed(0)}M`} />
                                            <Tooltip content={<CustomTooltip />} />
                                            <Area type="monotone" dataKey="value" name="Doanh thu" stroke="#0891b2" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" dot={{ r: 4, fill: '#fff', stroke: '#0891b2', strokeWidth: 2 }} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Order Types Pie */}
                            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col">
                                <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                                    <PieChart className="w-5 h-5 text-indigo-500" />
                                    Tỷ trọng loại đơn
                                </h3>
                                <div className="flex-1 flex flex-col justify-center">
                                    <div className="h-[240px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RechartsPieChart>
                                                <Pie
                                                    data={pieData}
                                                    innerRadius={50}
                                                    outerRadius={80}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                    labelLine={false}
                                                    label={({ percent, name }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                                >
                                                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                </Pie>
                                                <Tooltip formatter={v => fmt(v)} />
                                            </RechartsPieChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="mt-6 space-y-3">
                                        {pieData.map((item, i) => (
                                            <div key={i} className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                                    <span className="text-sm font-medium text-gray-600">{item.name}</span>
                                                </div>
                                                <span className="text-sm font-bold text-gray-800">{fmt(item.value)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Section 2: Items Analysis */}
                        <div id="items-analysis" className="space-y-6 pt-12">
                             <div className="flex items-center gap-4 mb-2">
                                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gray-200 to-gray-200" />
                                <h3 className="text-xl font-black text-gray-800 flex items-center gap-3 uppercase tracking-tight px-6 py-2.5 bg-amber-50 rounded-full border border-amber-100 text-amber-700 shadow-sm">
                                    <Trophy className="w-6 h-6" />
                                    Phân tích hiệu suất món ăn
                                </h3>
                                <div className="h-px flex-1 bg-gradient-to-l from-transparent via-gray-200 to-gray-200" />
                            </div>
                            <p className="text-center text-gray-500 text-sm max-w-2xl mx-auto -mt-2">
                                Danh sách các món bán chạy nhất và đóng góp doanh thu lớn nhất cho nhà hàng trong kỳ báo cáo.
                            </p>

                            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                                <div className="lg:col-span-3 bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                                    <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                                        Top 10 món món có doanh thu cao nhất
                                    </h3>
                                    <div className="h-[400px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={topItems.slice(0, 10)} layout="vertical" margin={{ left: 40, right: 30 }}>
                                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                                <XAxis type="number" hide />
                                                <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 500 }} width={120} />
                                                <Tooltip formatter={(v, name) => [name === 'revenueGenerated' ? fmt(v) : v, name === 'revenueGenerated' ? 'Doanh thu' : 'Số lượng']} />
                                                <Bar dataKey="revenueGenerated" name="Doanh thu" fill="#0891b2" radius={[0, 4, 4, 0]} barSize={20}>
                                                    {topItems.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        Thống kê chi tiết theo món
                                    </h3>
                                    <div className="flex-1 overflow-y-auto max-h-[440px] pr-2 custom-scrollbar">
                                        <table className="w-full text-sm">
                                            <thead className="sticky top-0 bg-white">
                                                <tr className="text-gray-400 text-xs font-bold uppercase text-left">
                                                    <th className="py-2">Món</th>
                                                    <th className="py-2 text-center">Số lượt</th>
                                                    <th className="py-2 text-right">Doanh thu</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-50">
                                                {topItems.map((it, idx) => (
                                                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                                        <td className="py-3 font-semibold text-gray-700">{it.name}</td>
                                                        <td className="py-3 text-center">
                                                            <span className="bg-admin-primary-50 text-admin-primary-700 px-2.5 py-0.5 rounded-full text-xs font-bold">
                                                                {it.quantity}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 text-right font-bold text-emerald-600">{fmt(it.revenueGenerated)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Section 3: Areas Performance */}
                        <div id="areas-performance" className="space-y-6 pt-16">
                            <div className="flex items-center gap-4 mb-2">
                                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gray-200 to-gray-200" />
                                <h3 className="text-xl font-black text-gray-800 flex items-center gap-3 uppercase tracking-tight px-6 py-2.5 bg-admin-primary-50 rounded-full border border-admin-primary-100 text-admin-primary-700 shadow-sm">
                                    <MapPin className="w-6 h-6" />
                                    Hiệu suất khu vực phục vụ
                                </h3>
                                <div className="h-px flex-1 bg-gradient-to-l from-transparent via-gray-200 to-gray-200" />
                            </div>
                            <p className="text-center text-gray-500 text-sm max-w-2xl mx-auto -mt-2">
                                Phân tích doanh thu và lượt khách tại bàn theo từng khu vực (Dine-in) để tối ưu hóa không gian.
                            </p>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
                                    <h3 className="font-bold text-gray-800 mb-8 flex items-center gap-2 text-lg">
                                        Doanh thu theo khu vực (Dine-in)
                                    </h3>
                                    <div className="h-[350px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={areaRevenueData} margin={{ top: 20 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 13, fontWeight: 600 }} />
                                                <YAxis axisLine={false} tickLine={false} tickFormatter={v => `${(v/1e6).toFixed(1)}M`} />
                                                <Tooltip formatter={v => fmt(v)} />
                                                <Bar dataKey="revenue" fill="#0891b2" radius={[10, 10, 0, 0]} barSize={60}>
                                                    {areaRevenueData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    <LabelList dataKey="revenue" position="top" formatter={v => `${(v/1e6).toFixed(1)}M`} style={{ fontWeight: 700, fill: '#374151' }} />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {areaRevenueData.map((a, i) => (
                                        <div key={a.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between group hover:border-admin-primary-300 transition-all">
                                            <div className="flex items-center gap-5">
                                                <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center text-xl font-black text-gray-400 group-hover:bg-admin-primary-50 group-hover:text-admin-primary-600 transition-colors">
                                                    {i + 1}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-gray-800 text-lg">{a.name}</h4>
                                                    <p className="text-gray-400 text-sm">{a.orders} lượt phục vụ thành công</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-2xl font-black text-admin-primary-600">{fmt(a.revenue)}</p>
                                                <p className="text-xs text-emerald-600 font-bold flex items-center justify-end gap-1">
                                                    <TrendingUp className="w-3 h-3" /> 
                                                    {totalAllTime > 0 ? ((a.revenue / totalAllTime) * 100).toFixed(1) : 0}% tổng doanh thu
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                    {areaRevenueData.length === 0 && (
                                        <div className="bg-gray-50 rounded-3xl p-12 text-center border-2 border-dashed border-gray-200">
                                            <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                            <p className="text-gray-400 font-medium">Chưa có dữ liệu doanh thu khu vực</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* 2. FINANCE TAB (Unified Financial History) */}
                {mainTab === 'finance' && (
                    <motion.div
                        key="payments"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                    >
                        {/* Summary for Payments */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                                    <Banknote className="w-7 h-7" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">Doanh thu thu về</p>
                                    <p className="text-2xl font-black text-emerald-600">{fmt(filteredPayments.reduce((s,p) => isSuccessPayment(p) ? s + p.total : s, 0))}</p>
                                    <p className="text-[10px] text-gray-400 italic mt-0.5">* Chỉ tính đơn hàng, không gồm nạp ví</p>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                                    <Truck className="w-7 h-7" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">Phí vận chuyển</p>
                                    <p className="text-2xl font-black text-blue-600">{fmt(filteredPayments.reduce((s,p) => s + (p.shippingFee || 0), 0))}</p>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                                    <CreditCard className="w-7 h-7" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">Tiền nạp ví khách</p>
                                    <p className="text-2xl font-black text-amber-600">{fmt(payments.filter(isTopupTransaction).reduce((s,p) => isSuccessPayment(p) ? s + p.total : s, 0))}</p>
                                </div>
                            </div>
                        </div>

                        {/* Filters */}
                        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-2 mb-6">
                                <Filter className="w-5 h-5 text-admin-primary-600" />
                                <h3 className="font-bold text-gray-800">Bộ lọc lịch sử tài chính</h3>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-2 block ml-1">Thời gian</label>
                                    <select 
                                        value={paymentFilter.date} 
                                        onChange={e => setPaymentFilter({...paymentFilter, date: e.target.value})}
                                        className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-admin-primary-400"
                                    >
                                        <option value="all">Tất cả thời gian</option>
                                        <option value="today">Hôm nay</option>
                                        <option value="week">7 ngày qua</option>
                                        <option value="month">Tháng này</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-2 block ml-1">Phương thức</label>
                                    <select 
                                        value={paymentFilter.method} 
                                        onChange={e => setPaymentFilter({...paymentFilter, method: e.target.value})}
                                        className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-admin-primary-400"
                                    >
                                        <option value="all">Tất cả phương thức</option>
                                        <option value="Tiền mặt">Tiền mặt</option>
                                        <option value="Bank Transfer">Chuyển khoản</option>
                                        <option value="VNPAY">VNPAY</option>
                                        <option value="Sepay">Sepay</option>
                                        <option value="COD">Thanh toán khi nhận (COD)</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Payments Table */}
                        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="bg-gray-50/50 border-b border-gray-100">
                                            {['Mã đơn/Phiếu', 'Thời gian', 'Tiền đơn', 'Ship', 'Tổng thu', 'Phương thức', 'Trạng thái'].map(h => (
                                                <th key={h} className="px-6 py-5 text-left text-xs font-black text-gray-400 uppercase tracking-widest">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {filteredPayments.map((p) => (
                                            <tr key={p.id} className="hover:bg-gray-50/80 transition-colors group">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <p className="text-sm font-black text-gray-800">{p.invoiceCode}</p>
                                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">ID: {p.id.toString().slice(-8)}</p>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                                        <div>
                                                            <p className="text-sm font-bold text-gray-700">{p.time}</p>
                                                            <p className="text-[11px] text-gray-400 font-medium">{p.timeLabel}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap font-bold text-gray-800">{fmt(p.orderAmount)}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-semibold">
                                                    {p.shippingFee ? `+${fmt(p.shippingFee)}` : <span className="text-gray-300">—</span>}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-lg font-black text-admin-primary-600">{fmt(p.total)}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 text-gray-600 text-xs font-black uppercase tracking-tight">
                                                        {p.paymentMethod === 'Tiền mặt' ? <Banknote className="w-3 h-3" /> : <CreditCard className="w-3 h-3" />}
                                                        {p.paymentMethod}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {isSuccessPayment(p) ? (
                                                        <span className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-emerald-100 text-emerald-700">Thành công</span>
                                                    ) : p.status === 'PENDING' ? (
                                                        <span className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-amber-100 text-amber-700">Chờ xử lý</span>
                                                    ) : (
                                                        <span className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-red-100 text-red-700">Thất bại</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {filteredPayments.length === 0 && (
                                <div className="py-20 text-center">
                                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Search className="w-8 h-8 text-gray-300" />
                                    </div>
                                    <p className="text-gray-400 font-bold uppercase tracking-widest">Không tìm thấy giao dịch nào</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}

                {/* 5. ORDERS TAB (Global Order List) */}
                {mainTab === 'orders' && (
                    <motion.div
                        key="orders"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        {/* Summary & Filters */}
                        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                            <div className="flex items-center gap-4 w-full md:w-auto">
                                <div className="relative flex-1 md:w-64">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input 
                                        type="text"
                                        placeholder="Tìm mã đơn, tên khách..."
                                        value={orderFilters.search}
                                        onChange={e => setOrderFilters({...orderFilters, search: e.target.value})}
                                        className="w-full pl-10 pr-4 py-2 border-2 border-gray-50 rounded-xl text-sm focus:border-admin-primary-400 outline-none transition-all"
                                    />
                                </div>
                                <select 
                                    className="px-4 py-2 border-2 border-gray-50 rounded-xl text-sm font-bold bg-white text-gray-600 outline-none"
                                    value={orderFilters.type}
                                    onChange={e => setOrderFilters({...orderFilters, type: e.target.value})}
                                >
                                    <option value="all">Tất cả loại</option>
                                    <option value="DINE_IN">Tại bàn</option>
                                    <option value="DELIVERY">Giao hàng</option>
                                    <option value="TAKEAWAY">Mang về</option>
                                </select>
                                <select 
                                    className="px-4 py-2 border-2 border-gray-50 rounded-xl text-sm font-bold bg-white text-gray-600 outline-none"
                                    value={orderFilters.status}
                                    onChange={e => setOrderFilters({...orderFilters, status: e.target.value})}
                                >
                                    <option value="all">Tất cả trạng thái</option>
                                    <option value="OPENING">Đang phục vụ</option>
                                    <option value="PAID">Đã thanh toán</option>
                                    <option value="COMPLETED">Hoàn thành</option>
                                    <option value="CLOSED">Đã đóng</option>
                                    <option value="CANCELLED">Đã hủy</option>
                                </select>
                            </div>
                            <p className="text-sm font-bold text-gray-400">
                                Hiển thị <span className="text-admin-primary-600">{filteredOrders.length}</span> đơn hàng
                            </p>
                        </div>

                        {/* Order List Table */}
                        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="bg-gray-50/50 border-b border-gray-100 uppercase text-[10px] font-black text-gray-400 tracking-widest">
                                            <th className="px-6 py-4">Mã đơn</th>
                                            <th className="px-6 py-4">Thời gian</th>
                                            <th className="px-6 py-4">Khách hàng</th>
                                            <th className="px-6 py-4">Loại</th>
                                            <th className="px-6 py-4">Tổng tiền</th>
                                            <th className="px-6 py-4">Trạng thái</th>
                                            <th className="px-6 py-4 text-center">Tùy chọn</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {filteredOrders.map(order => (
                                            <tr key={order.id} className="hover:bg-gray-50/50 transition-colors group">
                                                <td className="px-6 py-4 font-black text-gray-800">{order.orderCode}</td>
                                                <td className="px-6 py-4">
                                                    <p className="text-sm text-gray-700">{new Date(order.createdAt).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}</p>
                                                    <p className="text-[10px] text-gray-400">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-sm font-bold text-gray-700">{order.customer?.name || 'Khách vãng lai'}</p>
                                                    <p className="text-[10px] text-gray-400">{order.customer?.phone || ''}</p>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg ${
                                                        order.orderType === 'DINE_IN' ? 'bg-indigo-50 text-indigo-600' :
                                                        order.orderType === 'DELIVERY' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'
                                                    }`}>
                                                        {typeLabel(order.orderType)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 font-black text-admin-primary-600">{fmt(order.pricing?.totalAmount)}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`text-[10px] font-black uppercase px-3 py-1.5 rounded-xl ${
                                                        order.orderStatus === 'COMPLETED' || order.orderStatus === 'CLOSED' || order.orderStatus === 'PAID'
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : order.orderStatus === 'CANCELLED'
                                                            ? 'bg-red-100 text-red-700'
                                                            : 'bg-amber-100 text-amber-700'
                                                    }`}>
                                                        {order.orderStatus}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <button 
                                                        className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-admin-primary-600 transition-colors"
                                                        onClick={() => setSelectedOrder(order)}
                                                    >
                                                        <ChevronRight className="w-5 h-5" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {filteredOrders.length === 0 && (
                                <div className="py-20 text-center">
                                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <ShoppingBag className="w-8 h-8 text-gray-300" />
                                    </div>
                                    <p className="text-gray-400 font-bold uppercase tracking-widest">Không có đơn hàng nào</p>
                                </div>
                            )}
                        </div>

                        {/* Order Detail Modal */}
                        <AnimatePresence>
                            {selectedOrder && (
                                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                                    <motion.div 
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onClick={() => setSelectedOrder(null)}
                                        className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
                                    />
                                    <motion.div 
                                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
                                    >
                                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                            <div>
                                                <h3 className="text-xl font-black text-gray-800">Chi tiết đơn #{selectedOrder.orderCode}</h3>
                                                <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">
                                                    {typeLabel(selectedOrder.orderType)} • {new Date(selectedOrder.createdAt).toLocaleString('vi-VN')}
                                                </p>
                                            </div>
                                            <button 
                                                onClick={() => setSelectedOrder(null)}
                                                className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                                            >
                                                <Search className="w-6 h-6 text-gray-400 rotate-45" /> {/* Use Search rotated as X if X is not available */}
                                            </button>
                                        </div>

                                        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                            {/* Customer & Info */}
                                            <div className="grid grid-cols-2 gap-6 mb-8">
                                                <div className="bg-gray-50 p-4 rounded-2xl">
                                                    <p className="text-[10px] font-black text-gray-400 uppercase mb-2">Khách hàng</p>
                                                    <p className="font-bold text-gray-800">{selectedOrder.customer?.name || 'Khách vãng lai'}</p>
                                                    <p className="text-sm text-gray-500">{selectedOrder.customer?.phone || '--'}</p>
                                                </div>
                                                <div className="bg-gray-50 p-4 rounded-2xl">
                                                    <p className="text-[10px] font-black text-gray-400 uppercase mb-2">Trạng thái</p>
                                                    <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-lg ${
                                                        selectedOrder.orderStatus === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                                    }`}>
                                                        {selectedOrder.orderStatus}
                                                    </span>
                                                    <p className="text-xs text-gray-400 mt-2">Thanh toán: {selectedOrder.paymentStatus}</p>
                                                </div>
                                            </div>

                                            {/* Items List */}
                                            <div className="space-y-4">
                                                <p className="text-[10px] font-black text-gray-400 uppercase px-1">Danh sách món ăn</p>
                                                <div className="border border-gray-100 rounded-2xl overflow-hidden">
                                                    <table className="w-full text-sm">
                                                        <thead className="bg-gray-50">
                                                            <tr className="text-left text-[10px] font-black text-gray-400 uppercase">
                                                                <th className="px-4 py-3">Món</th>
                                                                <th className="px-4 py-3 text-center">SL</th>
                                                                <th className="px-4 py-3 text-right">Đơn giá</th>
                                                                <th className="px-4 py-3 text-right">Tổng</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-50">
                                                            {selectedOrder.orderRounds?.flatMap(r => r.items || []).map((item, idx) => (
                                                                <tr key={idx}>
                                                                    <td className="px-4 py-3 font-semibold text-gray-700">{item.name}</td>
                                                                    <td className="px-4 py-3 text-center font-bold text-gray-500">x{item.quantity}</td>
                                                                    <td className="px-4 py-3 text-right text-gray-500">{fmt(item.unitPrice)}</td>
                                                                    <td className="px-4 py-3 text-right font-black text-gray-800">{fmt(item.subtotal)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                                            <div className="text-gray-500 text-sm italic">
                                                {selectedOrder.note ? `"${selectedOrder.note}"` : 'Không có ghi chú'}
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs font-bold text-gray-400 uppercase">Tổng cộng</p>
                                                <p className="text-3xl font-black text-admin-primary-600">{fmt(selectedOrder.pricing?.totalAmount)}</p>
                                            </div>
                                        </div>
                                    </motion.div>
                                </div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ReportsPage;

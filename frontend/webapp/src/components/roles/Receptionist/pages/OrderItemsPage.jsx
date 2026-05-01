import React, { useState, useEffect, useCallback } from 'react';
import { Clock, CheckCircle2, Utensils, Filter, Search, CreditCard, FileText, DollarSign, Receipt, AlertCircle, ChefHat, RefreshCw, MapPin, Users, History, Calendar, User } from 'lucide-react';
import { getUniqueAreas, getTotalOrderRounds } from '../data/mockOrders';
import { orderAPI } from '../../../../services/orderAPI';
import paymentAPI from '../../../../services/paymentAPI';
import tableAPI from '../../../../services/tableAPI';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, PointElement, LineElement, BarElement,
    Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { toast } from '../../../../utils/toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const ROUND_STATUS_LABEL = {
    PENDING: '⏳ Chờ xác nhận',
    CONFIRMED: '✓ Đã xác nhận',
    COOKING: '🔥 Đang nấu',
    READY: '✅ Sẵn sàng',
    SERVING: '🍽 Đang phục vụ',
    COMPLETED: '✔ Hoàn thành',
};

// Trạng thái round được coi là “hoàn tất” (không chặn nút thanh toán)
const ROUND_DONE_STATUSES = ['COMPLETED', 'CANCELLED'];

/**
 * Kiểm tra tất cả rounds có đã xong hết chưa.
 * Một round được coi là xong nếu status thuộc ROUND_DONE_STATUSES.
 * Đơn chưa có round nào (vừa tạo) → coi như chưa xong.
 */
const isAllRoundsDone = (rounds = []) => {
    if (!rounds.length) return false;
    return rounds.every(r => ROUND_DONE_STATUSES.includes(r.status));
};

// Convert real API order list to the table-centric UI shape
// tableMap: { [tableId]: { name: string, area: string } }
const apiOrdersToTables = (orders, tableMap = {}) => {
    return orders.map((order, idx) => {
        const tId   = order.restaurantDetails?.tableId;
        const tInfo = tId ? (tableMap[tId] || {}) : {};

        const tableNumber = tInfo.name
            || order.restaurantDetails?.tableCode
            || (tId ? `Bàn ${String(tId).slice(-4).toUpperCase()}` : `Đơn ${String(order.id).slice(-4).toUpperCase()}`);

        const area = tInfo.area
            || order.restaurantDetails?.area
            || order.area
            || 'Khu khác';

        const mappedRounds = (order.orderRounds || []).map((r, ri) => ({
            orderId:      r.roundId || (r.id ? r.id.toString() : Math.random().toString()),
            roundNumber:  r.roundNumber ?? (ri + 1),
            status:       r.status,
            statusLabel:  ROUND_STATUS_LABEL[r.status] ?? r.status,
            items:        (r.items ?? []).map(it => ({
                ...it,
                name:     it.name || it.menuItemName || it.itemName || 'Món ăn',
                quantity: it.quantity || it.qty || 1,
                price:    it.price ?? it.unitPrice ?? it.subtotal ?? 0,
            })),
            note:         r.note ?? '',
            totalAmount:  r.items?.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0) ?? 0,
            total:        r.items?.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0) ?? 0,
            orderTime:    r.createdAt ? new Date(r.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '',
        }));

        const allDone = isAllRoundsDone(mappedRounds);
        const isPaid  = order.orderStatus === 'PAID' || order.orderStatus === 'CLOSED';

        let derivedStatus;
        if (isPaid)                                       derivedStatus = 'Đã Thanh Toán';
        else if (order.orderStatus === 'PAYMENT_WAITING') derivedStatus = 'Chờ Thanh Toán';
        else if (allDone)                                 derivedStatus = 'Sẵn Sàng Thanh Toán';
        else                                              derivedStatus = 'Đang Phục Vụ';

        return {
            id:             `tbl_${idx + 1}`,
            tableId:        tId || null,
            tableNumber,
            area,
            status:         derivedStatus,
            customerName:   order.customer?.name || null,
            staff:          order.restaurantDetails?.serverId ? `L${order.restaurantDetails?.serverId}` : 'N/A',
            isPaid,
            allRoundsDone:  allDone,
            orderStatus:    derivedStatus,
            rawOrderStatus: order.orderStatus,
            orderCode:      order.orderCode || order.id,
            totalAmount:    order.pricing?.totalAmount ?? order.totalAmount ?? 0,
            startTime:      order.createdAt ? new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—',
            orderId:        order.id,
            orderRounds:    mappedRounds,
        };
    });
};

/* ═══════════════════════════════════════════
   HISTORY CHARTS
   ═══════════════════════════════════════════ */
const HistoryCharts = ({ historyFiltered, timeFilter }) => {
    const revenueData = React.useMemo(() => {
        const groups = {};
        historyFiltered.forEach(o => {
            const date = new Date(o.updatedAt || o.createdAt).toLocaleDateString('vi-VN');
            groups[date] = (groups[date] || 0) + parseFloat(o.pricing?.totalAmount || 0);
        });
        
        const sortedLabels = Object.keys(groups).sort((a,b) => {
            const partsA = a.split('/'); const partsB = b.split('/');
            const da = new Date(partsA[2], partsA[1]-1, partsA[0]);
            const db = new Date(partsB[2], partsB[1]-1, partsB[0]);
            return da - db;
        });

        return {
            labels: sortedLabels,
            datasets: [{
                label: 'Doanh thu (VNĐ)',
                data: sortedLabels.map(l => groups[l]),
                backgroundColor: (ctx) => {
                    const chart = ctx.chart;
                    const { ctx: c, chartArea } = chart;
                    if (!chartArea) return '#34d399';
                    const gradient = c.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
                    gradient.addColorStop(0, '#6ee7b7'); // emerald-300
                    gradient.addColorStop(1, '#10b981'); // emerald-500
                    return gradient;
                },
                borderRadius: 6,
            }]
        };
    }, [historyFiltered]);

    const orderData = React.useMemo(() => {
        const groups = {};
        historyFiltered.forEach(o => {
            const d = new Date(o.updatedAt || o.createdAt);
            const key = timeFilter === 'today' ? `${d.getHours()}:00` : d.toLocaleDateString('vi-VN');
            groups[key] = (groups[key] || 0) + 1;
        });

        let sortedLabels = [];
        if (timeFilter === 'today') {
            sortedLabels = Object.keys(groups).sort((a,b) => parseInt(a) - parseInt(b));
        } else {
            sortedLabels = Object.keys(groups).sort((a,b) => {
                const partsA = a.split('/'); const partsB = b.split('/');
                const da = new Date(partsA[2], partsA[1]-1, partsA[0]);
                const db = new Date(partsB[2], partsB[1]-1, partsB[0]);
                return da - db;
            });
        }

        return {
            labels: sortedLabels,
            datasets: [{
                label: 'Số đơn',
                data: sortedLabels.map(l => groups[l]),
                borderColor: '#6366f1', // indigo-500
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#6366f1',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
            }]
        };
    }, [historyFiltered, timeFilter]);

    if (historyFiltered.length === 0) return null;

    const barOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(255,255,255,0.95)', titleColor: '#1f2937', bodyColor: '#6b7280',
                borderColor: '#e5e7eb', borderWidth: 1, padding: 12,
                callbacks: { label: (ctx) => ` Doanh thu: ${new Intl.NumberFormat('vi-VN').format(ctx.raw)}đ` }
            }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 11 } } },
            y: { grid: { color: '#f3f4f6' }, ticks: { color: '#9ca3af', font: { size: 11 }, callback: v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v } }
        }
    };
    
    const lineOptions = {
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
            x: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 11 } } },
            y: { grid: { color: '#f3f4f6' }, ticks: { color: '#9ca3af', font: { size: 11 }, stepSize: 1 } }
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 mb-2">
            
        </div>
    );
};

const OrderItemsPage = () => {
    const [selectedArea, setSelectedArea] = useState('all');
    const [viewMode, setViewMode] = useState('tables');
    const [searchQuery, setSearchQuery] = useState('');
    const [realTables, setRealTables] = useState([]);
    const [areasFromAPI, setAreasFromAPI] = useState([]); // danh sách khu vực thực từ API
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);
    const [orderStatusFilter, setOrderStatusFilter] = useState('all');
    const [expandedRounds, setExpandedRounds] = useState({}); // track thẻ nào đang mở accordion

    // History tab states
    const [historyOrders, setHistoryOrders] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyTimeFilter, setHistoryTimeFilter] = useState('today');
    const [historySearch, setHistorySearch] = useState('');

    // Audio Notification
    const [prevWaitingCount, setPrevWaitingCount] = useState(0);

    const receptionistId = JSON.parse(localStorage.getItem('user') || '{}')?.userId || 'receptionist-staff';

    const fetchDineInOrders = useCallback(async () => {
        setLoading(true);
        try {
            const [openRes, payRes, paidRes, tableRes, areaRes] = await Promise.allSettled([
                orderAPI.getDineInActiveOrders(),
                orderAPI.getPaymentWaitingOrders(),
                orderAPI.getPaidOrders(),
                tableAPI.tables.getAll(),
                tableAPI.areas.getAll(),
            ]);

            const extractArray = (res) => {
                if (res.status !== 'fulfilled') return [];
                const val = res.value?.data ?? res.value;
                if (Array.isArray(val)) return val;
                if (val && Array.isArray(val.data)) return val.data;
                if (val && Array.isArray(val.content)) return val.content;
                return [];
            };

            const open      = extractArray(openRes);
            const pay       = extractArray(payRes);
            const paid      = extractArray(paidRes);
            const tableData = extractArray(tableRes);
            const areaData  = extractArray(areaRes);

            // Build areaMap: areaId → areaName
            const areaMap = {};
            areaData.forEach(a => {
                if (a.id) areaMap[a.id] = a.name || 'Khu khác';
            });

            // Lấy danh sách khu vực duy nhất (từ areas API — đầy đủ nhất)
            const uniqueAreas = areaData
                .map(a => a.name)
                .filter(Boolean)
                .sort();
            setAreasFromAPI(uniqueAreas);

            // Build tableMap: tableId → { name, area }
            const tableMap = {};
            tableData.forEach(t => {
                if (t.id) {
                    tableMap[t.id] = {
                        name: t.name || t.tableCode || t.tableName || `Bàn ${String(t.id).slice(-4).toUpperCase()}`,
                        area: areaMap[t.areaId] || t.area || t.zone || t.section || 'Khu khác',
                    };
                }
            });

            const merged = [...open, ...pay, ...paid]
                .filter(o => o.orderType?.toUpperCase() === 'DINE_IN');

            // Xóa trùng theo orderId
            const seenIds = new Set();
            const unique = merged.filter(o => {
                if (seenIds.has(o.id)) return false;
                seenIds.add(o.id);
                return true;
            });

            setRealTables(apiOrdersToTables(unique, tableMap));
        } catch (err) {
            console.error('Failed to fetch dine-in orders:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch closed/history orders
    const fetchHistoryOrders = useCallback(async () => {
        setHistoryLoading(true);
        try {
            const res = await orderAPI.getOrdersByStatus('CLOSED');
            const val = res?.data ?? res;
            const arr = Array.isArray(val) ? val : (Array.isArray(val?.data) ? val.data : (Array.isArray(val?.content) ? val.content : []));
            const dineInOnly = arr.filter(o => o.orderType?.toUpperCase() === 'DINE_IN');
            setHistoryOrders(dineInOnly);
        } catch (err) {
            console.error('Failed to fetch history orders:', err);
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    // Fetch history when switching to history tab
    useEffect(() => {
        if (viewMode === 'history') {
            fetchHistoryOrders();
        }
    }, [viewMode, fetchHistoryOrders]);

    // Filter history by time
    const getFilteredHistory = () => {
        const now = new Date();
        let filtered = historyOrders;

        if (historyTimeFilter === 'today') {
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            filtered = historyOrders.filter(o => new Date(o.createdAt) >= startOfDay);
        } else if (historyTimeFilter === 'week') {
            const startOfWeek = new Date(now);
            startOfWeek.setDate(now.getDate() - now.getDay());
            startOfWeek.setHours(0, 0, 0, 0);
            filtered = historyOrders.filter(o => new Date(o.createdAt) >= startOfWeek);
        } else if (historyTimeFilter === 'month') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            filtered = historyOrders.filter(o => new Date(o.createdAt) >= startOfMonth);
        }

        if (historySearch.trim()) {
            const q = historySearch.toLowerCase().trim();
            filtered = filtered.filter(o =>
                (o.orderCode || o.id || '').toLowerCase().includes(q) ||
                (o.restaurantDetails?.tableCode || '').toLowerCase().includes(q) ||
                (o.customer?.name || '').toLowerCase().includes(q)
            );
        }

        return filtered.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
    };

    useEffect(() => {
        fetchDineInOrders();
        const interval = setInterval(fetchDineInOrders, 15000);
        return () => clearInterval(interval);
    }, [fetchDineInOrders]);

    const displayTables = realTables;
    // Khu vực: ưu tiên danh sách từ API, fallback từ móc dữ liệu bàn hiện tại
    const areas = areasFromAPI.length > 0
        ? areasFromAPI
        : [...new Set(displayTables.map(t => t.area).filter(Boolean))].sort();

    let filteredTables = selectedArea === 'all'
        ? displayTables
        : displayTables.filter(table => table.area === selectedArea);

    if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        filteredTables = filteredTables.filter(table =>
            table.tableNumber.toLowerCase().includes(query) ||
            (table.customerName ?? '').toLowerCase().includes(query) ||
            (table.area ?? '').toLowerCase().includes(query) ||
            (table.orderCode ?? '').toLowerCase().includes(query) ||
            table.orderRounds?.some(round =>
                round.items?.some(item => (item.name || '').toLowerCase().includes(query))
            )
        );
    }

    // Toggle accordion rounds trong tab "Theo bàn"
    const toggleRounds = (tableId) => {
        setExpandedRounds(prev => ({ ...prev, [tableId]: !prev[tableId] }));
    };

    const handleTablePayment = async (tableNumber, orderId) => {
        if (!orderId) {
            toast.info(`Yêu cầu thanh toán cho bàn ${tableNumber}`);
            return;
        }
        setActionLoading(orderId);
        try {
            await orderAPI.requestPayment(orderId);
            toast.success('Đã báo Bàn sang trạng thái Khách Yêu Cầu Thanh Toán!');
            await fetchDineInOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || `Lỗi khi yêu cầu thanh toán bàn ${tableNumber}`);
        } finally {
            setActionLoading(null);
        }
    };

    const handleConfirmCash = async (tableNumber, orderId, totalAmount, orderCode) => {
        setActionLoading(orderId);
        try {
            // Đảm bảo VAT 10% được chốt đầy đủ trước khi xuất payment record (đặc biệt khi chưa qua bước Waiter checkout)
            try {
                await orderAPI.applyCheckoutFees(orderId, { applyVat: true, tipAmount: 0 });
            } catch (err) {
                console.warn('Lỗi applyCheckoutFees, có thể bỏ qua để tiếp tục thanh toán tiền mặt:', err?.response?.data?.message || err.message);
            }

            const cleanOrderId = String(orderId);
            const amountVal = parseFloat(totalAmount || 0);

            if (amountVal <= 0) {
                toast.error("Số tiền không hợp lệ (phải > 0đ)");
                return;
            }

            await paymentAPI.createPayment({
                orderId: cleanOrderId,
                amount: amountVal,
                orderAmount: amountVal,
                shippingFee: 0,
                method: 'CASH',
                currency: 'VND',
                description: `Thu tiền mặt Đơn bàn: ${orderCode || tableNumber}`,
            });

            await orderAPI.markAsPaid(orderId, 'CASH_PAYMENT', 'CASH');
            
            toast.success(`Đã thu tiền mặt cho Bàn ${tableNumber}!`);
            await fetchDineInOrders();
        } catch (err) {
            toast.error(err?.response?.data?.message || `Lỗi khi xác nhận tiền mặt bàn ${tableNumber}`);
        } finally {
            setActionLoading(null);
        }
    };

    const handleGenerateInvoice = async (tableNumber, isPaid, orderId, tableId, tableObj) => {
        if (!isPaid) {
            toast.warning('Vui lòng thanh toán trước khi xuất hóa đơn!');
            return;
        }
        setActionLoading(orderId);
        try {
            // 1) Tạo hóa đơn ở backend
            const res = await orderAPI.generateInvoice(orderId);
            const invoice = res?.data ?? res;
            
            // 2) Truyền thêm cancelledItems & walletDeduction để hiển thị trên hóa đơn (nếu có)
            let cancelledItems = [];
            let walletDeduction = 0;
            if (tableObj) {
                walletDeduction = tableObj.walletAmount || tableObj.walletDeduction || 0;
                if (tableObj.rounds) {
                    tableObj.rounds.forEach(r => {
                        (r.items || []).forEach(i => {
                            if (i.itemStatus === 'CANCELLED' || i.status === 'CANCELLED') {
                                cancelledItems.push({ name: i.name, qty: i.qty || i.quantity, price: i.price ?? i.unitPrice ?? i.subtotal });
                            }
                        });
                    });
                }
            }
            
            const extraData = { walletDeduction, cancelledItems };
            sessionStorage.setItem('invoice_print', JSON.stringify({ invoice, extraData }));
            
            // 3) Mở tab hóa đơn
            window.open('/invoice-print', '_blank');

            // 4) Đóng order & dọn bàn
            await orderAPI.updateOrderStatus(orderId, 'CLOSED');
            if (tableId) {
                try {
                    await tableAPI.tables.updateStatus(tableId, 'AVAILABLE');
                } catch (e) {
                    console.error("Lỗi dọn bàn:", e);
                }
            }
            toast.success(`Xuất hóa đơn & Dọn bàn cho bàn ${tableNumber} thành công!`);
            await fetchDineInOrders();
        } catch (error) {
            toast.error(error?.response?.data?.message || `Lỗi khi xuất hóa đơn bàn ${tableNumber}`);
        } finally {
            setActionLoading(null);
        }
    };

    const totalTables = filteredTables.length;
    const totalOrderRounds = getTotalOrderRounds(filteredTables);
    const unpaidTables = filteredTables.filter(t => !t.isPaid).length;
    const paidRevenue = filteredTables.filter(t => t.isPaid).reduce((sum, table) => sum + table.totalAmount, 0);

    // Kích hoạt chuông khi có bàn mới sang trạng thái PAYMENT_WAITING
    const waitingCount = displayTables.filter(t => t.rawOrderStatus === 'PAYMENT_WAITING').length;
    useEffect(() => {
        if (waitingCount > prevWaitingCount) {
            try {
                const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
                audio.play().catch(e => console.log('Audio autoplay prevented'));
                toast.info('🔔 Có bàn VỪA BÁO Thu Tiền kìa!', { 
                    timer: 5000,
                });
            } catch (e) { console.error('Audio error', e); }
        }
        setPrevWaitingCount(waitingCount);
    }, [waitingCount, prevWaitingCount]);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-gradient-to-b from-admin-primary-400 to-admin-primary-600 rounded-full"></div>
                    <div>
                        <h1 className="text-xl font-black text-gray-800 uppercase tracking-tight">Đơn hàng tại bàn</h1>
                        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-widest mt-0.5">Quản lý đơn & thanh toán</p>
                    </div>
                </div>
                <button onClick={fetchDineInOrders} disabled={loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50 shadow-sm active:scale-95">
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-admin-primary-400' : 'text-gray-400'}`} />
                    {loading ? 'Đang tải...' : 'Làm mới'}
                </button>
            </div>

            {/* Unified Filters Block */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* View Mode Tabs (Evenly Spaced) */}
                    <div className="flex bg-gray-50/80 p-1 rounded-xl border border-gray-100 lg:w-[450px]">
                        {[
                            { id: 'tables', label: 'Theo bàn' },
                            { id: 'orders', label: 'Tất cả đơn' },
                            { id: 'all',    label: 'Tất cả lượt' },
                            { id: 'history',label: 'Lịch sử', icon: History }
                        ].map(m => (
                            <button
                                key={m.id}
                                onClick={() => setViewMode(m.id)}
                                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${viewMode === m.id
                                    ? 'bg-white text-admin-primary-600 shadow-sm ring-1 ring-gray-100'
                                    : 'text-gray-400 hover:text-gray-600'
                                    }`}
                            >
                                {m.icon && <m.icon className="w-3 h-3" />}
                                {m.label}
                            </button>
                        ))}
                    </div>

                    {/* Area & Search Filters (Only visible when not in history mode) */}
                    {viewMode !== 'history' && (
                        <div className="flex-1 flex flex-col sm:flex-row items-center gap-3">
                            <select
                                value={selectedArea}
                                onChange={(e) => setSelectedArea(e.target.value)}
                                className="w-full sm:w-48 px-3 py-1.5 border border-gray-100 rounded-lg focus:outline-none focus:border-admin-primary-400 text-[11px] font-bold text-gray-600 bg-gray-50/50 hover:bg-gray-50 transition-colors cursor-pointer"
                            >
                                <option value="all">TẤT CẢ KHU VỰC ({displayTables.length})</option>
                                {areas.map(area => (
                                    <option key={area} value={area}>{area.toUpperCase()}</option>
                                ))}
                            </select>

                            <div className="relative flex-1 w-full">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Tìm bàn, khách, món..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-8 py-1.5 border border-gray-100 rounded-lg focus:outline-none focus:border-admin-primary-400 text-[11px] font-bold text-gray-800 bg-gray-50/50 placeholder:text-gray-400"
                                />
                                {searchQuery && (
                                    <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-300 hover:text-gray-500">
                                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {viewMode !== 'history' && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                        { label: 'Bàn đang phục vụ', value: totalTables, unit: 'bàn', icon: Utensils, color: 'text-admin-primary-600', bg: 'bg-admin-primary-50', border: 'border-admin-primary-100' },
                        { label: 'Tổng lượt gọi', value: totalOrderRounds, unit: 'lượt', icon: Receipt, color: 'text-admin-primary-600', bg: 'bg-admin-primary-50', border: 'border-admin-primary-100' },
                        { label: 'Chưa thanh toán', value: unpaidTables, unit: 'cần xử lý', icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', blink: unpaidTables > 0 },
                        { label: 'Doanh thu hôm nay', value: paidRevenue.toLocaleString() + 'đ', unit: 'VNĐ', icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                    ].map((s, idx) => (
                        <div key={idx} className={`${s.bg} border ${s.border} rounded-2xl p-3.5 shadow-sm transition-all hover:scale-[1.02]`}>
                            <div className="flex justify-between items-start mb-1">
                                <div className={`p-1.5 rounded-lg ${s.bg} border border-black/5`}>
                                    <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
                                </div>
                                <span className={`text-xl font-black ${s.color} ${s.blink ? 'animate-pulse' : ''}`}>{s.value}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <p className="text-[9px] text-gray-500 font-black uppercase tracking-wider">{s.label}</p>
                                <p className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${s.bg} ${s.color} border border-black/5`}>{s.unit}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {
                viewMode === 'tables' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredTables.map((table) => {
                            const isPaid = table.isPaid;
                            const allItems = table.orderRounds.flatMap(r => r.items);
                            const isLoading = actionLoading === table.tableNumber || actionLoading === `close-${table.orderId}` || actionLoading === table.orderId;

                            // Kiểm tra rounds xem có thể báo thanh toán chưa
                            const allRoundsDone = table.allRoundsDone;
                            const canRequestPayment = (allRoundsDone || table.rawOrderStatus === 'PAYMENT_WAITING') && !isPaid;

                            // Progress rounds: số round hoàn tất / tổng
                            const doneCount  = table.orderRounds.filter(r => ROUND_DONE_STATUSES.includes(r.status)).length;
                            const totalRounds = table.orderRounds.length;
                            const progressPct = totalRounds > 0 ? (doneCount / totalRounds) * 100 : 0;

                            const iconBg    = isPaid ? 'bg-green-100' : allRoundsDone ? 'bg-amber-100' : 'bg-admin-primary-100';
                            const iconColor = isPaid ? 'text-green-600' : allRoundsDone ? 'text-amber-600' : 'text-admin-primary-600';
                            const badgeBg   = isPaid ? 'bg-green-50'  : allRoundsDone ? 'bg-amber-50'  : 'bg-admin-primary-50';
                            const badgeText = isPaid ? 'text-green-700': allRoundsDone ? 'text-amber-700':'text-admin-primary-700';
                            const borderHover = isPaid ? 'hover:border-green-300' : allRoundsDone ? 'hover:border-amber-300' : 'hover:border-admin-primary-300';

                            // Nhãn hiển thị
                            const statusLabel = isPaid ? 'ĐÃ THANH TOÁN'
                                             : table.rawOrderStatus === 'PAYMENT_WAITING' ? 'CHỜ THANH TOÁN'
                                             : allRoundsDone ? 'SẴN SÀNG THANH TOÁN'
                                             : 'ĐANG PHỤC VỤ';

                            const statusConfig = {
                                ordered:  { label: 'Đã đặt',      cls: 'bg-gray-100 text-gray-700 border-gray-200' },
                                received: { label: 'Đã nhận',     cls: 'bg-admin-primary-100 text-admin-primary-700 border-admin-primary-200' },
                                cooking:  { label: 'Đang nấu',    cls: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
                                served:   { label: 'Đã phục vụ',  cls: 'bg-green-100 text-green-700 border-green-200' },
                            };

                            return (
                                <div
                                    key={table.orderId || table.id}
                                    className={`bg-white rounded-[1.5rem] border-2 shadow-sm transition-all duration-200 flex flex-col overflow-hidden ${
                                        table.rawOrderStatus === 'PAYMENT_WAITING'
                                            ? 'border-amber-400 animate-pulse-border shadow-amber-100'
                                            : allRoundsDone && !isPaid
                                                ? 'border-amber-200'
                                                : 'border-gray-50'
                                    } ${borderHover} hover:shadow-md`}
                                >
                                    <div className="px-4 py-3.5">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className={`w-8 h-8 ${iconBg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                                                {isPaid
                                                    ? <CheckCircle2 className={`w-4 h-4 ${iconColor}`} />
                                                    : allRoundsDone
                                                        ? <CreditCard className={`w-4 h-4 ${iconColor}`} />
                                                        : <Utensils className={`w-4 h-4 ${iconColor}`} />
                                                }
                                            </div>
                                            <div className={`${badgeBg} px-2 py-0.5 rounded-lg text-center border border-black/5`}>
                                                <div className={`text-[8px] font-black ${badgeText} uppercase tracking-wider leading-none`}>
                                                    {statusLabel}
                                                </div>
                                                <div className="text-[8px] text-gray-400 mt-0.5 leading-none font-bold">
                                                    {doneCount}/{totalRounds} LƯỢT XONG
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-baseline justify-between">
                                            <h3 className="text-xl font-black text-gray-800 tracking-tight">{table.tableNumber}</h3>
                                            <p className="text-[10px] font-bold text-gray-400 uppercase">{table.area}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mt-0.5 mb-2">
                                            <User className="w-3 h-3" />
                                            <span className="truncate">{table.customerName || 'Khách vãng lai'}</span>
                                        </div>

                                        {/* Progress bar rounds */}
                                        {totalRounds > 0 && !isPaid && (
                                            <div className="mb-3">
                                                <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                                                    <span>Tiến độ lượt gọi</span>
                                                    <span className={`font-semibold ${
                                                        allRoundsDone ? 'text-amber-600' : 'text-admin-primary-500'
                                                    }`}>{doneCount}/{totalRounds}</span>
                                                </div>
                                                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                            allRoundsDone ? 'bg-amber-400' : 'bg-admin-primary-400'
                                                        }`}
                                                        style={{ width: `${progressPct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between text-xs text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <Clock className="w-3.5 h-3.5 text-admin-primary-400" />
                                                {table.startTime || '—'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="h-px bg-gray-100 mx-5" />

                                    <div className="p-5 flex-1 space-y-4">
                                        {/* Danh sách món chia theo từng lượt */}
                                        <div>
                                            <div className="flex items-center gap-2 mb-2">
                                                <ChefHat className="w-3.5 h-3.5 text-admin-primary-500" />
                                                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                    Món đã gọi · {allItems.length} món
                                                </span>
                                                {table.orderRounds.length > 1 && (
                                                    <button
                                                        onClick={() => toggleRounds(table.orderId)}
                                                        className="ml-auto text-xs text-admin-primary-500 hover:underline"
                                                    >
                                                        {expandedRounds[table.orderId] ? 'Thu gọn' : 'Xem theo lượt'}
                                                    </button>
                                                )}
                                            </div>

                                            {/* Chế độ mặc định: gộp tất cả món */}
                                            {!expandedRounds[table.orderId] && (
                                                <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                                                    {allItems.map((item, idx) => (
                                                        <div key={idx} className="flex justify-between items-center text-sm py-1.5 border-b border-gray-50 last:border-0">
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                <span className={`w-5 h-5 rounded-full ${iconBg} flex items-center justify-center text-[10px] font-bold ${iconColor} flex-shrink-0`}>
                                                                    {item.quantity}
                                                                </span>
                                                                <span className="text-gray-700 truncate">{item.name}</span>
                                                            </div>
                                                            <span className="font-semibold text-gray-800 ml-2 flex-shrink-0 text-xs">
                                                                {((item.price || 0) * (item.quantity || 1)).toLocaleString()}đ
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {allItems.length === 0 && (
                                                        <p className="text-xs text-gray-400 italic">Chưa có món nào</p>
                                                    )}
                                                </div>
                                            )}

                                            {/* Chế độ xem theo từng lượt */}
                                            {expandedRounds[table.orderId] && (
                                                <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                                                    {table.orderRounds.map(round => {
                                                        const isDoneRound = ROUND_DONE_STATUSES.includes(round.status);
                                                        return (
                                                            <div key={round.orderId} className={`rounded-xl border p-2 ${
                                                                isDoneRound ? 'border-green-100 bg-green-50/50' : 'border-orange-100 bg-orange-50/30'
                                                            }`}>
                                                                <div className="flex items-center justify-between mb-1.5">
                                                                    <span className="text-xs font-bold text-admin-primary-700">
                                                                        Lượt #{round.roundNumber}
                                                                        {round.orderTime && <span className="text-gray-400 font-normal ml-1">· {round.orderTime}</span>}
                                                                    </span>
                                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                                                                        isDoneRound ? 'bg-green-50 text-green-700 border-green-200' : 'bg-orange-50 text-orange-700 border-orange-200'
                                                                    }`}>
                                                                        {round.statusLabel}
                                                                    </span>
                                                                </div>
                                                                {round.items.length === 0 && (
                                                                    <p className="text-xs text-gray-400 italic">Không có món</p>
                                                                )}
                                                                {round.items.map((item, ii) => (
                                                                    <div key={ii} className="flex justify-between items-center text-xs py-1 border-b border-gray-100 last:border-0">
                                                                        <span className="text-gray-700">
                                                                            <span className="font-bold text-admin-primary-600">{item.quantity}x</span>{' '}{item.name}
                                                                        </span>
                                                                        <span className="text-gray-600 font-medium">
                                                                            {((item.price || 0) * (item.quantity || 1)).toLocaleString()}đ
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>

                                        <div className="bg-gradient-to-br from-admin-primary-50 to-admin-secondary-50 rounded-xl p-3 border border-admin-primary-100">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-semibold text-admin-primary-700 flex items-center gap-1">
                                                    <Clock className="w-3.5 h-3.5" /> Lịch sử gọi
                                                </span>
                                                <span className="text-[10px] font-bold px-2 py-0.5 bg-admin-primary-100 text-admin-primary-700 rounded-full">
                                                    {table.orderRounds.length} lượt
                                                </span>
                                            </div>
                                            <div className="max-h-28 overflow-y-auto space-y-1.5 pr-0.5">
                                                {table.orderRounds.map((round) => {
                                                    const isDoneRound = ROUND_DONE_STATUSES.includes(round.status);
                                                    const roundCls = isDoneRound
                                                        ? 'bg-white border-green-100'
                                                        : 'bg-white border-amber-100 animate-pulse-slow';
                                                    const labelCls = isDoneRound ? 'text-green-700 bg-green-50 border-green-200' : 'text-orange-700 bg-orange-50 border-orange-200';
                                                    return (
                                                        <div key={round.orderId} className={`flex items-center justify-between text-xs rounded-lg px-2.5 py-2 border ${roundCls}`}>
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-admin-primary-700 font-bold">#{round.roundNumber}</span>
                                                                <span className="text-gray-400">·</span>
                                                                <span className="text-gray-500">{round.orderTime}</span>
                                                            </div>
                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${labelCls}`}>
                                                                {round.statusLabel}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="px-4 py-3 bg-gray-50 border-t-2 border-gray-100 mt-auto">
                                        <div className="flex items-center justify-between mb-2.5">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">TỔNG CỘNG</span>
                                            <span className={`text-lg font-black ${
                                                isPaid ? 'text-green-600' : allRoundsDone ? 'text-amber-600' : 'text-admin-primary-600'
                                            }`}>
                                                {table.totalAmount.toLocaleString()}đ
                                            </span>
                                        </div>

                                        <div className="space-y-2">
                                            {/* Còn round chưa xong — chỉ hiện thông báo "đang phục vụ" */}
                                            {!isPaid && !allRoundsDone && table.rawOrderStatus !== 'PAYMENT_WAITING' && (
                                                <div className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-admin-primary-50 border border-admin-primary-100 text-admin-primary-700 rounded-xl text-[11px] font-bold uppercase tracking-tight">
                                                    <Utensils className="w-3.5 h-3.5" />
                                                    Đang phục vụ ({doneCount}/{totalRounds})
                                                </div>
                                            )}

                                            {/* Tất cả rounds xong → có thể báo thanh toán */}
                                            {(table.rawOrderStatus === 'OPENING' && allRoundsDone) && (
                                                <button
                                                    onClick={() => handleTablePayment(table.tableNumber, table.orderId)}
                                                    disabled={isLoading}
                                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:shadow-lg hover:from-orange-600 hover:to-orange-700 transition-all text-[11px] font-black uppercase tracking-wider disabled:opacity-60 shadow-sm"
                                                >
                                                    <CreditCard className="w-3.5 h-3.5" />
                                                    {isLoading ? '...' : 'Báo Thanh Toán'}
                                                </button>
                                            )}

                                            {table.rawOrderStatus === 'PAYMENT_WAITING' && (
                                                <button
                                                    onClick={() => handleConfirmCash(table.tableNumber, table.orderId, table.totalAmount, table.orderCode)}
                                                    disabled={isLoading}
                                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:shadow-lg hover:from-emerald-600 hover:to-emerald-700 transition-all text-[11px] font-black uppercase tracking-wider disabled:opacity-60 shadow-sm animate-bounce-subtle"
                                                >
                                                    <DollarSign className="w-3.5 h-3.5" />
                                                    {isLoading ? '...' : 'Đã Nhận Tiền'}
                                                </button>
                                            )}

                                            {table.isPaid && (
                                                <button
                                                    onClick={() => handleGenerateInvoice(table.tableNumber, table.isPaid, table.orderId, table.tableId, table)}
                                                    disabled={isLoading}
                                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-xl hover:shadow-lg hover:from-admin-primary-600 hover:to-admin-primary-700 transition-all text-[11px] font-black uppercase tracking-wider disabled:opacity-60 shadow-sm"
                                                >
                                                    <FileText className="w-3.5 h-3.5" />
                                                    {isLoading ? '...' : 'Xuất hóa đơn'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )
            }

            {viewMode === 'orders' && (() => {
                const statusFiltered = orderStatusFilter === 'unpaid'
                    ? filteredTables.filter(t => !t.isPaid)
                    : orderStatusFilter === 'paid'
                        ? filteredTables.filter(t => t.isPaid)
                        : filteredTables;

                const ORDER_STATUS_STYLE = {
                    OPENING:         { label: 'Đang phục vụ',    cls: 'bg-admin-primary-100 text-admin-primary-700 border-admin-primary-200' },
                    PAYMENT_WAITING: { label: 'Chờ thanh toán',  cls: 'bg-amber-100 text-amber-700 border-amber-200' },
                    PAID:            { label: 'Đã thanh toán',   cls: 'bg-green-100 text-green-700 border-green-200' },
                    CLOSED:          { label: 'Đã đóng',         cls: 'bg-gray-100 text-gray-600 border-gray-200' },
                };
                const getOrderStatus = (t) => {
                    const key = t.orderStatus || (t.isPaid ? 'PAID' : 'OPENING');
                    return ORDER_STATUS_STYLE[key] || { label: key, cls: 'bg-gray-100 text-gray-600 border-gray-200' };
                };

                return (
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-4 flex items-center gap-3 flex-wrap">
                            <span className="text-sm font-semibold text-gray-600">Lọc trạng thái:</span>
                            {[
                                { id: 'all',    label: 'Tất cả',          count: filteredTables.length },
                                { id: 'unpaid', label: 'Chưa thanh toán', count: filteredTables.filter(t => !t.isPaid).length },
                                { id: 'paid',   label: 'Đã thanh toán',   count: filteredTables.filter(t => t.isPaid).length },
                            ].map(f => (
                                <button key={f.id}
                                    onClick={() => setOrderStatusFilter(f.id)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all border ${
                                        orderStatusFilter === f.id
                                            ? 'bg-admin-primary-500 text-white border-admin-primary-500 shadow-sm'
                                            : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                                    }`}>
                                    {f.label}
                                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                                        orderStatusFilter === f.id ? 'bg-white/25 text-white' : 'bg-gray-200 text-gray-600'
                                    }`}>{f.count}</span>
                                </button>
                            ))}
                            <span className="ml-auto text-xs text-gray-400 font-medium">{statusFiltered.length} đơn</span>
                        </div>

                        <div className="flex items-center gap-3 px-1">
                            <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-admin-primary-500 to-admin-primary-600 inline-block" />
                            <h3 className="text-base font-extrabold text-gray-900">Danh sách đơn hàng</h3>
                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-admin-primary-100 text-admin-primary-700 border border-admin-primary-200">
                                {statusFiltered.length}
                            </span>
                        </div>

                        {statusFiltered.length === 0 ? (
                            <div className="bg-admin-primary-50 rounded-2xl p-12 text-center border-2 border-admin-primary-100">
                                <div className="w-16 h-16 bg-admin-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <Utensils className="w-8 h-8 text-admin-primary-300" />
                                </div>
                                <p className="text-gray-500 font-medium">Không có đơn hàng nào</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {statusFiltered.map((table) => {
                                    const st = getOrderStatus(table);
                                    const allItems = table.orderRounds.flatMap(r => r.items);
                                    const isLoading = actionLoading === table.orderId || actionLoading === `close-${table.orderId}`;
                                    return (
                                        <div key={table.orderId || (table.tableNumber + "_" + table.area)}
                                            className={`bg-white rounded-2xl border-2 shadow-sm hover:shadow-md transition-all ${
                                                table.isPaid ? 'border-green-100' : 'border-gray-100 hover:border-admin-primary-200'
                                            }`}>
                                            <div className="flex flex-col md:flex-row md:items-center gap-0">
                                                <div className={`w-full md:w-1.5 md:self-stretch rounded-tl-2xl rounded-tr-2xl md:rounded-tr-none md:rounded-bl-2xl flex-shrink-0 min-h-[8px] ${
                                                    table.isPaid ? 'bg-green-400' : 'bg-gradient-to-b from-admin-primary-400 to-admin-primary-500'
                                                }`} />
                                                <div className="flex-1 p-5 flex flex-col md:flex-row md:items-center gap-4">
                                                    <div className="flex items-center gap-3 min-w-[110px]">
                                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                                            table.isPaid ? 'bg-green-100' : 'bg-admin-primary-100'
                                                        }`}>
                                                            {table.isPaid
                                                                ? <CheckCircle2 className="w-6 h-6 text-green-600" />
                                                                : <Utensils className="w-6 h-6 text-admin-primary-600" />
                                                            }
                                                        </div>
                                                        <div>
                                                            <p className="text-lg font-extrabold text-gray-900">{table.tableNumber}</p>
                                                            <p className="text-xs text-gray-500 font-medium">{table.area}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-semibold text-gray-800 truncate">{table.customerName || 'Khách'}</p>
                                                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${st.cls}`}>
                                                                {st.label}
                                                            </span>
                                                            <span className="text-xs text-gray-400">
                                                                {table.orderRounds.length} lượt · {table.startTime || '—'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="hidden lg:block min-w-[160px] max-w-[200px]">
                                                        <p className="text-xs font-semibold text-gray-500 mb-1">Món đã gọi</p>
                                                        <div className="space-y-0.5">
                                                            {allItems.slice(0, 3).map((item, idx) => (
                                                                <p key={idx} className="text-xs text-gray-700 truncate">
                                                                    <span className="font-semibold text-admin-primary-600">{item.quantity}x</span> {item.name}
                                                                </p>
                                                            ))}
                                                            {allItems.length > 3 && (
                                                                <p className="text-xs text-gray-400 font-medium">+{allItems.length - 3} món khác</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="text-right min-w-[100px]">
                                                        <p className="text-xs text-gray-400 font-medium mb-0.5">Tổng cộng</p>
                                                        <p className={`text-xl font-extrabold ${
                                                            table.isPaid ? 'text-green-600' : 'text-gray-900'
                                                        }`}>{table.totalAmount.toLocaleString()}đ</p>
                                                    </div>
                                                    <div className="flex flex-col gap-2 min-w-[140px]">
                                                    {table.rawOrderStatus === 'OPENING' && (table.allRoundsDone || table.orderRounds.length === 0) && (
                                                            <button
                                                                onClick={() => handleTablePayment(table.tableNumber, table.orderId)}
                                                                disabled={isLoading}
                                                                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:shadow-lg hover:from-orange-600 hover:to-orange-700 transition-all text-sm font-semibold disabled:opacity-60"
                                                            >
                                                                <CreditCard className="w-4 h-4" />
                                                                {isLoading ? 'Đang...' : 'Báo Thanh Toán'}
                                                            </button>
                                                        )}
                                                        {table.rawOrderStatus === 'PAYMENT_WAITING' && (
                                                            <button
                                                                onClick={() => handleConfirmCash(table.tableNumber, table.orderId, table.totalAmount, table.orderCode)}
                                                                disabled={isLoading}
                                                                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:shadow-lg hover:from-emerald-600 hover:to-emerald-700 transition-all text-sm font-semibold disabled:opacity-60"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                                {isLoading ? 'Đang...' : 'Đã Nhận Tiền'}
                                                            </button>
                                                        )}
                                                        {table.isPaid && (
                                                            <button
                                                                onClick={() => handleGenerateInvoice(table.tableNumber, table.isPaid, table.orderId, table.tableId, table)}
                                                                disabled={isLoading}
                                                                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-xl hover:shadow-lg hover:from-admin-primary-600 hover:to-admin-primary-700 transition-all text-sm font-semibold disabled:opacity-60"
                                                            >
                                                                <FileText className="w-4 h-4" />
                                                                {isLoading ? 'Đang xử lý...' : 'Xuất hóa đơn'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })()}

            {/* All Order Rounds View */}
            {
                viewMode === 'all' && (
                    <div className="bg-white rounded-2xl border-2 border-gray-100 overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gradient-to-r from-admin-primary-50 to-pink-50 border-b-2 border-admin-primary-100">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Mã đơn</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Bàn</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Lượt</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Khu vực</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Trạng thái</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Giờ gọi</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Món ăn</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Tổng tiền</th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Khách hàng</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredTables.flatMap((table) =>
                                        table.orderRounds.map((round) => {
                                            const isDoneRound = ROUND_DONE_STATUSES.includes(round.status);
                                            const roundBadgeCls = isDoneRound
                                                ? 'bg-green-100 text-green-700'
                                                : ['COOKING', 'READY'].includes(round.status)
                                                    ? 'bg-yellow-100 text-yellow-700'
                                                    : ['PENDING', 'CONFIRMED'].includes(round.status)
                                                        ? 'bg-admin-primary-100 text-admin-primary-700'
                                                        : 'bg-gray-100 text-gray-600';

                                            return (
                                                <tr key={`${table.orderId || table.tableNumber}-${round.orderId || round.roundNumber}`} className={`hover:bg-admin-primary-50 transition-colors ${table.isPaid ? 'bg-green-50' : ''}`}>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className="text-sm font-semibold text-gray-800">#{round.orderId}</span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-sm font-medium text-gray-800">{table.tableNumber}</p>
                                                            {table.isPaid && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className="text-xs bg-admin-primary-100 text-admin-primary-700 px-2.5 py-1 rounded-full font-semibold">
                                                            Lượt {round.roundNumber}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                        {table.area}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${roundBadgeCls}`}>
                                                            {round.statusLabel}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                        {round.orderTime}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="text-xs text-gray-600">
                                                            {round.items.map((item, idx) => (
                                                                <div key={idx}>
                                                                    <span className="font-semibold text-admin-primary-600">{item.quantity}x</span>{' '}
                                                                    {item.name}
                                                                    {item.price > 0 && (
                                                                        <span className="text-gray-400 ml-1">({((item.price || 0) * (item.quantity || 1)).toLocaleString()}đ)</span>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className="text-sm font-bold text-admin-primary-600">
                                                            {(round.totalAmount ?? round.total ?? 0).toLocaleString()}đ
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                        {table.customerName}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )
            }

            {/* Rỗng thì ra mà ra là sai ... */}
            {
                viewMode !== 'history' && filteredTables.length === 0 && (
                    <div className="bg-admin-primary-50 rounded-2xl p-12 text-center border-2 border-admin-primary-100">
                        <div className="w-16 h-16 bg-admin-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <Utensils className="w-8 h-8 text-admin-primary-300" />
                        </div>
                        <p className="text-gray-500 font-medium">Không có bàn nào trong khu vực này</p>
                    </div>
                )
            }

            {/* ═══════════ HISTORY TAB ═══════════ */}
            {viewMode === 'history' && (() => {
                const historyFiltered = getFilteredHistory();
                const historyRevenue = historyFiltered.reduce((s, o) => s + parseFloat(o.pricing?.totalAmount || 0), 0);
                return (
                    <div className="space-y-5">
                        {/* Filter & Stats Row */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            {/* Time filter & Search bar */}
                            <div className="lg:col-span-2 bg-white rounded-2xl p-5 border-2 border-gray-100 shadow-sm flex flex-col justify-center">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-admin-primary-100 rounded-xl flex items-center justify-center">
                                            <Calendar className="w-5 h-5 text-admin-primary-400" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-gray-800">Lọc theo thời gian</h3>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {[
                                        { key: 'today', label: 'Hôm nay' },
                                        { key: 'week', label: 'Tuần này' },
                                        { key: 'month', label: 'Tháng này' },
                                        { key: 'all', label: 'Tất cả' },
                                    ].map(f => (
                                        <button
                                            key={f.key}
                                            onClick={() => setHistoryTimeFilter(f.key)}
                                            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${historyTimeFilter === f.key
                                                ? 'bg-admin-primary-500 text-white shadow-sm'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                }`}
                                        >
                                            {f.label}
                                        </button>
                                    ))}
                                </div>
                                {/* Search in history */}
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center shrink-0 border border-gray-100">
                                        <Search className="w-4 h-4 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Tìm mã đơn, bàn, tên khách..."
                                        value={historySearch}
                                        onChange={(e) => setHistorySearch(e.target.value)}
                                        className="flex-1 px-4 py-2 border-2 border-gray-100 rounded-xl focus:outline-none focus:border-admin-primary-400 text-sm transition-colors text-gray-700 font-medium"
                                    />
                                </div>
                            </div>

                            {/* Total Orders Card */}
                            <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-6 flex flex-col items-center justify-center text-center">
                                <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-admin-primary-50 text-admin-primary-600 mb-4">
                                    <Receipt className="w-8 h-8" />
                                </div>
                                <h3 className="text-gray-500 font-medium text-sm">Tổng đơn hàng</h3>
                                <p className="text-4xl font-black text-admin-primary-600 mt-2">{historyFiltered.length}</p>
                            </div>
                        </div>

                        {/* Charts */}
                        {historyFiltered.length > 0 && (
                            <HistoryCharts historyFiltered={historyFiltered} timeFilter={historyTimeFilter} />
                        )}

                        {/* Loading */}
                        {historyLoading && (
                            <div className="flex items-center justify-center py-12">
                                <RefreshCw className="w-6 h-6 text-admin-primary-400 animate-spin" />
                                <span className="ml-3 text-gray-500 font-medium">Đang tải lịch sử...</span>
                            </div>
                        )}

                        {/* History table */}
                        {!historyLoading && historyFiltered.length > 0 && (
                            <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Mã đơn</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Bàn</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Món</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng tiền</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Thanh toán</th>
                                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Thời gian</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-100">
                                            {historyFiltered.map((order) => {
                                                const items = (order.orderRounds || []).flatMap(r => r.items || []);
                                                const totalAmount = parseFloat(order.pricing?.totalAmount || 0);
                                                const payMethod = order.paymentMethod || order.payment_method || '—';
                                                const closedAt = order.updatedAt || order.createdAt;
                                                return (
                                                    <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-4 py-3">
                                                            <span className="text-sm font-bold text-admin-primary-600">{order.orderCode || order.id?.slice(-8)}</span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className="text-sm font-medium text-gray-800">{order.restaurantDetails?.tableCode || order.restaurantDetails?.tableId?.slice(-4) || '—'}</span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="text-xs text-gray-600 max-w-[200px]">
                                                                {items.slice(0, 3).map((item, idx) => (
                                                                    <div key={idx} className="truncate">{item.quantity}x {item.name || item.menuItemName}</div>
                                                                ))}
                                                                {items.length > 3 && <span className="text-gray-400">+{items.length - 3} món khác</span>}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className="text-sm font-bold text-emerald-600">{totalAmount.toLocaleString()}đ</span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                                                                payMethod === 'CASH' ? 'bg-gray-100 text-gray-700' :
                                                                payMethod === 'VNPAY' ? 'bg-blue-50 text-blue-700' :
                                                                payMethod === 'SEPAY' ? 'bg-green-50 text-green-700' :
                                                                payMethod === 'MOMO' ? 'bg-pink-50 text-pink-700' :
                                                                'bg-gray-50 text-gray-500'
                                                            }`}>
                                                                {payMethod}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="text-xs text-gray-500">
                                                                <div>{new Date(closedAt).toLocaleDateString('vi-VN')}</div>
                                                                <div className="text-gray-400">{new Date(closedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Empty state */}
                        {!historyLoading && historyFiltered.length === 0 && (
                            <div className="bg-admin-primary-50 rounded-2xl p-12 text-center border-2 border-admin-primary-100">
                                <div className="w-16 h-16 bg-admin-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <History className="w-8 h-8 text-admin-primary-300" />
                                </div>
                                <p className="text-gray-500 font-medium">Chưa có đơn nào trong khoảng thời gian này</p>
                            </div>
                        )}
                    </div>
                );
            })()}
        </div>
    );
};

export default OrderItemsPage;

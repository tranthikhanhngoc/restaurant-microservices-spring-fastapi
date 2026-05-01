import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdTableRestaurant } from 'react-icons/md';
import { FaClock, FaUsers, FaCreditCard, FaCheckCircle, FaUtensils, FaBroom } from 'react-icons/fa';
import tableAPI from '../../../../services/tableAPI';
import { orderAPI } from '../../../../services/orderAPI';
import paymentAPI from '../../../../services/paymentAPI';
import AreaCard from '../../Receptionist/components/tablemap/AreaCard';
import { transformArea } from '../../../../services/tableAPI';
import reservationAPI from '../../../../services/reservationAPI';
import WaiterCheckoutModal from '../components/WaiterCheckoutModal';
import { toast } from '../../../../utils/toast';

const fmt = (n) => (n || 0).toLocaleString('vi-VN') + '₫';

const statusConfig = {
    available: { label: 'Trống', bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-400', cardBg: 'bg-white hover:bg-emerald-50/40' },
    occupied: { label: 'Có khách', bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', dot: 'bg-orange-400', cardBg: 'bg-white hover:bg-orange-50/40' },
    reserved: { label: 'Đặt trước', bg: 'bg-admin-primary-50', border: 'border-admin-primary-200', text: 'text-admin-primary-700', dot: 'bg-admin-primary-400', cardBg: 'bg-white hover:bg-admin-primary-50/40' },
    payment_waiting: { label: 'Chờ thanh toán', bg: 'bg-purple-50', border: 'border-purple-300', text: 'text-purple-700', dot: 'bg-purple-500', cardBg: 'bg-purple-50/30 hover:bg-purple-50/60' },
    dirty: { label: 'Đang dọn dẹp', bg: 'bg-gray-100', border: 'border-gray-300', text: 'text-gray-600', dot: 'bg-gray-400', cardBg: 'bg-gray-50/50 hover:bg-gray-100' },
};

const orderStatusLabel = {
    PENDING: 'Chờ xác nhận',
    CONFIRMED: 'Đã xác nhận',
    COOKING: 'Đang nấu',
    READY: 'Sẵn sàng',
    SERVING: 'Đang phục vụ',
    COMPLETED: 'Hoàn thành',
    OPENING: 'Đang phục vụ',
    PAYMENT_WAITING: 'Chờ thanh toán',
    PAID: 'Đã thanh toán',
};

const FILTERS = ['Tất cả', 'Trống', 'Có khách', 'Chờ thanh toán', 'Đặt trước', 'Đang dọn dẹp'];

const TablesPage = () => {
    const navigate = useNavigate();
    const [filter, setFilter] = useState('Tất cả');
    const [tables, setTables] = useState([]);
    const [areas, setAreas] = useState([]);
    const [activeArea, setActiveArea] = useState(null);
    const [checkoutData, setCheckoutData] = useState(null);

    const fetchData = useCallback(async () => {
        try {
            const today = new Date().toISOString().split('T')[0];
            const [areasRes, tableRes, openingRes, paymentWaitingRes, paidRes, reservationRes] = await Promise.allSettled([
                tableAPI.areas.getAll(),
                tableAPI.tables.getAll(),
                orderAPI.getDineInActiveOrders(),
                orderAPI.getPaymentWaitingOrders(),
                orderAPI.getPaidOrders(),
                reservationAPI.reservations.getByDate(today)
            ]);

            const areasData = areasRes.status === 'fulfilled' ? (areasRes.value?.data || areasRes.value || []) : [];
            const transformedAreas = areasData.map(transformArea);
            setAreas(transformedAreas);

            const tableData = tableRes.status === 'fulfilled' ? (tableRes.value?.data || tableRes.value || []) : [];
            const openingOrders = openingRes.status === 'fulfilled' ? (openingRes.value?.data || openingRes.value || []) : [];
            const paymentOrders = paymentWaitingRes.status === 'fulfilled' ? (paymentWaitingRes.value?.data || paymentWaitingRes.value || []) : [];
            const paidOrders = paidRes.status === 'fulfilled' ? (paidRes.value?.data || paidRes.value || []) : [];
            const reservations = reservationRes.status === 'fulfilled' ? (reservationRes.value?.data || reservationRes.value || []) : [];

            // Merge both order lists, deduplicate by id
            const allActiveOrders = [...openingOrders, ...paymentOrders];
            const seenIds = new Set();
            const activeOrders = allActiveOrders.filter(o => {
                if (seenIds.has(o.id)) return false;
                seenIds.add(o.id);
                return true;
            });

            const merged = tableData.map(t => {
                // LOGIC TRẠNG THÁI MỚI (ƯU TIÊN):
                // 1. Mặc định là available
                let frontendStatus = 'available';

                // 2. Kiểm tra đặt trước (Reserved)
                const isReserved = reservations.find(r => 
                    r.tableId === t.id && r.status === 'CONFIRMED'
                );
                if (isReserved) frontendStatus = 'reserved';

                // 3. Kiểm tra đơn hàng đang hoạt động (Occupied / Payment Waiting)
                const tableOrder = activeOrders.find(o =>
                    String(o.restaurantDetails?.tableId) === String(t.id) &&
                    o.orderStatus !== 'CLOSED' &&
                    o.orderStatus !== 'PAID'
                );

                if (tableOrder) {
                    if (tableOrder.orderStatus === 'PAYMENT_WAITING') frontendStatus = 'payment_waiting';
                    else frontendStatus = 'occupied';
                }

                // 4. Kiểm tra trạng thái đang dọn dẹp (Dirty - 5 phút sau khi thanh toán)
                const lastPaidOrder = paidOrders.find(o => String(o.restaurantDetails?.tableId) === String(t.id));
                if (lastPaidOrder) {
                    const paidAt = new Date(lastPaidOrder.updatedAt || lastPaidOrder.createdAt);
                    const diffMinutes = Math.floor((new Date() - paidAt) / 60000);
                    
                    // Nếu vừa thanh toán xong chưa quá 5 phút -> dirty
                    // Lưu ý: dirty có ưu tiên cao hơn reserved nhưng thấp hơn occupied
                    if (diffMinutes >= 0 && diffMinutes < 5 && frontendStatus !== 'occupied' && frontendStatus !== 'payment_waiting') {
                        frontendStatus = 'dirty';
                    }
                }

                let guests = 0;
                let elapsed = null;
                let orderStatus = null;
                let total = null;
                let allRoundsFinished = true;

                if (tableOrder) {
                    guests = tableOrder.restaurantDetails?.customerCount || 2;
                    const diff = Math.floor((new Date() - new Date(tableOrder.createdAt)) / 60000);
                    elapsed = `${Math.max(0, diff)} phút`;

                    orderStatus = tableOrder.orderStatus;
                    if (tableOrder.orderRounds && tableOrder.orderRounds.length > 0) {
                        const sortedRounds = [...tableOrder.orderRounds].sort((a, b) => b.roundId - a.roundId);
                        orderStatus = sortedRounds[0].status || tableOrder.orderStatus;
                        allRoundsFinished = tableOrder.orderRounds.every(r => ['COMPLETED', 'CANCELLED'].includes((r.status || '').toUpperCase()));
                    }

                    if (tableOrder.pricing?.totalAmount) {
                        total = parseFloat(tableOrder.pricing.totalAmount);
                    } else if (tableOrder.pricing?.subtotal) {
                        total = parseFloat(tableOrder.pricing.subtotal);
                    } else {
                        let computed = 0;
                        (tableOrder.orderRounds || []).forEach(round => {
                            if ((round.status || '').toUpperCase() !== 'CANCELLED') {
                                (round.items || []).forEach(item => {
                                    computed += (item.price || 0) * (item.quantity || 1);
                                });
                            }
                        });
                        total = computed > 0 ? computed : null;
                    }
                }

                const shortName = t.name && t.name !== t.id ? t.name : t.id.substring(0, 4).toUpperCase();

                return {
                    id: t.id,
                    code: `Bàn ${shortName}`,
                    tableNumber: shortName,
                    status: frontendStatus,
                    guests,
                    elapsed,
                    orderStatus,
                    orderId: tableOrder?.id || null,
                    total,
                    allRoundsFinished,
                    reservedAt: isReserved ? isReserved.reservationTime : null,
                    areaId: t.areaId
                };
            });

            setTables(merged);

            setActiveArea(prev => prev || (transformedAreas.length > 0 ? transformedAreas[0].id : null));
        } catch (e) {
            console.error(e);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 15000);
        return () => clearInterval(interval);
    }, [fetchData]);

    const filterMap = {
        'Tất cả': null,
        'Trống': 'available',
        'Có khách': 'occupied',
        'Chờ thanh toán': 'payment_waiting',
        'Đặt trước': 'reserved',
        'Đang dọn dẹp': 'dirty',
    };

    const areaTables = activeArea ? tables.filter(t => t.areaId === activeArea) : tables;

    const activeFloorTables = filterMap[filter]
        ? areaTables.filter(t => t.status === filterMap[filter])
        : areaTables;

    const counts = {
        available: areaTables.filter(t => t.status === 'available').length,
        occupied: areaTables.filter(t => t.status === 'occupied').length,
        reserved: areaTables.filter(t => t.status === 'reserved').length,
        payment_waiting: areaTables.filter(t => t.status === 'payment_waiting').length,
        dirty: areaTables.filter(t => t.status === 'dirty').length,
    };

    return (
        <div className="space-y-4 sm:space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif] px-1 sm:px-0">

            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Bàn ăn</h1>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Tổng quan trạng thái tất cả bàn.</p>
                </div>
            </div>

            {/* Area Grid Map */}
            {areas.length > 0 && (
                <div className="flex overflow-x-auto gap-2 sm:gap-3 pb-2 snap-x hide-scrollbar -mx-1 px-1">
                    {areas.map((area) => (
                        <div key={area.id} className="min-w-[200px] sm:min-w-[260px] md:min-w-0 md:flex-1 snap-start shrink-0">
                            <AreaCard
                                area={area}
                                tables={tables.filter(t => t.areaId === area.id)}
                                onClick={() => setActiveArea(area.id)}
                                isActive={area.id === activeArea}
                                className="h-20 sm:h-24 md:h-32"
                            />
                        </div>
                    ))}
                </div>
            )}

            {/* Summary stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 sm:gap-3">
                {[
                    { label: 'Trống', count: counts.available, dot: 'bg-emerald-400', text: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-100' },
                    { label: 'Có khách', count: counts.occupied, dot: 'bg-orange-400', text: 'text-orange-700', bg: 'bg-orange-50 border-orange-100' },
                    { label: 'Đặt trước', count: counts.reserved, dot: 'bg-admin-primary-400', text: 'text-admin-primary-700', bg: 'bg-admin-primary-50 border-admin-primary-100' },
                    { label: 'Chờ TT', count: counts.payment_waiting, dot: 'bg-purple-500', text: 'text-purple-700', bg: 'bg-purple-50 border-purple-100' },
                    { label: 'Dọn dẹp', count: counts.dirty, dot: 'bg-gray-400', text: 'text-gray-700', bg: 'bg-gray-50 border-gray-100' },
                ].map(s => (
                    <div key={s.label} className={`rounded-xl sm:rounded-2xl border p-2 sm:p-4 flex items-center gap-2 sm:gap-3 ${s.bg}`}>
                        <span className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${s.dot} flex-shrink-0`} />
                        <div>
                            <p className="text-lg sm:text-2xl font-extrabold text-gray-900">{s.count}</p>
                            <p className={`text-[10px] sm:text-xs font-semibold ${s.text}`}>{s.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 hide-scrollbar">
                {FILTERS.map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${filter === f
                            ? 'bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white shadow-md'
                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-admin-primary-50 hover:border-admin-primary-200 hover:text-admin-primary-600'
                            }`}
                    >
                        {f}
                    </button>
                ))}
            </div>

            {/* Table grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-4">
                {activeFloorTables.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-gray-400">Không có bàn nào trong khu vực và bộ lọc này.</div>
                ) : activeFloorTables.map(table => {
                    const cfg = statusConfig[table.status] || statusConfig.available;
                    return (
                        <div
                            key={table.id}
                            className={`rounded-xl sm:rounded-2xl border ${cfg.border} ${cfg.cardBg} p-3 sm:p-4 transition-all cursor-pointer shadow-sm hover:shadow-md`}
                        >
                            {/* Table code + status */}
                            <div className="flex items-center justify-between mb-2 sm:mb-3">
                                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center font-extrabold text-sm sm:text-base ${table.status === 'payment_waiting' ? 'bg-purple-500 text-white' : table.status === 'occupied' ? 'bg-orange-100 text-orange-700' : table.status === 'reserved' ? 'bg-admin-primary-100 text-admin-primary-700' : table.status === 'dirty' ? 'bg-gray-200 text-gray-700' : 'bg-gray-100 text-gray-700'}`}>
                                    {table.status === 'dirty' ? <FaBroom className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" /> : (table.tableNumber || table.code.replace('T-', ''))}
                                </div>
                                <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${cfg.dot}`} />
                            </div>

                            <p className="font-bold text-gray-900 text-xs sm:text-sm">{table.code}</p>
                            <span className={`text-[10px] sm:text-xs font-semibold ${cfg.text}`}>{cfg.label}</span>

                            {/* Extra info */}
                            {table.guests > 0 && (
                                <div className="flex items-center gap-1 mt-1.5 sm:mt-2 text-[10px] sm:text-xs text-gray-500">
                                    <FaUsers className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                    {table.guests} khách
                                </div>
                            )}
                            {table.elapsed && (
                                <div className="flex items-center gap-1 mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-gray-500">
                                    <FaClock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                    {table.elapsed}
                                </div>
                            )}
                            {table.reservedAt && (
                                <div className="flex items-center gap-1 mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-admin-primary-600 font-medium">
                                    <FaClock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                    {new Date(table.reservedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            )}
                            {table.orderStatus && (
                                <p className="text-[10px] sm:text-xs text-gray-400 mt-0.5 sm:mt-1 truncate">{orderStatusLabel[table.orderStatus] || table.orderStatus}</p>
                            )}
                            {table.total > 0 && (
                                <p className="text-xs sm:text-sm font-bold text-admin-primary-600 mt-1">{fmt(table.total)}</p>
                            )}

                            {/* Actions */}
                            <div className="mt-2 sm:mt-3 space-y-1.5">
                                {/* Thanh toán - for occupied/payment_waiting with order */}
                                {(table.status === 'payment_waiting' || table.status === 'occupied') && table.orderId && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setCheckoutData({
                                                tableCode: table.tableNumber || table.code.replace('T-', ''),
                                                orderId: table.orderId,
                                                subtotal: table.total || 0
                                            });
                                        }}
                                        disabled={!table.allRoundsFinished && table.status !== 'payment_waiting'}
                                        className={`w-full py-1.5 sm:py-2 rounded-lg text-white text-[10px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 ${!table.allRoundsFinished && table.status !== 'payment_waiting' ? 'bg-gray-400 cursor-not-allowed' : table.status === 'payment_waiting' ? 'bg-purple-500 hover:bg-purple-600' : 'bg-green-500 hover:bg-green-600'}`}
                                    >
                                        <FaCreditCard className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Thanh toán
                                    </button>
                                )}

                                {/* Nhận bàn & gọi món - and dirty/reserved too */}
                                {(table.status === 'available' || table.status === 'dirty' || table.status === 'reserved') && (
                                    <button
                                        onClick={() => navigate('/waiter/create-order', { state: { tableId: table.id, tableCode: table.code, mode: 'new' } })}
                                        className={`w-full py-1.5 sm:py-2 rounded-lg text-white text-[10px] sm:text-xs font-bold hover:bg-emerald-600 transition-all flex items-center justify-center gap-1 ${table.status === 'reserved' ? 'bg-admin-primary-500 hover:bg-admin-primary-600' : table.status === 'dirty' ? 'bg-gray-500 hover:bg-gray-600' : 'bg-emerald-500 hover:bg-emerald-600'}`}
                                    >
                                        <FaCheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Nhận Bàn & Gọi Món
                                    </button>
                                )}

                                {/* Gọi thêm */}
                                {table.status === 'occupied' && table.orderId && (
                                    <button
                                        onClick={() => navigate('/waiter/create-order', { state: { tableId: table.id, tableCode: table.code, orderId: table.orderId, mode: 'add' } })}
                                        className="w-full py-1.5 sm:py-2 rounded-lg bg-orange-500 text-white text-[10px] sm:text-xs font-bold hover:bg-orange-600 transition-all flex items-center justify-center gap-1"
                                    >
                                        <FaUtensils className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Gọi thêm
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Waiter Checkout Modal */}
            {checkoutData && (
                <WaiterCheckoutModal
                    tableCode={checkoutData.tableCode}
                    orderId={checkoutData.orderId}
                    subtotal={checkoutData.subtotal}
                    onClose={() => setCheckoutData(null)}
                    onCheckoutSuccess={() => {
                        setCheckoutData(null);
                        fetchData();
                    }}
                />
            )}
        </div>
    );
};

export default TablesPage;

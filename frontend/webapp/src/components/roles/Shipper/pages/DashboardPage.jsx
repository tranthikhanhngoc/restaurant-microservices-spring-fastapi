import React, { useState, useEffect, useCallback } from 'react';
import { FaTruck, FaCheckCircle, FaMoneyBillWave, FaStar, FaMapMarkerAlt, FaClock, FaBoxOpen } from 'react-icons/fa';
import { HiArrowRight } from 'react-icons/hi';
import ShipperMap from '../components/ShipperMap';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import paymentAPI from '../../../../services/paymentAPI';
import { useUser } from '@clerk/clerk-react';

// ─── Format tiền ─────────────────────────────────────────────────────────────
const fmt = (n) => n?.toLocaleString('vi-VN') + '₫';

// ─── Trend Chart Component removed for Map Layout ──────────

// ─── Stats card ───────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, color, bg }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-3 sm:p-5 flex items-center gap-3 sm:gap-4">
        <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-base sm:text-xl flex-shrink-0 ${color} ${bg}`}>{icon}</div>
        <div className="min-w-0">
            <p className="text-[10px] sm:text-xs text-gray-500 font-medium leading-tight truncate">{label}</p>
            <p className="text-lg sm:text-xl font-bold text-gray-900 mt-0.5 truncate">{value}</p>
        </div>
    </div>
);

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const DashboardPage = () => {
    const { user } = useUser();
    const [pending, setPending] = useState([]);
    const [delivery, setDelivery] = useState(null);       // đan giao (SHIPPING)
    const [waitingHandoff, setWaitingHandoff] = useState(null); // chờ lễ tân giao (ASSIGNING/PICKING_UP)
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState({ revenue: 0, totalOrders: 0, shippingFee: 0, totalIncome: 0 });

    const fetchData = useCallback(async () => {
        const driverId = user?.id;
        try {
            const [pendingRes, activeRes, historyRes, walletRes] = await Promise.allSettled([
                shippingRestAPI.getPendingShipments(),
                driverId ? shippingRestAPI.getActiveByDriver(driverId) : Promise.resolve({ data: { data: [] } }),
                driverId ? shippingRestAPI.getHistoryByDriver(driverId) : Promise.resolve({ data: { data: [] } }),
                driverId ? paymentAPI.getWallet(driverId) : Promise.resolve({ data: { balance: 0 } }),
            ]);

            // Pending: các shipment IDLE chờ shipper
            const pendingData = pendingRes.status === 'fulfilled'
                ? (pendingRes.value?.data?.data || pendingRes.value?.data || [])
                : [];
            setPending(pendingData.map(s => ({
                id: s.id,
                orderId: s.orderId,
                orderNumber: s.packageDescription || s.id?.substring(0, 8)?.toUpperCase(),
                fee: Number(s.shippingFee) || 0,
                items: [],
                distance: s.deliveryInfo?.distance || 'N/A',
                estTime: '~20 phút',
                priority: false,
                address: s.deliveryInfo?.deliveryAddress || 'Chưa có địa chỉ',
            })));

            // Active: tách thành 2 loại:
            //   SHIPPING → đang giao (được lễ tân xác nhận bàn giao)
            //   ASSIGNING/PICKING_UP → chờ lễ tân bàn giao
            const activeData = activeRes.status === 'fulfilled'
                ? (activeRes.value?.data?.data || activeRes.value?.data || [])
                : [];

            const shippingNow = activeData.find(s => s.status === 'SHIPPING');
            const waiting = activeData.find(s => s.status === 'ASSIGNING' || s.status === 'PICKING_UP');

            if (shippingNow) {
                setDelivery({
                    id: shippingNow.id,
                    orderId: shippingNow.orderId, // Dùng để kết nối Websocket chung với Customer
                    orderNumber: shippingNow.packageDescription || shippingNow.id?.substring(0, 8)?.toUpperCase(),
                    pickupAddress: 'Trung tâm Học liệu, Trường Đại học Cần Thơ',
                    deliveryAddress: shippingNow.deliveryInfo?.deliveryAddress || 'Khách hàng',
                    customerLocation: shippingNow.deliveryInfo?.latitude 
                        ? { lat: Number(shippingNow.deliveryInfo.latitude), lng: Number(shippingNow.deliveryInfo.longitude) }
                        : shippingNow.deliveryInfo?.location?.coordinates 
                            ? { lng: shippingNow.deliveryInfo.location.coordinates[0], lat: shippingNow.deliveryInfo.location.coordinates[1] } 
                            : null,
                    phone: shippingNow.customerInfo?.recipientPhone || '—',
                    fee: Number(shippingNow.shippingFee) || 0,
                    estTime: 'Đang đến...',
                });
                setWaitingHandoff(null);
            } else if (waiting) {
                setDelivery(null);
                setWaitingHandoff({
                    id: waiting.id, // ID của lô hàng dùng cho map
                    orderId: waiting.orderId,
                    orderNumber: waiting.packageDescription || waiting.id?.substring(0, 8)?.toUpperCase(),
                    address: waiting.deliveryInfo?.deliveryAddress || 'Khách hàng',
                    deliveryAddress: waiting.deliveryInfo?.deliveryAddress || 'Khách hàng',
                    customerLocation: waiting.deliveryInfo?.latitude 
                        ? { lat: Number(waiting.deliveryInfo.latitude), lng: Number(waiting.deliveryInfo.longitude) }
                        : waiting.deliveryInfo?.location?.coordinates
                            ? { lng: waiting.deliveryInfo.location.coordinates[0], lat: waiting.deliveryInfo.location.coordinates[1] }
                            : null,
                    status: waiting.status,
                });
            } else {
                setDelivery(null);
                setWaitingHandoff(null);
            }

            // History: các shipment đã giao xong
            const histData = historyRes.status === 'fulfilled'
                ? (historyRes.value?.data?.data || historyRes.value?.data || [])
                : [];
            const today = new Date().setHours(0, 0, 0, 0);
            const todayDelivered = histData.filter(s => {
                const d = new Date(s.updatedAt || s.createdAt).setHours(0, 0, 0, 0);
                return d === today;
            });
            const totalOrders = todayDelivered.length;
            const shippingFee = todayDelivered.reduce((sum, s) => sum + (Number(s.shippingFee) || 0), 0);
            
            const walletBalance = walletRes.status === 'fulfilled' 
                ? (walletRes.value?.data?.balance ?? walletRes.value?.balance ?? 0) 
                : 0;

            setStats({ totalOrders, shippingFee, walletBalance });

            setHistory(histData.slice(0, 10).map(s => ({
                id: s.packageDescription || s.id?.substring(0, 8)?.toUpperCase(),
                customer: s.customerInfo?.recipientName || 'Khách',
                address: s.deliveryInfo?.deliveryAddress || 'N/A',
                fee: Number(s.shippingFee) || 0,
                time: new Date(s.updatedAt || s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                duration: '~20 phút',
                status: 'completed',
            })));

        } catch (e) {
            console.error(e);
        }
    }, [user?.id]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // poll 5s để cập nhật ASSIGNING→SHIPPING nhanh
        return () => clearInterval(interval);
    }, [fetchData]);

    // Trên dashboard rút gọn, link sang /shipper/orders để nhận đơn
    const handleAccept = () => window.location.href = '/shipper/orders';

    const handleComplete = async () => {
        if (!delivery) return;
        try {
            await shippingRestAPI.updateStatus(delivery.id, {
                status: 'DELIVERED',
                updatedBy: user?.id || 'shipper',
                updatedByName: user?.fullName || 'Shipper',
                note: 'Giao hàng thành công',
            });
            fetchData();
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Stats ──────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <StatCard icon={<FaBoxOpen />} label="Đơn đã giao (nay)" value={`${stats.totalOrders} đơn`} color="text-admin-primary-600" bg="bg-admin-primary-50" />
                <StatCard icon={<FaTruck />} label="Phí vận chuyển (nay)" value={fmt(stats.shippingFee)} color="text-amber-600" bg="bg-amber-50" />
                <StatCard icon={<FaMoneyBillWave />} label="Số dư ví" value={fmt(stats.walletBalance)} color="text-emerald-600" bg="bg-emerald-50" />
            </div>

            {/* ── Main Dashboard Layout ──────────────────────────── */}
            <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6">

                {/* Cột trái (1/3): Pending Orders & Delivery — xuống dưới trên mobile */}
                <div className="lg:col-span-1 space-y-6 flex flex-col order-2 lg:order-1">

                    {/* Delivery order */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">Đang giao</h2>
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-gray-500 mt-0.5">{delivery ? delivery.orderNumber : waitingHandoff ? waitingHandoff.orderNumber : 'Chưa có đơn'}</p>
                                <button onClick={fetchData} title="Cập nhật" className="ml-1 p-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>
                                </button>
                            </div>
                        </div>

                        {delivery ? (
                            <>
                                <div className="space-y-3">
                                    <div className="flex items-start gap-3 p-3 bg-admin-primary-50 rounded-xl">
                                        <div className="w-2 h-2 rounded-full bg-admin-primary-500 mt-1.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-admin-primary-700 uppercase tracking-wide">Lấy hàng</p>
                                            <p className="text-sm text-gray-700 mt-0.5 whitespace-pre-line leading-relaxed">{delivery.pickupAddress}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3 p-3 bg-emerald-50 rounded-xl">
                                        <FaMapMarkerAlt className="text-emerald-500 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Giao đến</p>
                                            <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">{delivery.deliveryAddress}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-sm text-gray-500">
                                    <span className="flex items-center gap-1"><FaClock className="text-gray-400" />{delivery.estTime}</span>
                                    <span className="font-bold text-admin-primary-600">{fmt(delivery.fee)}</span>
                                </div>
                                <button onClick={handleComplete}
                                    className="w-full py-3 rounded-xl bg-admin-primary-500 hover:bg-admin-primary-600 text-white font-semibold text-sm transition-all active:scale-95 shadow-sm flex items-center justify-center gap-2">
                                    <FaCheckCircle /> Hoàn thành giao hàng
                                </button>
                            </>
                        ) : waitingHandoff ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-6 gap-3 text-center">
                                <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center">
                                    <FaClock className="text-2xl text-amber-500" />
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-800 text-sm">#{waitingHandoff.orderNumber}</p>
                                    <p className="text-xs text-amber-600 font-medium mt-1">Chờ lễ tân bàn giao hàng</p>
                                    <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px] mx-auto">{waitingHandoff.address}</p>
                                </div>
                                <div className="w-full px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-medium">
                                    ⏳ Lễ tân sẽ xác nhận khi thức ăn sẵn sàng
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center py-6 border border-dashed border-gray-200 rounded-xl text-center">
                                <FaTruck className="text-3xl text-admin-primary-200 mb-2" />
                                <p className="text-sm text-gray-400">Nhận đơn để bắt đầu giao</p>
                            </div>
                        )}
                    </div>

                    {/* Pending Orders (Thu gọn) */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex-1 max-h-[460px] flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                    <FaBoxOpen className="text-amber-400" /> Cần giao
                                </h2>
                                <p className="text-xs text-gray-500 mt-0.5">{pending.length} đơn đang chờ</p>
                            </div>
                            <a href="/shipper/orders" className="text-xs text-admin-primary-500 hover:text-admin-primary-600 font-medium flex items-center gap-1 hover:underline">
                                Xem thêm <HiArrowRight />
                            </a>
                        </div>
                        <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                            {pending.length > 0 ? (
                                pending.map(order => (
                                    <div key={order.id} className={`p-4 rounded-xl border transition-colors ${order.priority ? 'border-admin-primary-200 bg-admin-primary-50/30' : 'border-gray-100 hover:bg-gray-50/60'}`}>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="font-semibold text-gray-900 text-sm">{order.orderNumber}</span>
                                            <span className="text-admin-primary-600 font-bold text-sm">{fmt(order.fee)}</span>
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mb-3">{order.items?.join(', ')}</p>
                                        <div className="flex items-center justify-between mt-2 pt-3 border-t border-gray-200/50">
                                            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                <span>{order.distance}</span>
                                                <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                                                <span className="flex items-center gap-1"><FaClock className="text-gray-400" />{order.estTime}</span>
                                            </div>
                                            <button onClick={() => handleAccept(order.id)}
                                                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white whitespace-nowrap bg-admin-primary-500 hover:bg-admin-primary-600 transition-all active:scale-95 shadow-sm">
                                                NHẬN
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="py-8 text-center text-gray-400">
                                    <FaBoxOpen className="mx-auto text-3xl mb-2 opacity-50" />
                                    <p className="text-sm">Không có đơn đang chờ</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Cột phải (2/3): Bản đồ STOMP Realtime — lên đầu trên mobile */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 h-[450px] lg:h-full flex flex-col order-1 lg:order-2">
                    <div className="flex items-center justify-between mb-4 px-2">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <FaMapMarkerAlt className="text-admin-primary-500" /> Bản đồ lộ trình
                            </h2>
                            <p className="text-xs text-gray-500 mt-0.5">Theo dõi vị trí và đường đi theo thời gian thực</p>
                        </div>
                        <div className="flex items-center gap-2 bg-admin-primary-50 px-3 py-1.5 rounded-xl border border-admin-primary-100 shadow-sm">
                            <div className="relative flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-admin-primary-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-admin-primary-500"></span>
                            </div>
                            <span className="text-xs font-semibold text-admin-primary-700">Live GPS STOMP</span>
                        </div>
                    </div>

                    <div className="flex-1 w-full rounded-xl overflow-hidden border border-gray-100">
                        <ShipperMap role="shipper" deliveryOrder={delivery || waitingHandoff} />
                    </div>
                </div>
            </div>

            {/* ── Recent History ─────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900">Lịch sử hôm nay</h2>
                    <a href="/shipper/history" className="text-xs text-admin-primary-500 hover:text-admin-primary-600 font-medium flex items-center gap-1 hover:underline">
                        Xem tất cả <HiArrowRight />
                    </a>
                </div>
                <div className="overflow-hidden rounded-xl border border-gray-100">
                    {history.slice(0, 4).map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors text-sm">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.status === 'completed' ? 'bg-green-400' : 'bg-red-400'}`} />
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-800 truncate">{item.id} — {item.customer}</p>
                                <p className="text-xs text-gray-400 mt-0.5">{item.address} • {item.duration}</p>
                            </div>
                            <span className="text-admin-primary-600 font-semibold text-xs flex-shrink-0">{fmt(item.fee)}</span>
                            <span className="text-xs text-gray-400 flex-shrink-0">{item.time}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;

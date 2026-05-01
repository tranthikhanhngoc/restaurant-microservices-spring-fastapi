import React, { useState, useEffect, useCallback, useRef } from 'react';
import { renderToString } from 'react-dom/server';
import {
    Package, MapPin, Phone, Mail, User, CheckCircle2, Clock, Truck, XCircle,
    Search, Filter, ChevronRight, Navigation, PhoneCall, AlertCircle, RefreshCw, Check, Star, UserCheck,
    Flame, Hourglass, PartyPopper, Store, Bike, Wallet
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { websiteOrders, restaurantLocation } from '../data/mockWebsiteOrders';
import { orderAPI } from '../../../../services/orderAPI';
import {
    shippingRestAPI, customerGpsHelpers,
    RESTAURANT_LAT, RESTAURANT_LNG, RESTAURANT_NAME,
    makeMapIcon, ICON_RESTAURANT_COLOR, ICON_DRIVER_COLOR, ICON_CUSTOMER_COLOR,
} from '../../../../services/shippingAPI';
import ShipperMap from '../../Shipper/components/ShipperMap';
import { toast } from '../../../../utils/toast';
import { confirm } from '../../../../utils/toast';

// ─── Mock shippers trong bán kính 5km ─────────────────────────────────────────
const MOCK_SHIPPERS = [
    { id: 'sh-01', name: 'Nguyễn Văn An', vehicle: 'Xe máy', rating: 4.8, distance: 1.2, phone: '0901 111 111', completedToday: 5, avatar: <Bike className="w-8 h-8 text-admin-primary-600" /> },
    { id: 'sh-02', name: 'Trần Thị Bích', vehicle: 'Xe đạp điện', rating: 4.6, distance: 2.7, phone: '0902 222 222', completedToday: 3, avatar: <Bike className="w-8 h-8 text-admin-primary-600" /> },
    { id: 'sh-03', name: 'Lê Minh Công', vehicle: 'Xe máy', rating: 4.9, distance: 4.3, phone: '0903 333 333', completedToday: 7, avatar: <Bike className="w-8 h-8 text-admin-primary-600" /> },
];

const BROADCAST_SECONDS = 15 * 60; // 15 phút

// ─── ShipperFinderModal ───────────────────────────────────────────────────────
const ShipperFinderModal = ({ order, onAssign, onClose, loading }) => {
    const [secondsLeft, setSecondsLeft] = useState(BROADCAST_SECONDS);
    const [assigningId, setAssigningId] = useState(null);
    const timerRef = useRef(null);

    useEffect(() => {
        timerRef.current = setInterval(() => {
            setSecondsLeft(s => {
                if (s <= 1) {
                    clearInterval(timerRef.current);
                    toast.warning('Hết 15 phút — không có shipper nhận đơn!');
                    onClose();
                    return 0;
                }
                return s - 1;
            });
        }, 1000);
        return () => clearInterval(timerRef.current);
    }, []);

    const mins = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
    const secs = (secondsLeft % 60).toString().padStart(2, '0');
    const pct = ((BROADCAST_SECONDS - secondsLeft) / BROADCAST_SECONDS) * 100;

    const handleAssign = async (shipper) => {
        setAssigningId(shipper.id);
        await onAssign(shipper);
        setAssigningId(null);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)' }}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 px-6 py-5 text-white">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h2 className="text-lg font-bold">Tìm Shipper — {order?.orderCode}</h2>
                            <p className="text-admin-primary-100 text-sm mt-0.5">Shippers trong bán kính 5km đang được thông báo</p>
                        </div>
                        <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors">
                            <XCircle className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Countdown */}
                    <div className="bg-white/10 rounded-2xl p-3">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-admin-primary-100">Thời gian chờ</span>
                            <span className={`font-mono text-xl font-bold ${secondsLeft < 60 ? 'text-red-300' : 'text-white'}`}>{mins}:{secs}</span>
                        </div>
                        <div className="w-full bg-white/20 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full bg-white transition-all duration-1000" style={{ width: `${100 - pct}%` }} />
                        </div>
                    </div>
                </div>

                {/* Shipper list */}
                <div className="p-5 space-y-3 max-h-80 overflow-y-auto">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">{MOCK_SHIPPERS.length} shipper sẵn sàng</p>
                    {MOCK_SHIPPERS.map(s => (
                        <div key={s.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-admin-primary-200 hover:bg-admin-primary-50/30 transition-all">
                            <div className="text-3xl flex-shrink-0">{s.avatar}</div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-gray-800 text-sm">{s.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-xs text-gray-500">{s.vehicle}</span>
                                    <span className="text-gray-300">·</span>
                                    <span className="text-xs text-admin-primary-600 font-medium">{s.distance} km</span>
                                    <span className="text-gray-300">·</span>
                                    <span className="flex items-center gap-0.5 text-xs text-amber-600 font-medium">
                                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />{s.rating}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">{s.phone} · Hôm nay: {s.completedToday} đơn</p>
                            </div>
                            <button
                                onClick={() => handleAssign(s)}
                                disabled={!!loading || assigningId === s.id}
                                className="flex items-center gap-1.5 px-3 py-2 bg-admin-primary-500 text-white rounded-xl text-xs font-semibold hover:bg-admin-primary-600 transition-colors disabled:opacity-50 flex-shrink-0"
                            >
                                <UserCheck className="w-3.5 h-3.5" />
                                {assigningId === s.id ? '...' : 'Phân công'}
                            </button>
                        </div>
                    ))}
                </div>

                <div className="px-5 pb-5">
                    <button onClick={onClose} className="w-full py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors">
                        Huỷ — tìm shipper sau
                    </button>
                </div>
            </div>
        </div>
    );
};

// Fix leaflet default icon path issue with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// HTML Circle Markers — dùng makeMapIcon chung từ shippingAPI
const RESTAURANT_ICON = () => makeMapIcon(L, ICON_RESTAURANT_COLOR, renderToString(<Store className="w-4 h-4 text-white" />));
const CUSTOMER_ICON   = () => makeMapIcon(L, ICON_CUSTOMER_COLOR, renderToString(<MapPin className="w-4 h-4 text-white" />));
const DRIVER_ICON     = () => makeMapIcon(L, ICON_DRIVER_COLOR, renderToString(<Bike className="w-4 h-4 text-white" />));


// Sub-component: re-center map when order changes
const MapRecenter = ({ center }) => {
    const map = useMap();
    useEffect(() => { map.setView(center, 14, { animate: true }); }, [center, map]);
    return null;
};

const OrderWebsitePage = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const receptionistId = user.userId || user.id || user.sub || 'receptionist-staff';
    
    const [selectedOrder, setSelectedOrder] = useState(websiteOrders[0]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [realOrders, setRealOrders] = useState([]);
    const [apiLoading, setApiLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);
    const [shipperModal, setShipperModal] = useState(null); // order to assign shipper to

    // ─── Live Tracking State ───────────────────────────────────────────────────
    const [liveDriverGps, setLiveDriverGps] = useState(null);
    const [isLiveTracking, setIsLiveTracking] = useState(false);
    const prevTrackingOrderId = useRef(null);

    // ─── Subscribe GPS WebSocket khi đơn đang SHIPPING ────────────────────────
    useEffect(() => {
        const orderId = selectedOrder?.id;
        const isShipping = selectedOrder?.orderStatus === 'SHIPPING';

        // Nếu đã subscribe cùng orderId rồi thì bỏ qua
        if (prevTrackingOrderId.current === orderId && isShipping) return;

        // Ngắt kết nối cũ nếu đang có
        if (prevTrackingOrderId.current) {
            customerGpsHelpers.stopTracking();
            setIsLiveTracking(false);
            setLiveDriverGps(null);
        }

        // Chỉ subscribe khi có orderId và đang SHIPPING
        if (orderId && isShipping) {
            prevTrackingOrderId.current = orderId;
            customerGpsHelpers.trackOrder(
                orderId,
                (loc) => {
                    setLiveDriverGps({ lat: loc.lat, lng: loc.lng });
                    setIsLiveTracking(true);
                },
                () => { setIsLiveTracking(true); console.log('✅ [Receptionist] GPS WebSocket connected for order', orderId); },
                () => { setIsLiveTracking(false); }
            );
        } else {
            prevTrackingOrderId.current = null;
        }

        return () => {
            if (isShipping) {
                customerGpsHelpers.stopTracking();
                setIsLiveTracking(false);
            }
        };
    }, [selectedOrder?.id, selectedOrder?.orderStatus]);



    // Convert backend order → UI shape
    const toUiOrder = (o) => {
        // ===== STATUS MAPPING (theo enum OrderStatus backend) =====
        const mapStatus = (s) => {
            switch (s) {
                case 'PENDING_RECEPTION': return 'ordered';            // Chờ lễ tân xác nhận
                case 'CONFIRMED_BY_RECEPTION': return 'received';      // Lễ tân đã xác nhận
                case 'ASSIGNING': return 'shipper_assigned';           // Shipper đã nhận đơn
                case 'PICKING_UP': return 'shipper_picking';           // Shipper đang lấy hàng
                case 'PREPARING': return 'processing';                 // Bếp đang nấu
                case 'READY_FOR_DELIVERY': return 'processed';         // Nấu xong
                case 'READY_AT_COUNTER': return 'at_counter';           // Đã mang ra quầy
                case 'PREPARING_FOR_DELIVERY': return 'at_counter';     // Đóng gói
                case 'SHIPPING': return 'delivering';                  // Đang giao
                case 'DELIVERED': return 'delivered';                   // Đã giao
                case 'COMPLETED': return 'delivered';                   // Hoàn thành
                case 'CANCELLED': return 'cancelled';                   // Đã hủy
                default: return 'ordered';
            }
        };

        // ===== ITEMS: từ orderRounds (giữ lại itemStatus, cancelReason) =====
        const rawItems = (o.orderRounds ?? []).flatMap(r => r.items ?? []);
        const items = rawItems.map(i => {
            const price = (i.unitPrice != null) ? parseFloat(i.unitPrice) : (i.price != null ? parseFloat(i.price) : 0);
            const quantity = i.quantity ?? 1;
            return {
                name: i.name ?? i.menuItemName ?? 'Món',
                description: i.note ?? '',
                quantity: quantity,
                price: price,
                total: price * quantity,
                itemStatus: i.itemStatus ?? 'PENDING_CONFIRM',
                cancelReason: i.cancelReason ?? null,
            };
        });

        // ===== SHIPPING FEE: từ shippingDetails.shippingFee =====
        const shippingFee = (o.shippingDetails?.shippingFee != null)
            ? parseFloat(o.shippingDetails.shippingFee)
            : (o.pricing?.shippingFee != null
                ? parseFloat(o.pricing.shippingFee)
                : (o.shippingFee != null ? parseFloat(o.shippingFee) : 0));

        // ===== ĐỊA CHỈ =====
        const address = o.shippingDetails?.deliveryAddress
            ?? o.deliveryInfo?.address
            ?? o.customer?.address
            ?? '';

        // ===== GPS: từ shippingDetails.latitude/longitude hoặc deliveryInfo =====
        const gps = (o.shippingDetails?.latitude && o.shippingDetails?.longitude)
            ? { lat: o.shippingDetails.latitude, lng: o.shippingDetails.longitude }
            : (o.deliveryInfo?.latitude && o.deliveryInfo?.longitude)
                ? { lat: o.deliveryInfo.latitude, lng: o.deliveryInfo.longitude }
                : (o.currentLatitude && o.currentLongitude)
                    ? { lat: o.currentLatitude, lng: o.currentLongitude }
                    : { lat: restaurantLocation.lat + 0.003, lng: restaurantLocation.lng + 0.002 };

        // ===== TOTALS =====
        const subtotal = o.pricing?.subtotal != null ? parseFloat(o.pricing.subtotal) : 0;
        let totalAmount = o.pricing?.totalAmount != null ? parseFloat(o.pricing.totalAmount) : (subtotal + shippingFee);
        if (isNaN(totalAmount)) totalAmount = 0;

        // ===== REFUND DETAILS =====
        const refundDetails = o.refundDetails ?? null;

        // ===== PAYMENT STATUS =====
        const paymentStatusLabel = (() => {
            const ps = o.paymentStatus;
            const pm = o.paymentMethod;
            if (ps === 'PAID') return 'ĐÃ THANH TOÁN';
            if (pm === 'COD') return 'COD';
            if (pm === 'VNPAY') return 'VNPAY';
            if (pm === 'SEPAY') return 'SEPAY';
            return pm ?? 'COD';
        })();

        const uiStatusRaw = mapStatus(o.orderStatus);
        const isShipperAssigned = o.restaurantDetails?.shipperId != null || o.note?.toLowerCase().includes('shipper assigned');
        const isShipperArrived = o.note?.toLowerCase().includes('đang đến lấy hàng') || o.note?.toLowerCase().includes('bắt đầu đi giao') || ['SHIPPING', 'DELIVERED', 'COMPLETED'].includes(o.orderStatus);

        // Nâng cấp uiStatus (cho badge trên thẻ đơn hàng) nếu bếp chưa nấu xong mà shipper đã tới
        let uiStatus = uiStatusRaw;
        if (uiStatusRaw === 'received') {
            if (isShipperArrived) uiStatus = 'shipper_picking';
            else if (isShipperAssigned) uiStatus = 'shipper_assigned';
        }

        const isCookBegun = ['PREPARING', 'READY_FOR_DELIVERY', 'PREPARING_FOR_DELIVERY', 'SHIPPING', 'DELIVERED', 'COMPLETED'].includes(o.orderStatus);
        const isCookDone = ['READY_FOR_DELIVERY', 'READY_AT_COUNTER', 'PREPARING_FOR_DELIVERY', 'SHIPPING', 'DELIVERED', 'COMPLETED'].includes(o.orderStatus);
        const isAtCounter = ['READY_AT_COUNTER', 'PREPARING_FOR_DELIVERY', 'SHIPPING', 'DELIVERED', 'COMPLETED'].includes(o.orderStatus);
        const isShipping = ['SHIPPING', 'DELIVERED', 'COMPLETED'].includes(o.orderStatus);
        const isDelivered = ['DELIVERED', 'COMPLETED'].includes(o.orderStatus);

        const timelineCompletions = [
            true, // Đặt hàng (ordered)
            !['PENDING_RECEPTION'].includes(o.orderStatus), // Xác nhận
            isShipperAssigned || isShipping, // Shipper nhận
            isCookBegun, // Đang nấu
            isCookDone, // Nấu xong
            isAtCounter, // Mang ra quầy
            (isShipperArrived && isAtCounter) || isShipping, // Lấy hàng (Phải đợi mang ra quầy mới tính là lấy)
            isShipping, // Đang giao
            isDelivered // Đã giao
        ];

        // Đếm items bị cancelled
        const cancelledItems = items.filter(i => i.itemStatus === 'CANCELLED');

        return {
            id: o.id,
            orderCode: o.orderCode ?? o.id,
            customerName: o.customer?.name ?? o.customerName ?? 'Khách',
            phone: o.shippingDetails?.phoneNumber ?? o.customer?.phone ?? o.deliveryInfo?.phoneNumber ?? '',
            email: o.customer?.email ?? '',
            address,
            gps,
            placedDate: o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : '',
            placedTime: o.createdAt ? new Date(o.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '',
            status: uiStatus,
            orderStatus: o.orderStatus,  // raw backend status
            paymentStatus: paymentStatusLabel,
            paymentStatusRaw: o.paymentStatus ?? 'UNPAID',
            paymentMethodRaw: o.paymentMethod ?? 'COD',
            items,
            cancelledItems: cancelledItems.length,
            subtotal,
            taxFee: parseFloat(o.pricing?.taxFee ?? 0),
            walletDeduction: parseFloat(o.pricing?.walletDeduction ?? 0),
            shippingFee,
            total: totalAmount,
            refundDetails,
            driver: o.driverName ?? null,
            driverPhone: o.driverPhone ?? null,
            driverGps: (o.currentLatitude && o.currentLongitude)
                ? { lat: o.currentLatitude, lng: o.currentLongitude }
                : null,
            estimatedTime: o.estimatedTime ?? '—',
            customerNote: o.note ?? null,
            shipperAssigned: isShipperAssigned,
            shipperArrived: isShipperArrived,
            timeline: timelineCompletions.map((comp, idx) => ({
                status: ['Đặt hàng', 'Xác nhận', 'Shipper nhận', 'Đang nấu', 'Nấu xong', 'Mang ra quầy', 'Lấy hàng', 'Đang giao', 'Đã giao'][idx],
                time: idx === 0 && o.createdAt
                    ? new Date(o.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    : '',
                completed: timelineCompletions[idx],
            })),
        };
    };

    const fetchPendingOrders = useCallback(async () => {
        try {
            setApiLoading(true);
            // Lấy tất cả đơn DELIVERY — bao gồm mọi trạng thái
            const res = await Promise.allSettled([
                orderAPI.getDeliveryOrders(),
                orderAPI.getPendingReceptionOrders(),  // Backup: đơn mới chưa confirm
            ]);
            const delivery = res[0].status === 'fulfilled' ? (res[0].value?.data ?? res[0].value ?? []) : [];
            const pending = res[1].status === 'fulfilled' ? (res[1].value?.data ?? res[1].value ?? []) : [];

            // Gộp, loại trùng theo id, lọc chỉ DELIVERY
            const merged = [...delivery, ...pending];
            const seen = new Set();
            const all = merged.filter(o => {
                if (seen.has(o.id)) return false;
                seen.add(o.id);
                return o.orderType === 'DELIVERY';
            });
            setRealOrders(all.map(toUiOrder));
        } catch (err) {
            console.error('Failed to fetch website orders:', err);
        } finally {
            setApiLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPendingOrders();
        const interval = setInterval(fetchPendingOrders, 10000); // 10s (giảm từ 20s)
        return () => clearInterval(interval);
    }, [fetchPendingOrders]);

    // Use real data if available, otherwise fall back to mock
    const displayOrders = realOrders.length > 0 ? realOrders : websiteOrders;

    // Sync selectedOrder with updated realOrders on polling
    useEffect(() => {
        if (realOrders.length === 0) return;
        setSelectedOrder(prev => {
            if (!prev) return realOrders[0];
            const updated = realOrders.find(o => o.id === prev.id);
            if (updated) {
                // Replace with newest data so UI buttons re-render correctly
                return JSON.stringify(prev) !== JSON.stringify(updated) ? updated : prev;
            }
            return realOrders[0];
        });
    }, [realOrders]);

    // Filter orders
    const filteredOrders = displayOrders.filter(order => {
        const matchesStatus = statusFilter === 'all' || order.status === statusFilter || (statusFilter === 'shipper_assigned' && order.status === 'shipper_picking');
        const q = searchQuery.toLowerCase();
        const matchesSearch = (order.customerName ?? '').toLowerCase().includes(q) ||
            (order.id ?? '').toString().toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
    });

    // Lấy đơn hàng gần nhất
    const getNearestOrders = () => {
        return displayOrders
            .filter(order => order.status !== 'delivered')
            .map(order => ({
                ...order,
                distance: calculateDistance(
                    restaurantLocation.lat, restaurantLocation.lng,
                    order.gps?.lat ?? restaurantLocation.lat,
                    order.gps?.lng ?? restaurantLocation.lng
                )
            }))
            .sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance))
            .slice(0, 3);
    };

    // Stats
    const stats = {
        total: displayOrders.length,
        ordered: displayOrders.filter(o => o.status === 'ordered').length,
        received: displayOrders.filter(o => o.status === 'received').length,
        shipper_assigned: displayOrders.filter(o => o.status === 'shipper_assigned' || o.status === 'shipper_picking').length,
        processing: displayOrders.filter(o => o.status === 'processing').length,
        processed: displayOrders.filter(o => o.status === 'processed').length,
        at_counter: displayOrders.filter(o => o.status === 'at_counter').length,
        delivering: displayOrders.filter(o => o.status === 'delivering').length,
        delivered: displayOrders.filter(o => o.status === 'delivered').length,
        cancelled: displayOrders.filter(o => o.status === 'cancelled').length,
    };

    // Lấy cấu hình hiển thị theo trạng thái
    const getStatusConfig = (status) => {
        const configs = {
            ordered: { label: 'Chờ xác nhận', bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200', icon: AlertCircle },
            received: { label: 'Đã xác nhận', bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200', icon: CheckCircle2 },
            shipper_assigned: { label: 'Shipper đã nhận', bg: 'bg-admin-primary-100', text: 'text-admin-primary-700', border: 'border-admin-primary-200', icon: Truck },
            shipper_picking: { label: 'Shipper lấy hàng', bg: 'bg-admin-primary-100', text: 'text-admin-primary-700', border: 'border-admin-primary-200', icon: Truck },
            processing: { label: 'Đang nấu', bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200', icon: Clock },
            processed: { label: 'Nấu xong', bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200', icon: Package },
            at_counter: { label: 'Tại quầy', bg: 'bg-teal-100', text: 'text-teal-700', border: 'border-teal-200', icon: CheckCircle2 },
            delivering: { label: 'Đang giao', bg: 'bg-admin-primary-100', text: 'text-admin-primary-700', border: 'border-admin-primary-200', icon: Truck },
            delivered: { label: 'Đã giao', bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200', icon: CheckCircle2 },
            cancelled: { label: 'Đã hủy', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', icon: XCircle },
        };
        return configs[status] || configs.ordered;
    };

    /* ─── Cập nhật optimistic ngay lập tức (không chờ server) ─── */
    const applyOptimisticStatus = (orderId, newUiStatus, newBackendStatus) => {
        const mapUiStatus = (s) => {
            const labels = {
                ordered: 'ordered', received: 'received',
                shipper_assigned: 'shipper_assigned', shipper_picking: 'shipper_picking',
                processing: 'processing',
                processed: 'processed', delivering: 'delivering', delivered: 'delivered',
                cancelled: 'cancelled',
            };
            return labels[s] ?? s;
        };
        setRealOrders(prev => prev.map(o => {
            if (o.id !== orderId) return o;
            const uiStatus = mapUiStatus(newUiStatus);
            const isCookBegun = ['PREPARING', 'READY_FOR_DELIVERY', 'PREPARING_FOR_DELIVERY', 'SHIPPING', 'DELIVERED', 'COMPLETED'].includes(newBackendStatus);
            const isCookDone = ['READY_FOR_DELIVERY', 'READY_AT_COUNTER', 'PREPARING_FOR_DELIVERY', 'SHIPPING', 'DELIVERED', 'COMPLETED'].includes(newBackendStatus);
            const isAtCounter = ['READY_AT_COUNTER', 'PREPARING_FOR_DELIVERY', 'SHIPPING', 'DELIVERED', 'COMPLETED'].includes(newBackendStatus);
            const isShipping = ['SHIPPING', 'DELIVERED', 'COMPLETED'].includes(newBackendStatus);
            const isDelivered = ['DELIVERED', 'COMPLETED'].includes(newBackendStatus);

            const timelineCompletions = [
                true, // Đặt hàng
                !['PENDING_RECEPTION'].includes(newBackendStatus), // Xác nhận
                o.shipperAssigned || isShipping, // Shipper nhận
                isCookBegun, // Đang nấu
                isCookDone, // Nấu xong
                isAtCounter, // Mang ra quầy
                (o.shipperArrived && isAtCounter) || isShipping, // Lấy hàng
                isShipping, // Đang giao
                isDelivered // Đã giao
            ];

            return {
                ...o,
                status: uiStatus,
                orderStatus: newBackendStatus,
                timeline: o.timeline.map((t, idx) => ({
                    ...t,
                    completed: timelineCompletions[idx],
                })),
            };
        }));
        // Cập nhật selectedOrder nếu đang xem đơn này
        setSelectedOrder(prev =>
            prev?.id === orderId
                ? { ...prev, status: mapUiStatus(newUiStatus), orderStatus: newBackendStatus }
                : prev
        );
    };

    // Handle order actions
    const handleConfirmOrder = async () => {
        if (!selectedOrder?.id) return;
        const orderId = selectedOrder.id;
        setActionLoading(orderId);
        applyOptimisticStatus(orderId, 'received', 'CONFIRMED_BY_RECEPTION');
        try {
            await orderAPI.confirmByReception(orderId, receptionistId);
            toast.success('Đã xác nhận đơn hàng!');
            fetchPendingOrders(); // Background sync (không await)
        } catch (err) {
            // Rollback nếu lỗi
            fetchPendingOrders();
            toast.error(err?.response?.data?.message || 'Lỗi khi xác nhận đơn hàng.');
        } finally {
            setActionLoading(null);
        }
    };

    const handleUpdateStatus = async (newStatus) => {
        if (!selectedOrder?.id) return;

        const backendStatusMap = {
            received: 'CONFIRMED_BY_RECEPTION',
            processing: 'PREPARING',
            processed: 'READY_FOR_DELIVERY',
            delivering: 'SHIPPING',
            delivered: 'DELIVERED',
        };
        const backendStatus = backendStatusMap[newStatus];
        if (!backendStatus) return;

        const orderId = selectedOrder.id;
        setActionLoading(`status-${orderId}`);
        applyOptimisticStatus(orderId, newStatus, backendStatus);
        try {
            await orderAPI.updateDeliveryStatus(orderId, backendStatus);
            
            // Xử lý đồng bộ với Shipping Service để app tài xế chạy tiếp
            if (backendStatus === 'SHIPPING') {
                try {
                    const shipRes = await shippingRestAPI.getByOrderId(orderId);
                    const shipment = shipRes?.data?.data || shipRes?.data;
                    if (shipment && shipment.id && shipment.status !== 'SHIPPING' && shipment.status !== 'DELIVERED') {
                        await shippingRestAPI.updateStatus(shipment.id, {
                            status: 'SHIPPING',
                            updatedBy: receptionistId,
                            updatedByName: 'Lễ Tân',
                            note: 'Lễ tân đã bàn giao hàng cho Shipper'
                        });
                    }
                } catch (shipErr) {
                    console.error("Failed to sync shipping status", shipErr);
                }
            }

            if (newStatus === 'delivering') {
                toast.success('Đã giao hàng cho shipper — shipper bắt đầu giao!');
            }
            fetchPendingOrders();
        } catch (err) {
            fetchPendingOrders();
            toast.error(err?.response?.data?.message || `Lỗi cập nhật trạng thái: ${newStatus}`);
        } finally {
            setActionLoading(null);
        }
    };

    // Phân công shipper khi lễ tân chọn từ modal
    const handleAssignShipper = async (shipper) => {
        if (!shipperModal?.id) return;
        const orderId = shipperModal.id;
        setActionLoading(`shipper-${orderId}`);
        applyOptimisticStatus(orderId, 'delivering', 'SHIPPING');
        try {
            await orderAPI.assignShipper(orderId, shipper.id, shipper.name);
            toast.success(`Đã phân công ${shipper.name} giao đơn ${shipperModal.orderCode ?? orderId}!`);
            setShipperModal(null);
            fetchPendingOrders();
        } catch (err) {
            fetchPendingOrders();
            toast.error(err?.response?.data?.message || 'Lỗi khi phân công shipper.');
        } finally {
            setActionLoading(null);
        }
    };

    const handleCallShipper = () => {
        if (selectedOrder.driverPhone) {
            toast.info(`Gọi cho tài xế: ${selectedOrder.driverPhone}`);
        } else {
            toast.warning('Chưa có tài xế được phân công');
        }
    };

    const handleCancelOrder = async () => {
        if (!selectedOrder?.id) return;
        const ok = await confirm({ title: 'Hủy đơn hàng?', text: 'Bạn có chắc muốn hủy đơn hàng này?', confirmText: 'Hủy đơn', cancelText: 'Không' });
        if (ok) {
            const orderId = selectedOrder.id;
            setActionLoading(`cancel-${orderId}`);
            // ✅ Optimistic
            applyOptimisticStatus(orderId, 'cancelled', 'CANCELLED');
            try {
                await orderAPI.cancelOrder(orderId, 'Receptionist cancelled', receptionistId);
                toast.success('Đã hủy đơn hàng');
                fetchPendingOrders();
            } catch (err) {
                fetchPendingOrders(); // Rollback
                toast.error(err?.response?.data?.message || 'Lỗi khi hủy đơn hàng.');
            } finally {
                setActionLoading(null);
            }
        }
    };

    // Calculate distance (mock)
    const calculateDistance = (lat1, lng1, lat2, lng2) => {
        const R = 6371; // Earth's radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return (R * c).toFixed(1);
    };

    const nearestOrders = getNearestOrders();
    // Merge real orders badge count on top of mock ui
    const pendingReceptionCount = realOrders.length;

    return (
        <div className="space-y-6">
            {/* ShipperFinderModal */}
            {shipperModal && (
                <ShipperFinderModal
                    order={shipperModal}
                    onAssign={handleAssignShipper}
                    onClose={() => setShipperModal(null)}
                    loading={actionLoading}
                />
            )}


           {/* Filters - Phiên bản nhỏ gọn */}
<div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
    <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 bg-admin-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Filter className="w-4 h-4 text-admin-primary-600" />
        </div>
        <h3 className="text-base font-semibold text-gray-800">Bộ lọc</h3>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Search */}
        <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Tìm kiếm</label>
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Mã đơn hoặc tên khách..."
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-admin-primary-400 transition-colors text-sm"
                />
            </div>
        </div>

        {/* Status Filter */}
        <div>
            <label className="text-xs font-medium text-gray-500 mb-1.5 block">Trạng thái</label>
            <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-admin-primary-400 transition-colors text-sm bg-white"
            >
                <option value="all">Tất cả đơn hàng</option>
                <option value="ordered">Chờ xác nhận</option>
                <option value="received">Đã xác nhận</option>
                <option value="shipper_assigned">Shipper đã nhận</option>
                <option value="processing">Đang nấu</option>
                <option value="processed">Nấu xong</option>
                <option value="at_counter">Tại quầy</option>
                <option value="delivering">Đang giao</option>
                <option value="delivered">Đã giao</option>
                <option value="cancelled">Đã hủy</option>
            </select>
        </div>
    </div>
</div>

            {/* Main Content - 3 Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Orders List */}
                <div className="lg:col-span-3 space-y-3">
                    <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 bg-admin-primary-500 rounded-full"></div>
                        <h3 className="font-semibold text-gray-800">
                            Danh sách ({filteredOrders.length})
                        </h3>
                    </div>

                    <div className="space-y-3 max-h-[800px] overflow-y-auto pr-2">
                        {filteredOrders.map((order) => {
                            const statusConfig = getStatusConfig(order.status);
                            const StatusIcon = statusConfig.icon;

                            return (
                                <div
                                    key={order.id}
                                    onClick={() => setSelectedOrder(order)}
                                    className={`bg-white rounded-2xl border-2 p-4 cursor-pointer transition-all ${selectedOrder?.id === order.id
                                        ? order.status === 'cancelled'
                                            ? 'border-red-400 shadow-md bg-red-50/30'
                                            : 'border-admin-primary-400 shadow-md'
                                        : order.status === 'cancelled'
                                            ? 'border-red-100 hover:border-red-200 opacity-70'
                                            : 'border-gray-100 hover:border-admin-primary-200 hover:shadow-sm'
                                        }`}
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-8 h-8 ${statusConfig.bg} rounded-lg flex items-center justify-center`}>
                                                <StatusIcon className={`w-4 h-4 ${statusConfig.text}`} />
                                            </div>
                                            <div>
                                                <h4 className={`font-bold text-sm ${order.status === 'cancelled' ? 'text-red-400 line-through' : 'text-gray-800'}`}>#{order.orderCode ?? order.id}</h4>
                                                <p className="text-xs text-gray-500">{order.placedTime}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}>
                                        {statusConfig.label}
                                    </span>

                                    <p className={`text-sm font-medium mt-3 mb-1 ${order.status === 'cancelled' ? 'text-gray-400' : 'text-gray-700'}`}>{order.customerName}</p>
                                    <p className="text-xs text-gray-500 truncate">{order.address}</p>

                                    <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center">
                                        <span className="text-xs font-medium text-gray-600">Tổng:</span>
                                        <span className={`text-sm font-bold ${order.status === 'cancelled' ? 'text-red-400 line-through' : 'text-admin-primary-600'}`}>{order.total.toLocaleString()}đ</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Center: Order Details */}
                {selectedOrder && (
                    <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-6">
                        {/* Order Header */}
                        <div className="flex items-start justify-between mb-6 pb-6 border-b-2 border-gray-100">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800 mb-2">Chi tiết đơn hàng</h2>
                                <div className="flex items-center gap-3 flex-wrap">
                                    <span className="text-sm text-gray-600">
                                        Đặt lúc {selectedOrder.placedDate} • {selectedOrder.placedTime}
                                    </span>
                                    <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${selectedOrder.paymentStatus === 'PAID ONLINE'
                                        ? 'bg-green-100 text-green-700 border border-green-200'
                                        : 'bg-amber-100 text-amber-700 border border-amber-200'
                                        }`}>
                                        {selectedOrder.paymentStatus}
                                    </span>
                                </div>
                            </div>
                            {(() => {
                                const statusConfig = getStatusConfig(selectedOrder.status);
                                return (
                                    <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}>
                                        {statusConfig.label}
                                    </span>
                                );
                            })()}
                        </div>

                        {/* Customer Info */}
                        <div className="mb-6">
                            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                <div className="w-8 h-8 bg-admin-primary-100 rounded-lg flex items-center justify-center">
                                    <User className="w-4 h-4 text-admin-primary-600" />
                                </div>
                                Thông tin khách hàng
                            </h3>
                            <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-xl p-4 space-y-2.5">
                                <div className="flex items-center gap-2 text-sm">
                                    <User className="w-4 h-4 text-gray-400" />
                                    <span className="font-medium text-gray-700">{selectedOrder.customerName}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <Phone className="w-4 h-4 text-gray-400" />
                                    <span className="text-gray-600">{selectedOrder.phone}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <Mail className="w-4 h-4 text-gray-400" />
                                    <span className="text-gray-600">{selectedOrder.email}</span>
                                </div>
                                <div className="flex items-start gap-2 text-sm">
                                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                                    <span className="text-gray-600">{selectedOrder.address}</span>
                                </div>
                            </div>
                        </div>

                        {/* Order Items */}
                        <div className="mb-6">
                            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                Chi tiết món ăn
                                {selectedOrder.cancelledItems > 0 && (
                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-600 border border-red-200">
                                        {selectedOrder.cancelledItems} món hủy
                                    </span>
                                )}
                            </h3>
                            <div className="space-y-3">
                                {selectedOrder.items.map((item, idx) => {
                                    const isCancelled = item.itemStatus === 'CANCELLED';
                                    return (
                                        <div key={idx} className={`flex justify-between items-start p-3 rounded-xl border ${isCancelled
                                            ? 'bg-red-50/50 border-red-200'
                                            : 'bg-gray-50 border-transparent'
                                            }`}>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isCancelled ? 'bg-red-400' : item.itemStatus === 'READY' ? 'bg-blue-400' : item.itemStatus === 'COOKING' ? 'bg-orange-400' : 'bg-gray-300'
                                                        }`} />
                                                    <p className={`font-medium ${isCancelled ? 'text-red-400 line-through' : 'text-gray-800'}`}>
                                                        {item.name}
                                                    </p>
                                                    {isCancelled && (
                                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-600 uppercase">Đã hủy</span>
                                                    )}
                                                </div>
                                                {isCancelled && item.cancelReason && (
                                                    <p className="text-xs text-red-400 italic mt-1 ml-4">Lý do: {item.cancelReason}</p>
                                                )}
                                                {item.description && !isCancelled && (
                                                    <p className="text-xs text-gray-500 mt-0.5 ml-4">{item.description}</p>
                                                )}
                                                <p className={`text-sm mt-1 ml-4 ${isCancelled ? 'text-red-300 line-through' : 'text-gray-600'}`}>
                                                    SL: {item.quantity} × {item.price.toLocaleString()}đ
                                                </p>
                                            </div>
                                            <span className={`font-semibold ml-3 ${isCancelled ? 'text-red-300 line-through' : 'text-gray-800'}`}>
                                                {item.total.toLocaleString()}đ
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Customer Note */}
                        {selectedOrder.customerNote && (
                            <div className="mb-6 p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200">
                                <div className="flex items-start gap-2">
                                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-semibold text-amber-900 mb-1">Ghi chú từ khách hàng:</p>
                                        <p className="text-sm text-amber-800">{selectedOrder.customerNote}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Order Summary — chi tiết giá */}
                        <div className="bg-gradient-to-br from-admin-primary-50 to-pink-50 rounded-xl p-4 border-2 border-admin-primary-100">
                            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2 text-sm">
                                <Package className="w-4 h-4 text-admin-primary-600" /> Chi tiết thanh toán
                            </h3>
                            <div className="space-y-2">
                                {/* Tạm tính */}
                                {selectedOrder.subtotal > 0 && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-600">Tạm tính (tiền món)</span>
                                        <span className="font-medium text-gray-800">{selectedOrder.subtotal.toLocaleString('vi-VN')}đ</span>
                                    </div>
                                )}

                                {/* Thuế */}
                                {selectedOrder.taxFee > 0 && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-600">Thuế VAT (10%)</span>
                                        <span className="font-medium text-gray-800">{selectedOrder.taxFee.toLocaleString('vi-VN')}đ</span>
                                    </div>
                                )}

                                {/* Phí vận chuyển */}
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Phí vận chuyển</span>
                                    <span className="font-medium text-gray-800">
                                        {selectedOrder.shippingFee > 0 ? `${selectedOrder.shippingFee.toLocaleString('vi-VN')}đ` : 'Miễn phí'}
                                    </span>
                                </div>

                                {/* Trừ từ ví */}
                                {selectedOrder.walletDeduction > 0 && (
                                    <div className="flex justify-between text-sm text-red-500 font-semibold">
                                        <span>Trừ từ ví khách</span>
                                        <span>-{selectedOrder.walletDeduction.toLocaleString('vi-VN')}đ</span>
                                    </div>
                                )}

                                {/* Tổng cộng */}
                                <div className="pt-2 border-t-2 border-admin-primary-200 flex justify-between">
                                    <span className="font-semibold text-gray-800">Tổng cộng</span>
                                    <span className="text-xl font-bold text-admin-primary-600">{selectedOrder.total.toLocaleString('vi-VN')}đ</span>
                                </div>

                                {/* Thu hộ (COD) */}
                                {selectedOrder.paymentStatusRaw !== 'PAID' && (
                                    <div className="flex justify-between items-center text-sm pt-1">
                                        <span className="text-orange-600 font-medium flex items-center gap-1.5">
                                            <Truck className="w-4 h-4" /> Shipper cần thu hộ
                                        </span>
                                        <span className="font-bold text-orange-600 text-base">
                                            {(selectedOrder.total - (selectedOrder.walletDeduction || 0)).toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                )}

                                {/* Trạng thái thanh toán */}
                                <div className="flex justify-between items-center text-sm pt-1">
                                    <span className="text-gray-500">Trạng thái TT</span>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                        selectedOrder.paymentStatusRaw === 'PAID'
                                            ? 'bg-green-100 text-green-700 border border-green-200'
                                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                                    }`}>
                                        {selectedOrder.paymentStatusRaw === 'PAID' ? <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Đã thanh toán</span> : <span className="flex items-center gap-1"><Hourglass className="w-3 h-3" /> Chưa thanh toán</span>}
                                    </span>
                                </div>

                                {/* Phương thức thanh toán */}
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Phương thức</span>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                                        selectedOrder.paymentMethodRaw === 'COD'
                                            ? 'bg-orange-100 text-orange-700'
                                            : selectedOrder.paymentMethodRaw === 'VNPAY'
                                                ? 'bg-blue-100 text-blue-700'
                                                : selectedOrder.paymentMethodRaw === 'WALLET'
                                                    ? 'bg-purple-100 text-purple-700'
                                                    : 'bg-gray-100 text-gray-600'
                                    }`}>
                                        {selectedOrder.paymentMethodRaw === 'COD' ? <><CheckCircle2 className="w-3 h-3" /> COD</>
                                            : selectedOrder.paymentMethodRaw === 'VNPAY' ? <><Navigation className="w-3 h-3" /> VNPay</>
                                            : selectedOrder.paymentMethodRaw === 'WALLET' ? <><Wallet className="w-3 h-3" /> Ví</>
                                            : selectedOrder.paymentMethodRaw === 'SEPAY' ? <><CheckCircle2 className="w-3 h-3" /> SePay</>
                                            : selectedOrder.paymentMethodRaw}
                                    </span>
                                </div>
                            </div>

                            {/* Refund Info */}
                            {selectedOrder.refundDetails && parseFloat(selectedOrder.refundDetails.refundAmount ?? 0) > 0 && (
                                <div className="mt-3 pt-3 border-t-2 border-red-200 space-y-1.5">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-red-600 font-medium flex items-center gap-1"><RefreshCw className="w-4 h-4" /> Cần hoàn tiền:</span>
                                        <span className="font-bold text-red-600">
                                            {parseFloat(selectedOrder.refundDetails.refundAmount).toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs text-gray-500">Trạng thái:</span>
                                        {selectedOrder.refundDetails.refundStatus === 'COMPLETED' ? (
                                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 border border-green-200 flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> Đã hoàn</span>
                                        ) : (
                                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200 animate-pulse flex items-center gap-1"><Hourglass className="w-3 h-3"/> Chờ hoàn</span>
                                        )}
                                    </div>
                                    {selectedOrder.refundDetails.refundNote && (
                                        <p className="text-xs text-gray-400 italic">{selectedOrder.refundDetails.refundNote}</p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Driver Info */}
                        {selectedOrder.driver && (
                            <div className="mt-6 bg-gradient-to-br from-admin-primary-50 to-admin-primary-100/50 rounded-xl p-4 border border-admin-primary-200">
                                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                    <div className="w-8 h-8 bg-admin-primary-100 rounded-lg flex items-center justify-center">
                                        <Truck className="w-4 h-4 text-admin-primary-600" />
                                    </div>
                                    Thông tin tài xế
                                </h3>
                                <div className="space-y-2">
                                    <p className="text-sm font-medium text-gray-700">Tài xế: {selectedOrder.driver}</p>
                                    <p className="text-sm text-gray-600">SĐT: {selectedOrder.driverPhone}</p>
                                    <p className="text-sm text-admin-primary-600 font-medium flex items-center gap-1">
                                        <Navigation className="w-4 h-4" />
                                        {selectedOrder.estimatedTime}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="mt-6 space-y-3">

                            {/* ĐÃ HỦY — hiển thị thông báo thay vì nút */}
                            {selectedOrder.status === 'cancelled' && (
                                <div className="w-full px-5 py-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl">
                                    <div className="flex items-center gap-2 mb-1">
                                        <XCircle className="w-5 h-5 flex-shrink-0" />
                                        <span className="font-semibold text-sm">Đơn hàng đã bị hủy</span>
                                    </div>
                                    {selectedOrder.customerNote?.includes('[Bếp từ chối]') && (
                                        <p className="text-xs text-red-500 mt-1 pl-7">
                                            {selectedOrder.customerNote.replace('[Auto-cancel] Bếp từ chối toàn bộ món:', 'Lý do bếp từ chối:')}
                                        </p>
                                    )}
                                    <p className="text-xs text-red-400 mt-1 pl-7">Không thể thực hiện thêm thao tác.</p>
                                </div>
                            )}

                            {/* 1️⃣ XÁC NHẬN NHẬN ĐƠN — PENDING_RECEPTION */}
                            {selectedOrder.status === 'ordered' && (
                                <button
                                    onClick={handleConfirmOrder}
                                    disabled={actionLoading === selectedOrder.id}
                                    className="w-full px-4 py-3 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-xl hover:shadow-lg hover:from-admin-primary-600 hover:to-admin-primary-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <CheckCircle2 className="w-5 h-5" />
                                    {actionLoading === selectedOrder.id ? 'Đang xử lý...' : 'Xác nhận nhận đơn'}
                                </button>
                            )}

                            {/* ══════════════════════════════════════════════════════════
                                 LUỒNG TRẠNG THÁI ĐỦ VÀ CHÍNH XÁC:
                                 1. CONFIRMED_BY_RECEPTION  → Chờ shipper/bếp
                                 2. PREPARING               → Bếp đang nấu
                                 3. READY_FOR_DELIVERY      → Nấu xong — chờ Waiter mang ra
                                 4. READY_AT_COUNTER        → Đã tại quầy → Mới được giao shipper
                                 5. SHIPPING                → Đang giao
                            ══════════════════════════════════════════════════════════ */}

                            {/* 1. Xác nhận xong — chờ shipper nhận đơn */}
                            {selectedOrder.orderStatus === 'CONFIRMED_BY_RECEPTION' && !selectedOrder.shipperAssigned && (
                                <div className="w-full px-4 py-3 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl text-sm font-medium flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                                    <span>Đã xác nhận — đang chờ shipper nhận đơn và bếp bắt đầu nấu.</span>
                                </div>
                            )}

                            {/* 1b. Shipper đã nhận đơn, chờ bếp nấu */}
                            {selectedOrder.orderStatus === 'CONFIRMED_BY_RECEPTION' && selectedOrder.shipperAssigned && !selectedOrder.shipperArrived && (
                                <div className="w-full px-4 py-3 bg-admin-primary-50 border border-admin-primary-200 text-admin-primary-700 rounded-xl text-sm font-medium flex items-center gap-2">
                                    <Truck className="w-5 h-5 flex-shrink-0" />
                                    <span>Shipper đã nhận đơn — đang trên đường tới quán, đồng thời bếp bắt đầu nấu.</span>
                                </div>
                            )}

                            {/* 1c. Shipper ĐÃ ĐẾN, bếp chưa bắt đầu */}
                            {selectedOrder.orderStatus === 'CONFIRMED_BY_RECEPTION' && selectedOrder.shipperArrived && (
                                <div className="w-full px-4 py-3 bg-red-50 border-2 border-red-300 text-red-700 rounded-xl text-sm font-semibold flex items-center gap-2">
                                    <AlertCircle className="w-5 h-5 animate-bounce flex-shrink-0" />
                                    <span>Shipper đã đến quán đang chờ — BẾP CHƯA BẮT ĐẦU NẤU!</span>
                                </div>
                            )}

                            {/* 2. Bếp đang nấu */}
                            {selectedOrder.orderStatus === 'PREPARING' && !selectedOrder.shipperArrived && (
                                <div className="w-full px-4 py-3 bg-orange-50 border border-orange-200 text-orange-700 rounded-xl text-sm font-medium flex items-center gap-2">
                                    <Flame className="w-5 h-5 flex-shrink-0" />
                                    <span>Bếp đang nấu món — Shipper đang trên đường tới.</span>
                                </div>
                            )}

                            {selectedOrder.orderStatus === 'PREPARING' && selectedOrder.shipperArrived && (
                                <div className="w-full px-4 py-3 bg-orange-50 border-2 border-orange-300 text-orange-800 rounded-xl text-sm font-semibold flex items-center gap-2">
                                    <Flame className="w-5 h-5 flex-shrink-0" />
                                    <span>Bếp đang nấu món — <strong>Shipper ĐÃ ĐẾN quán đang chờ!</strong></span>
                                </div>
                            )}

                            {/* 3. Nấu xong — CHẶN lại, phải chờ Waiter mang ra quầy */}
                            {selectedOrder.orderStatus === 'READY_FOR_DELIVERY' && (
                                <div className="w-full space-y-2">
                                    <div className="px-4 py-3 bg-amber-50 border-2 border-amber-300 text-amber-800 rounded-xl text-sm font-semibold flex items-start gap-3">
                                        <Hourglass className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-bold">Món đã nấu xong — Đang chờ Nhân viên phục vụ mang ra quầy</p>
                                            <p className="text-xs font-normal text-amber-700 mt-1">
                                                Nhân viên phục vụ đang lấy đơn từ bếp. Khi họ xác nhận <em>"Đã để tại quầy"</em>, lễ tân mới có thể giao cho shipper.
                                            </p>
                                        </div>
                                    </div>
                                    {selectedOrder.shipperArrived && (
                                        <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                                            <Package className="w-4 h-4 flex-shrink-0" /> <span>Shipper đã đến quán — vui lòng đợi thêm ít phút!</span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* 4. ĐÃ MANG RA QUẦY → Giao luôn cho Shipper (đã assign trước) */}
                            {(selectedOrder.orderStatus === 'READY_AT_COUNTER' || selectedOrder.orderStatus === 'PREPARING_FOR_DELIVERY') && (
                                <div className="w-full space-y-3">
                                    {/* Banner xác nhận đồ đã ở quầy */}
                                    <div className="px-4 py-3 bg-teal-50 border border-teal-200 text-teal-700 rounded-xl text-sm font-medium flex items-center gap-2">
                                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                                        <div>
                                            <p className="font-semibold">Đồ đã ở quầy lễ tân — Sẵn sàng bàn giao!</p>
                                            {selectedOrder.driver && (
                                                <p className="text-xs mt-0.5 text-teal-600 flex items-center gap-1">
                                                    <Truck className="w-3 h-3 flex-shrink-0" /> Shipper: <strong>{selectedOrder.driver}</strong>{selectedOrder.driverPhone ? ` · ${selectedOrder.driverPhone}` : ''}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Nút bàn giao trực tiếp — Shipper đã assign từ trước */}
                                    <button
                                        onClick={() => handleUpdateStatus('delivering')}
                                        disabled={actionLoading === `status-${selectedOrder.id}`}
                                        className="w-full px-4 py-3.5 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-xl hover:shadow-lg hover:from-admin-primary-600 hover:to-admin-primary-700 active:scale-[0.99] transition-all font-semibold flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
                                    >
                                        <Truck className="w-5 h-5" />
                                        {actionLoading === `status-${selectedOrder.id}` ? 'Đang xử lý...' : 'Xác nhận bàn giao cho Shipper'}
                                    </button>
                                </div>
                            )}

                            {/* 5. Giao hàng đang chạy */}
                            {selectedOrder.orderStatus === 'SHIPPING' && (
                                <div className="w-full px-4 py-3 bg-admin-primary-50 border border-admin-primary-200 text-admin-primary-700 rounded-xl text-sm font-medium flex items-center gap-2">
                                    <Bike className="w-5 h-5 flex-shrink-0" />
                                    <span>Shipper đang giao hàng đến khách...</span>
                                </div>
                            )}

                            {/* 6. Đã giao xong */}
                            {selectedOrder.status === 'delivered' && (
                                <div className="w-full px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-semibold flex items-center gap-2">
                                    <PartyPopper className="w-5 h-5 flex-shrink-0" />
                                    <span>Đơn hàng đã giao thành công cho khách!</span>
                                </div>
                            )}

                            {/* HỦY ĐƠN — chỉ cho ordered hoặc received */}
                            {(selectedOrder.status === 'ordered' || selectedOrder.status === 'received') && (
                                <button
                                    onClick={handleCancelOrder}
                                    disabled={actionLoading === `cancel-${selectedOrder.id}`}
                                    className="w-full px-4 py-3 bg-white text-red-500 border border-red-200 rounded-xl hover:bg-red-50 transition-colors font-medium disabled:opacity-50"
                                >
                                    {actionLoading === `cancel-${selectedOrder.id}` ? 'Đang hủy...' : 'Hủy Đơn Hàng'}
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Right: GPS Map with Order Status */}
                {selectedOrder && (
                    <div className="lg:col-span-4 space-y-4">
                        {/* GPS Map */}
                        <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm overflow-hidden">
                            <div className="bg-gradient-to-br from-admin-primary-50 to-pink-50 p-4 border-b-2 border-admin-primary-100">
                                <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                                    <div className="w-8 h-8 bg-admin-primary-100 rounded-lg flex items-center justify-center">
                                        <MapPin className="w-4 h-4 text-admin-primary-600" />
                                    </div>
                                    Vị trí giao hàng
                                    {/* Badge trạng thái tracking */}
                                    {selectedOrder.orderStatus === 'SHIPPING' ? (
                                        <div className="ml-auto flex items-center gap-2">
                                            <div className="relative flex h-2.5 w-2.5">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-emerald-400" />
                                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                                            </div>
                                            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">LIVE GPS <Truck className="w-3 h-3" /></span>
                                        </div>
                                    ) : (
                                        <span className="ml-auto text-xs text-gray-400 font-normal">Bản đồ tĩnh</span>
                                    )}
                                </h3>
                            </div>

                            {/* ═══════════════════════════════════════════════════════
                                Khi đơn SHIPPING → ShipperMap realtime (role=customer)
                                Khi trạng thái khác → Leaflet Map tĩnh
                            ════════════════════════════════════════════════════════ */}

                            {selectedOrder.orderStatus === 'SHIPPING' ? (
                                /* ── LIVE MAP: ShipperMap role=customer (nhận GPS từ WebSocket) ── */
                                <div style={{ height: '320px' }} className="relative">
                                    <ShipperMap
                                        role="customer"
                                        orderId={selectedOrder.id}
                                        deliveryGps={selectedOrder.gps}
                                        deliveryAddress={selectedOrder.address}
                                        driverGps={selectedOrder.driverGps}
                                    />
                                </div>
                            ) : (
                                /* ── STATIC MAP: Leaflet thường cho các trạng thái khác ── */
                                <div style={{ height: '320px' }}>
                                    <MapContainer
                                        key={selectedOrder.id}
                                        center={[selectedOrder.gps.lat, selectedOrder.gps.lng]}
                                        zoom={14}
                                        style={{ height: '100%', width: '100%' }}
                                        scrollWheelZoom={false}
                                    >
                                        <TileLayer
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />
                                        <MapRecenter center={[selectedOrder.gps.lat, selectedOrder.gps.lng]} />

                                        {/* Restaurant marker */}
                                        <Marker position={[RESTAURANT_LAT, RESTAURANT_LNG]} icon={RESTAURANT_ICON()}>
                                            <Popup>
                                                <div className="text-xs">
                                                    <p className="font-bold text-fuchsia-700 flex items-center gap-1"><Store className="w-3 h-3" /> {RESTAURANT_NAME}</p>
                                                </div>
                                            </Popup>
                                        </Marker>

                                        {/* Customer delivery location */}
                                        <Marker position={[selectedOrder.gps.lat, selectedOrder.gps.lng]} icon={CUSTOMER_ICON()}>
                                            <Popup>
                                                <div className="text-xs">
                                                    <p className="font-bold text-admin-primary-700 flex items-center gap-1"><Package className="w-3 h-3" /> {selectedOrder.customerName}</p>
                                                    <p className="text-gray-600">{selectedOrder.address}</p>
                                                </div>
                                            </Popup>
                                        </Marker>

                                        {/* Route line tĩnh: nhà hàng → khách */}
                                        <Polyline
                                            positions={[
                                                [RESTAURANT_LAT, RESTAURANT_LNG],
                                                [selectedOrder.gps.lat, selectedOrder.gps.lng],
                                            ]}
                                            color="#3b82f6"
                                            weight={2}
                                            dashArray="4 4"
                                            opacity={0.5}
                                        />
                                    </MapContainer>
                                </div>
                            )}

                        </div>


                        {/* Order Status Timeline */}
                        <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-5">
                            <h3 className="font-semibold text-gray-800 mb-4">Order Status</h3>
                            <div className="relative">
                                {selectedOrder.timeline.map((step, idx) => {
                                    const isActive = idx === selectedOrder.timeline.findIndex(s => !s.completed);
                                    const isLast = idx === selectedOrder.timeline.length - 1;

                                    return (
                                        <div key={idx} className="relative flex items-start gap-3 pb-6 last:pb-0">
                                            {/* Vertical connecting line */}
                                            {!isLast && (
                                                <div className={`absolute left-3 top-6 w-0.5 h-full ${step.completed ? 'bg-admin-primary-400' : 'bg-gray-200'
                                                    }`} style={{ transform: 'translateX(-50%)' }}></div>
                                            )}

                                            {/* Status icon */}
                                            <div className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${step.completed
                                                ? 'bg-admin-primary-500 text-white'
                                                : isActive
                                                    ? 'bg-admin-primary-200 text-admin-primary-600'
                                                    : 'bg-gray-200 text-gray-400'
                                                }`}>
                                                {step.completed ? (
                                                    <Check className="w-4 h-4" strokeWidth={3} />
                                                ) : (
                                                    <div className="w-2 h-2 rounded-full bg-current"></div>
                                                )}
                                            </div>

                                            {/* Status text */}
                                            <div className="flex-1 min-w-0 pt-0.5">
                                                <div className="flex items-center gap-2">
                                                    <p className={`font-medium text-sm ${step.completed
                                                        ? 'text-gray-800'
                                                        : isActive
                                                            ? 'text-admin-primary-600'
                                                            : 'text-gray-400'
                                                        }`}>
                                                        {step.status}
                                                    </p>
                                                    {/* Shipper arrival badge - show next to 'Shipper nhận' step */}
                                                    {idx === 2 && step.completed && (
                                                        selectedOrder.shipperArrived ? (
                                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 border border-green-200 whitespace-nowrap flex items-center gap-1">
                                                                <CheckCircle2 className="w-3 h-3"/> Đã đến quán
                                                            </span>
                                                        ) : (
                                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 animate-pulse whitespace-nowrap flex items-center gap-1">
                                                                <Hourglass className="w-3 h-3"/> Chưa đến
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                                {step.time && (
                                                    <p className={`text-xs mt-0.5 ${step.completed
                                                        ? 'text-gray-500'
                                                        : isActive
                                                            ? 'text-admin-primary-500'
                                                            : 'text-gray-400'
                                                        }`}>
                                                        {step.time}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OrderWebsitePage;

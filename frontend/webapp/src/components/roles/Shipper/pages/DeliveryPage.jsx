import React, { useState, useEffect, useCallback } from 'react';
import { FaTruck, FaCheckCircle, FaClock, FaMapMarkerAlt, FaPhoneAlt, FaBoxOpen, FaMotorcycle } from 'react-icons/fa';
import { MdDeliveryDining } from 'react-icons/md';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import { orderAPI } from '../../../../services/orderAPI';
import { useUser } from '@clerk/clerk-react';

// ─── Delivery Page ──────────────────────────────────────────────────────────────
const DeliveryPage = () => {
    const { user } = useUser();
    const [order, setOrder] = useState(null);

    const fetchData = useCallback(async () => {
        const driverId = user?.id;
        if (!driverId) return;
        try {
            // Lấy chuyến hàng đang giao của shipper hiện tại
            const res = await shippingRestAPI.getActiveByDriver(driverId);
            const data = res?.data?.data || res?.data || [];
            
            // Tìm shipment của shipper (đang chờ lấy hoặc đang giao)
            const active = data.find(s => ['ASSIGNING', 'PICKING_UP', 'SHIPPING'].includes(s.status));
            
            if (active) {
                let currentOrderStatus = '';
                try {
                    const orderRes = await orderAPI.getOrderById(active.orderId);
                    currentOrderStatus = orderRes?.data?.orderStatus || '';
                } catch (err) {
                    console.error("Failed to fetch order status", err);
                }

                setOrder({
                    id: active.id,
                    orderId: active.orderId,
                    status: active.status,
                    orderStatus: currentOrderStatus,
                    orderCode: active.packageDescription || active.id.substring(0, 8).toUpperCase(),
                    customer: active.customerInfo?.recipientName || 'Khách hàng',
                    phone: active.customerInfo?.recipientPhone || '—',
                    pickupAddress: 'Trung tâm Học liệu, Trường Đại học Cần Thơ',
                    deliveryAddress: active.deliveryInfo?.deliveryAddress || 'Khu Ký túc xá B, ĐH Cần Thơ',
                    note: active.specialInstructions || '',
                    fee: Number(active.shippingFee) || 0,
                    // Note: shipping-service không giữ chi tiết item. Tạm placeholder hoặc ẩn
                    items: [], 
                    assignedAt: active.updatedAt || active.createdAt,
                });
            } else {
                setOrder(null);
            }
        } catch (e) {
            console.error(e);
        }
    }, [user?.id]);

    useEffect(() => {
        fetchData();
        const iv = setInterval(fetchData, 5000); // Tăng tốc độ poll lên 5s
        return () => clearInterval(iv);
    }, [fetchData]);

    const handleStatusUpdate = async (newStatus, noteMsg) => {
        if (!order) return;
        try {
            await shippingRestAPI.updateStatus(order.id, {
                status: newStatus,
                updatedBy: user?.id,
                updatedByName: user?.fullName || 'Shipper',
                note: noteMsg
            });
            
            // Xóa UI ngay để tránh giật lag
            if (newStatus === 'DELIVERED') setOrder(null);
            else setOrder(prev => ({ ...prev, status: newStatus }));
            
            fetchData();
        } catch (e) {
            if (e.response && e.response.status === 400) {
                alert(`Không thể chuyển sang trạng thái ${newStatus}. Vui lòng thử lại sau!`);
            }
            console.error(e);
        }
    };

    const assignedTime = order?.assignedAt
        ? new Date(order.assignedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        : null;

    const canPickUp = order ? ['SHIPPING'].includes(order.orderStatus) : false;
    
    const getPickUpButtonText = () => {
        if (!order) return '';
        if (order.orderStatus === 'PREPARING' || order.orderStatus === 'CONFIRMED_BY_RECEPTION') return 'Bếp đang nấu món...';
        if (order.orderStatus === 'READY_FOR_DELIVERY') return 'Chờ nhân viên mang ra quầy...';
        if (order.orderStatus === 'READY_AT_COUNTER' || order.orderStatus === 'PREPARING_FOR_DELIVERY') return 'Đồ đã tại quầy, chờ bàn giao...';
        if (order.orderStatus === 'SHIPPING') return 'Đã lấy đồ, đi giao ngay';
        return 'Đang chờ xác nhận...';
    };

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {order ? (
                <>
                    {/* ── Thẻ đơn hàng (mobile-first) ── */}
                    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                        {/* Banner trạng thái */}
                        <div className="bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 px-5 py-4 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <MdDeliveryDining className="text-2xl" />
                                    <div>
                                        <p className="font-bold text-base">{order.orderCode}</p>
                                        <p className="text-admin-primary-100 text-xs">
                                            {assignedTime ? `Nhận lúc ${assignedTime}` : 'Đang giao hàng'}
                                        </p>
                                    </div>
                                </div>
                                <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold">
                                    🚀 Đang giao
                                </span>
                            </div>
                        </div>

                        {/* Info */}
                        <div className="p-5 space-y-4">
                            {/* Khách hàng */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Khách hàng</p>
                                    <p className="font-semibold text-gray-800 mt-0.5">{order.customer}</p>
                                </div>
                                {order.phone !== '—' && (
                                    <a href={`tel:${order.phone.replace(/\s/g, '')}`}
                                        className="flex items-center gap-2 px-4 py-2.5 bg-admin-primary-50 border border-admin-primary-200 text-admin-primary-700 rounded-xl text-sm font-semibold hover:bg-admin-primary-100 transition-colors min-h-[44px]">
                                        <FaPhoneAlt className="text-xs" /> {order.phone}
                                    </a>
                                )}
                            </div>

                            <div className="border-t border-gray-50 pt-3 space-y-3">
                                {/* Lấy hàng */}
                                <div className="flex items-start gap-3">
                                    <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <div className="w-2 h-2 rounded-full bg-green-500" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-400 font-medium">Lấy hàng tại</p>
                                        <p className="text-sm text-gray-700 font-medium mt-0.5">{order.pickupAddress}</p>
                                    </div>
                                </div>

                                {/* Đường kẻ nối */}
                                <div className="ml-3.5 w-0.5 h-5 bg-gray-200" />

                                {/* Giao đến */}
                                <div className="flex items-start gap-3">
                                    <div className="w-7 h-7 rounded-full bg-admin-primary-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <FaMapMarkerAlt className="text-admin-primary-500 text-xs" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-400 font-medium">Giao đến</p>
                                        <p className="text-sm text-gray-700 font-medium mt-0.5">{order.deliveryAddress}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Món hàng */}
                            {order.items.length > 0 && (
                                <div className="bg-gray-50 rounded-2xl p-3">
                                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Món hàng ({order.items.length})</p>
                                    <div className="space-y-1">
                                        {order.items.map((item, idx) => (
                                            <p key={idx} className="text-sm text-gray-700">• {item}</p>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Ghi chú */}
                            {order.note && (
                                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-sm text-amber-700">
                                    📝 {order.note}
                                </div>
                            )}

                            {/* Phí */}
                            {order.fee > 0 && (
                                <div className="flex items-center justify-between bg-admin-primary-50 rounded-xl px-4 py-3">
                                    <span className="text-sm text-admin-primary-700 font-medium">Phí giao hàng</span>
                                    <span className="font-bold text-admin-primary-600 text-base">{order.fee.toLocaleString('vi-VN')}₫</span>
                                </div>
                            )}
                        </div>

                        {/* Nút thao tác động theo trạng thái */}
                        <div className="px-5 pb-5">
                            {order.status === 'ASSIGNING' && (
                                <button onClick={() => handleStatusUpdate('PICKING_UP', 'Đang đến lấy hàng')}
                                    className="w-full flex items-center justify-center gap-2 py-4 bg-admin-primary-500 hover:bg-admin-primary-600 active:scale-95 text-white rounded-2xl font-bold text-base transition-all shadow-lg shadow-admin-primary-500/25 min-h-[56px]">
                                    <FaMotorcycle className="text-lg" /> Đang đến nhà hàng
                                </button>
                            )}
                            {order.status === 'PICKING_UP' && (
                                <button 
                                    onClick={() => handleStatusUpdate('SHIPPING', 'Bắt đầu đi giao')}
                                    disabled={!canPickUp}
                                    className={`w-full flex items-center justify-center gap-2 py-4 active:scale-95 text-white rounded-2xl font-bold text-base transition-all shadow-lg min-h-[56px] ${
                                        !canPickUp
                                            ? 'bg-gray-400 cursor-not-allowed shadow-none'
                                            : 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/25'
                                    }`}>
                                    <FaBoxOpen className="text-lg" /> 
                                    {getPickUpButtonText()}
                                </button>
                            )}
                            {order.status === 'SHIPPING' && (
                                <button onClick={() => handleStatusUpdate('DELIVERED', 'Giao hàng thành công')}
                                    className="w-full flex items-center justify-center gap-2 py-4 bg-green-500 hover:bg-green-600 active:scale-95 text-white rounded-2xl font-bold text-base transition-all shadow-lg shadow-green-500/25 min-h-[56px]">
                                    <FaCheckCircle className="text-lg" /> Xác nhận đã giao hàng
                                </button>
                            )}
                        </div>
                    </div>
                </>
            ) : (
                /* ── Không có đơn ── */
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-12 text-center">
                    <FaTruck className="mx-auto text-6xl text-admin-primary-200 mb-5" />
                    <h2 className="text-xl font-bold text-gray-700 mb-2">Không có đơn đang giao</h2>
                    <p className="text-gray-400 text-sm">Vào trang <strong>Đơn hàng</strong> để nhận đơn mới.</p>
                </div>
            )}
        </div>
    );
};

export default DeliveryPage;

import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import {
    FaTruck, FaBoxOpen, FaClock, FaFilter, FaMapMarkerAlt, FaPhoneAlt,
    FaChevronLeft, FaChevronRight, FaMoneyBillWave, FaSync, FaCheckCircle
} from 'react-icons/fa';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import { orderAPI } from '../../../../services/orderAPI';

import { toast } from '../../../../utils/toast';

// Helper hiển thị trạng thái thanh toán cho shipper
const PaymentBadge = ({ paymentMethod, codAmount, size = 'sm' }) => {
    const isPrepaid = paymentMethod === 'PREPAID';
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full font-bold ${
            size === 'sm' ? 'text-[10px]' : 'text-xs'
        } ${
            isPrepaid ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
        }`}>
            {isPrepaid ? (
                <><FaCheckCircle className="text-[9px]" /> Đã thanh toán</>
            ) : (
                <><FaMoneyBillWave className="text-[9px]" /> Thu hộ {codAmount > 0 ? `${codAmount.toLocaleString('vi-VN')}₫` : 'COD'}</>
            )}
        </span>
    );
};

const PAGE_SIZE = 5;

const OrdersPage = () => {
    const { user } = useUser();
    const [shipments, setShipments] = useState([]);
    const [filter, setFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [acceptingId, setAcceptingId] = useState(null);

    const fetchPending = useCallback(async () => {
        try {
            const res = await shippingRestAPI.getPendingShipments();
            const data = res?.data?.data || res?.data || [];
            setShipments(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error('Lỗi lấy đơn chờ:', e);
        }
    }, []);

    useEffect(() => {
        fetchPending();
        const iv = setInterval(fetchPending, 15000);
        return () => clearInterval(iv);
    }, [fetchPending]);

    /** Map ShipmentResponse → display object */
    const mapShipment = (s) => ({
        id: s.id,
        orderId: s.orderId,
        orderCode: s.packageDescription || s.id?.substring(0, 8)?.toUpperCase(),
        customer: s.customerInfo?.recipientName || 'Khách hàng',
        phone: s.customerInfo?.recipientPhone || '—',
        deliveryAddress: s.deliveryInfo?.deliveryAddress || 'Chưa có địa chỉ',
        shippingFee: Number(s.shippingFee) || 0,
        codAmount: Number(s.codAmount) || 0,
        paymentMethod: s.paymentMethod || 'COD',
        createdAt: s.createdAt,
    });

    const getBroadcastLabel = (ts) => {
        if (!ts) return null;
        const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
        if (diff < 1) return 'Vừa có';
        if (diff < 60) return `${diff} phút trước`;
        return new Date(ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    };

    const handleAccept = async (shipmentId, orderId) => {
        if (!user?.id) { toast.error('Vui lòng đăng nhập!'); return; }
        
        // KIỂM TRA ĐƠN HIỆN TẠI
        try {
            setAcceptingId(shipmentId);
            const activeRes = await shippingRestAPI.getActiveByDriver(user.id);
            const activeList = activeRes?.data?.data || activeRes?.data || [];
            if (activeList.length > 0) {
                toast.warning('Phải hoàn tất đơn hiện tại trước khi nhận tiếp!');
                setAcceptingId(null);
                return;
            }
        } catch (e) {
            console.error('Lỗi kiểm tra đơn active:', e);
        }

        try {
            // 1. Shipper nhận đơn → Shipment: IDLE → ASSIGNING
            await shippingRestAPI.assignShipper(shipmentId, {
                driverId: user.id,
                driverName: user.fullName || 'Shipper',
                driverPhone: user.primaryPhoneNumber?.phoneNumber || '',
            });

            // 2. Sau khi shipper nhận → kích hoạt bếp nấu (CONFIRMED_BY_RECEPTION)
            if (orderId) {
                try {
                    await orderAPI.confirmByReception(orderId, user.id);
                } catch (confirmErr) {
                    console.warn('Không thể confirm order cho bếp:', confirmErr?.response?.data?.message);
                }
            }

            setShipments(prev => prev.filter(s => s.id !== shipmentId));
        } catch (e) {
            console.error('Nhận đơn thất bại:', e);
            alert('Nhận đơn thất bại: ' + (e?.response?.data?.message || e.message));
        } finally {
            setAcceptingId(null);
        }
    };

    const displayed = shipments.map(mapShipment);
    const filtered = filter === 'cod' ? displayed.filter(o => o.paymentMethod === 'COD') : displayed;
    const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
    const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const pillBase = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors cursor-pointer';
    const pillActive = 'border-admin-primary-300 bg-admin-primary-50 text-admin-primary-700';
    const pillOff = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-4">
                {[
                    { label: 'Đơn chờ nhận', value: displayed.length, icon: <FaBoxOpen />, color: 'text-admin-primary-600', bg: 'bg-admin-primary-50' },
                    { label: 'Thời gian dự kiến', value: '~20 phút', icon: <FaClock />, color: 'text-amber-600', bg: 'bg-amber-50' },
                ].map((s, i) => (
                    <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${s.color} ${s.bg}`}>{s.icon}</div>
                        <div>
                            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
                            <p className="text-xl font-bold text-gray-900 leading-none mt-0.5">{s.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main table card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold text-gray-900">Đơn hàng cần giao</h1>
                        <p className="text-sm text-gray-500 mt-1">{displayed.length} đơn đang chờ shipper nhận</p>
                    </div>
                    <button onClick={fetchPending}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-admin-primary-50 hover:bg-admin-primary-100 text-admin-primary-700 text-sm font-semibold transition-colors">
                        <FaSync className="text-xs" /> Làm mới
                    </button>
                </div>

                {/* Filter pills */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                    <FaFilter className="text-gray-400 text-xs" />
                    {[{ val: 'all', label: `Tất cả (${displayed.length})` }, { val: 'cod', label: `COD (${displayed.filter(o => o.paymentMethod === 'COD').length})` }]
                        .map(opt => (
                            <button key={opt.val} onClick={() => { setFilter(opt.val); setPage(1); }}
                                className={`${pillBase} ${filter === opt.val ? pillActive : pillOff}`}>{opt.label}</button>
                        ))}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <th className="px-4 py-3">Đơn / Thời gian</th>
                                <th className="px-4 py-3">Khách hàng</th>
                                <th className="px-4 py-3">Địa chỉ giao</th>
                                <th className="px-4 py-3">Phí giao</th>
                                <th className="px-4 py-3">Thu hộ</th>
                                <th className="px-4 py-3">TT thanh toán</th>
                                <th className="px-4 py-3">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {visible.length === 0 ? (
                                <tr><td colSpan="7" className="py-12 text-center text-gray-400">
                                    <FaTruck className="mx-auto text-4xl mb-3 text-admin-primary-200" />
                                    <p className="font-medium text-gray-500">Không có đơn nào đang chờ</p>
                                </td></tr>
                            ) : visible.map(o => (
                                <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                                    <td className="px-4 py-3.5">
                                        <p className="font-semibold text-gray-700 text-xs">{o.orderCode}</p>
                                        {getBroadcastLabel(o.createdAt) && (
                                            <span className="text-xs text-amber-600 flex items-center gap-1 mt-0.5">
                                                <FaClock className="text-[10px]" />{getBroadcastLabel(o.createdAt)}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <p className="text-sm font-medium text-gray-700">{o.customer}</p>
                                        <p className="text-xs text-gray-400">{o.phone}</p>
                                    </td>
                                    <td className="px-4 py-3.5 text-xs text-gray-600 max-w-[180px]">
                                        <span className="flex items-start gap-1">
                                            <FaMapMarkerAlt className="text-admin-primary-400 mt-0.5 flex-shrink-0" />
                                            <span className="line-clamp-2">{o.deliveryAddress}</span>
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <p className="font-bold text-admin-primary-600 text-sm">
                                            {o.shippingFee > 0 ? `${o.shippingFee.toLocaleString('vi-VN')}₫` : '—'}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        {o.codAmount > 0 ? (
                                            <p className="font-bold text-orange-600 text-sm flex items-center gap-1">
                                                <FaMoneyBillWave className="text-[10px]" />
                                                {o.codAmount.toLocaleString('vi-VN')}₫
                                            </p>
                                        ) : (
                                            <span className="text-xs text-green-600 font-medium">Đã TT online</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <PaymentBadge paymentMethod={o.paymentMethod} codAmount={o.codAmount} />
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <button onClick={() => handleAccept(o.id, o.orderId)} disabled={acceptingId === o.id}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-admin-primary-500 hover:bg-admin-primary-600 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50">
                                            <FaTruck className="text-[10px]" />
                                            {acceptingId === o.id ? 'Đang xử lý...' : 'Nhận đơn'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Mobile cards */}
                <div className="md:hidden space-y-3">
                    {visible.length === 0 ? (
                        <div className="py-12 text-center text-gray-400">
                            <FaTruck className="mx-auto text-4xl mb-3 text-admin-primary-200" />
                            <p className="font-medium text-gray-500">Không có đơn nào đang chờ</p>
                        </div>
                    ) : visible.map(o => (
                        <div key={o.id} className="bg-gray-50 rounded-2xl border border-gray-100 p-4 space-y-3">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">{o.orderCode}</p>
                                    {getBroadcastLabel(o.createdAt) && (
                                        <span className="text-xs text-amber-600 flex items-center gap-1 mt-0.5">
                                            <FaClock className="text-[10px]" />{getBroadcastLabel(o.createdAt)}
                                        </span>
                                    )}
                                </div>
                                <PaymentBadge paymentMethod={o.paymentMethod} codAmount={o.codAmount} />
                            </div>

                            <div className="space-y-1.5 text-sm">
                                <div className="flex items-center gap-2 text-gray-700">
                                    <span className="font-medium">{o.customer}</span>
                                    {o.phone !== '—' && (
                                        <a href={`tel:${o.phone.replace(/\s/g, '')}`}
                                            className="flex items-center gap-1 text-admin-primary-600 text-xs border border-admin-primary-200 rounded-lg px-2 py-0.5">
                                            <FaPhoneAlt className="text-[10px]" />{o.phone}
                                        </a>
                                    )}
                                </div>
                                <div className="flex items-start gap-1 text-gray-500 text-xs">
                                    <FaMapMarkerAlt className="text-admin-primary-400 mt-0.5 flex-shrink-0" />
                                    <span>{o.deliveryAddress}</span>
                                </div>
                                <div className="flex items-center gap-3 text-xs font-semibold">
                                    {o.shippingFee > 0 && (
                                        <span className="text-admin-primary-600">
                                            Phí: {o.shippingFee.toLocaleString('vi-VN')}₫
                                        </span>
                                    )}
                                    {o.codAmount > 0 && (
                                        <span className="text-orange-600 flex items-center gap-1">
                                            <FaMoneyBillWave className="text-[10px]" />
                                            Thu hộ: {o.codAmount.toLocaleString('vi-VN')}₫
                                        </span>
                                    )}
                                </div>
                            </div>

                            <button onClick={() => handleAccept(o.id, o.orderId)} disabled={acceptingId === o.id}
                                className="w-full flex items-center justify-center gap-2 py-3 bg-admin-primary-500 hover:bg-admin-primary-600 active:scale-95 text-white rounded-xl font-semibold transition-all text-sm disabled:opacity-50">
                                <FaTruck />
                                {acceptingId === o.id ? 'Đang xử lý...' : 'Nhận đơn giao'}
                            </button>
                        </div>
                    ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                        <span className="text-xs text-gray-500">
                            {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
                        </span>
                        <div className="flex items-center gap-1">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40">
                                <FaChevronLeft size={11} />
                            </button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                                <button key={n} onClick={() => setPage(n)}
                                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border transition-colors ${n === page ? 'bg-admin-primary-500 text-white border-admin-primary-500' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{n}</button>
                            ))}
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

export default OrdersPage;

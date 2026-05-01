import React, { useState, useEffect, useCallback } from 'react';
import { FaBell, FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaUtensils } from 'react-icons/fa';
import { orderAPI } from '../../../../services/orderAPI';
import tableAPI from '../../../../services/tableAPI';

const typeConfig = {
    warning: {
        icon: <FaExclamationTriangle />,
        iconBg: 'bg-amber-100 text-amber-600',
        border: 'border-amber-100',
        dot: 'bg-amber-400',
    },
    info: {
        icon: <FaUtensils />,
        iconBg: 'bg-admin-primary-100 text-admin-primary-600',
        border: 'border-admin-primary-100',
        dot: 'bg-admin-primary-400',
    },
    success: {
        icon: <FaCheckCircle />,
        iconBg: 'bg-emerald-100 text-emerald-600',
        border: 'border-emerald-100',
        dot: 'bg-emerald-400',
    },
};

const getElapsedMinutes = (dateString) => {
    if (!dateString) return 0;
    const diff = Math.floor((new Date() - new Date(dateString)) / 60000);
    return Math.max(0, diff);
};

const NotificationPage = () => {
    const [notifications, setNotifications] = useState([]);
    const [filter, setFilter] = useState('Tất cả');

    const fetchData = useCallback(async () => {
        try {
            const [activeRes, paymentRes, tableRes] = await Promise.allSettled([
                orderAPI.getDineInActiveOrders(),
                orderAPI.getPaymentWaitingOrders(),
                tableAPI.tables.getAll()
            ]);

            const activeData = activeRes.status === 'fulfilled' ? (activeRes.value?.data || activeRes.value || []) : [];
            let paymentData = paymentRes.status === 'fulfilled' ? (paymentRes.value?.data || paymentRes.value || []) : [];
            const tableData = tableRes.status === 'fulfilled' ? (tableRes.value?.data || tableRes.value || []) : [];

            const tableMap = {};
            tableData.forEach(t => { tableMap[t.id] = t.name || `T-${t.id}`; });
            const getTableName = (tId) => tableMap[tId] || (tId ? tId.substring(0, 6).toUpperCase() : '?');

            if (Array.isArray(paymentData) && activeData.length > 0) {
                paymentData = activeData.filter(o => o.orderStatus === 'PAYMENT_WAITING' || o.orderStatus === 'PAID');
            } else if (!Array.isArray(paymentData)) {
                paymentData = activeData.filter(o => o.orderStatus === 'PAYMENT_WAITING' || o.orderStatus === 'PAID');
            }

            const newNotifs = [];

            paymentData.forEach(p => {
                const minAgo = getElapsedMinutes(p.updatedAt || p.createdAt);
                newNotifs.push({
                    id: `pay-${p.id}`,
                    type: 'warning',
                    title: 'Yêu cầu thanh toán',
                    message: `Bàn ${getTableName(p.restaurantDetails?.tableId)}: Khách hàng yêu cầu thanh toán (${(p.totalAmount || 0).toLocaleString('vi-VN')}đ).`,
                    time: `${minAgo} phút trước`,
                    read: false,
                });
            });

            activeData.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        const minAgo = getElapsedMinutes(r.updatedAt || r.createdAt);
                        if (r.status === 'READY') {
                            newNotifs.push({
                                id: `ready-${o.id}-${r.roundId}`,
                                type: 'success',
                                title: 'Món đã sẵn sàng',
                                message: `Bàn ${getTableName(o.restaurantDetails?.tableId)}: Lượt ${r.roundId} đã nấu xong, cần mang ra cho khách.`,
                                time: `${minAgo} phút trước`,
                                read: false,
                            });
                        } else if (r.status === 'COOKING') {
                            const cookAgo = getElapsedMinutes(r.createdAt);
                            if (cookAgo > 15) {
                                newNotifs.push({
                                    id: `delay-${o.id}-${r.roundId}`,
                                    type: 'warning',
                                    title: 'Cảnh báo chậm trễ',
                                    message: `Bàn ${getTableName(o.restaurantDetails?.tableId)}: Lượt ${r.roundId} đã chờ hơn 15 phút.`,
                                    time: `${cookAgo} phút trước`,
                                    read: false,
                                });
                            }
                        } else if (r.status === 'PENDING') {
                            newNotifs.push({
                                id: `pending-${o.id}-${r.roundId}`,
                                type: 'info',
                                title: 'Đơn hàng mới',
                                message: `Bàn ${getTableName(o.restaurantDetails?.tableId)}: Lượt ${r.roundId} đang chờ xác nhận.`,
                                time: `${getElapsedMinutes(r.createdAt)} phút trước`,
                                read: false,
                            });
                        }
                    });
                }
            });

            setNotifications(prev => {
                return newNotifs.map(n => {
                    const existing = prev.find(p => p.id === n.id);
                    if (existing && existing.read) {
                        return { ...n, read: true };
                    }
                    return n;
                }).sort((a, b) => {
                    const tA = parseInt(a.time) || 0;
                    const tB = parseInt(b.time) || 0;
                    return tA - tB;
                });
            });

        } catch (e) {
            console.error(e);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 15000);
        return () => clearInterval(interval);
    }, [fetchData]);

    const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    const markRead = (id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));

    const filtered = filter === 'Chưa đọc'
        ? notifications.filter(n => !n.read)
        : filter === 'Đã đọc'
            ? notifications.filter(n => n.read)
            : notifications;

    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
                        Thông báo
                        {unreadCount > 0 && (
                            <span className="text-sm font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">{unreadCount}</span>
                        )}
                    </h1>
                    <p className="text-sm text-gray-500 mt-0.5">Tất cả cảnh báo và cập nhật từ hệ thống.</p>
                </div>
                {unreadCount > 0 && (
                    <button
                        onClick={markAllRead}
                        className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-admin-primary-50 hover:border-admin-primary-200 hover:text-admin-primary-600 transition-all shadow-sm"
                    >
                        ✓ Đánh dấu tất cả đã đọc
                    </button>
                )}
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Tất cả', count: notifications.length, dot: 'bg-gray-400', text: 'text-gray-700', bg: 'bg-gray-50 border-gray-100' },
                    { label: 'Chưa đọc', count: unreadCount, dot: 'bg-red-400', text: 'text-red-700', bg: 'bg-red-50 border-red-100' },
                    { label: 'Đã đọc', count: notifications.length - unreadCount, dot: 'bg-emerald-400', text: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-100' },
                ].map(s => (
                    <div key={s.label} className={`rounded-2xl border ${s.bg} p-4 flex items-center gap-3`}>
                        <span className={`w-3 h-3 rounded-full ${s.dot} flex-shrink-0`} />
                        <div>
                            <p className="text-2xl font-extrabold text-gray-900">{s.count}</p>
                            <p className={`text-xs font-semibold ${s.text}`}>{s.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-2">
                {['Tất cả', 'Chưa đọc', 'Đã đọc'].map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === f
                            ? 'bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white shadow-md'
                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-admin-primary-50 hover:border-admin-primary-200 hover:text-admin-primary-600'
                            }`}
                    >
                        {f}
                    </button>
                ))}
            </div>

            {/* Notification list */}
            <div className="space-y-3">
                {filtered.map(notif => {
                    const cfg = typeConfig[notif.type] || typeConfig.info;
                    return (
                        <div
                            key={notif.id}
                            onClick={() => markRead(notif.id)}
                            className={`bg-white rounded-2xl border shadow-sm transition-all cursor-pointer hover:shadow-md ${notif.read ? 'border-gray-100 opacity-70' : `${cfg.border} shadow-sm`}`}
                        >
                            <div className="flex items-start gap-4 p-4">
                                {/* Icon */}
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${cfg.iconBg}`}>
                                    {cfg.icon}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className={`text-sm font-bold ${notif.read ? 'text-gray-600' : 'text-gray-900'}`}>
                                            {notif.title}
                                        </p>
                                        <span className="hidden text-xs text-gray-400 flex-shrink-0">{notif.time}</span>
                                    </div>
                                    <p className="text-sm text-gray-500 mt-0.5 leading-relaxed">{notif.message}</p>
                                </div>

                                {/* Unread indicator */}
                                {!notif.read && (
                                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5 ${cfg.dot}`} />
                                )}
                            </div>
                        </div>
                    );
                })}

                {filtered.length === 0 && (
                    <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-gray-200 shadow-sm">
                        <FaBell className="mx-auto text-4xl text-gray-200 mb-3" />
                        <p className="text-sm text-gray-500">Không có thông báo nào</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NotificationPage;

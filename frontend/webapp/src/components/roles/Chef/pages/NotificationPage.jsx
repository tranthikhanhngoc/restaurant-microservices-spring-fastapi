import React, { useState, useEffect, useCallback } from 'react';
import { FaBell, FaCheckCircle, FaExclamationTriangle, FaUtensils, FaFilter, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { HiClock } from 'react-icons/hi';
import { orderAPI } from '../../../../services/orderAPI';

const getElapsedMinutes = (dateString) => {
    if (!dateString) return 0;
    const diff = Math.floor((new Date() - new Date(dateString)) / 60000);
    return Math.max(0, diff);
};

const PAGE_SIZE = 5;

// ─── Type label helpers ────────────────────────────────────────────────────────
const typeConfig = {
    new_order: { label: 'Đơn mới', bg: 'bg-admin-primary-50 text-admin-primary-700 border-admin-primary-200', icon: <FaUtensils /> },
    urgent: { label: 'Ưu tiên', bg: 'bg-red-50 text-red-700 border-red-200', icon: <FaExclamationTriangle /> },
    completed: { label: 'Hoàn thành', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <FaCheckCircle /> },
};

const TypeBadge = ({ type }) => {
    const cfg = typeConfig[type] || { label: type, bg: 'bg-gray-100 text-gray-600', icon: <FaBell /> };
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.bg}`}>
            {cfg.icon} {cfg.label}
        </span>
    );
};

// ─── Trang chính ──────────────────────────────────────────────────────────────
const NotificationPage = () => {
    const [notifications, setNotifications] = useState([]);
    const [filterType, setFilterType] = useState('all');
    const [filterRead, setFilterRead] = useState('all');
    const [page, setPage] = useState(1);

    const fetchData = useCallback(async () => {
        try {
            const res = await orderAPI.getKitchenOrders();
            const orders = res?.data || res || [];

            const newNotifs = [];

            orders.forEach(o => {
                if (o.orderRounds) {
                    o.orderRounds.forEach(r => {
                        const minAgo = getElapsedMinutes(r.updatedAt || r.createdAt);
                        const tableCode = o.restaurantDetails?.tableId || '?';
                        const orderCode = o.orderCode || o.id.toString().substring(0, 6).toUpperCase();

                        if (r.status === 'PENDING') {
                            newNotifs.push({
                                id: `pend-${o.id}-${r.roundId}`,
                                type: 'new_order',
                                title: `Đơn hàng mới từ bàn ${tableCode}`,
                                message: `Đơn #${orderCode} lượt ${r.roundId} đang chờ xác nhận.`,
                                time: `${getElapsedMinutes(r.createdAt)} phút trước`,
                                read: false
                            });
                        } else if (r.status === 'COOKING') {
                            const cookAgo = getElapsedMinutes(r.createdAt);
                            if (cookAgo > 15) {
                                newNotifs.push({
                                    id: `urg-${o.id}-${r.roundId}`,
                                    type: 'urgent',
                                    title: `Đơn chờ quá lâu – Bàn ${tableCode}`,
                                    message: `Đơn #${orderCode} lượt ${r.roundId} đã chờ hơn 15 phút.`,
                                    time: `${cookAgo} phút trước`,
                                    read: false
                                });
                            }
                        } else if (r.status === 'READY') {
                            newNotifs.push({
                                id: `comp-${o.id}-${r.roundId}`,
                                type: 'completed',
                                title: `Đơn #${orderCode} đã hoàn tất`,
                                message: `Tất cả món lượt ${r.roundId} của bàn ${tableCode} đã nấu xong.`,
                                time: `${minAgo} phút trước`,
                                read: false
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

    const filtered = notifications.filter(n => {
        if (filterType !== 'all' && n.type !== filterType) return false;
        if (filterRead === 'unread' && n.read) return false;
        if (filterRead === 'read' && !n.read) return false;
        return true;
    });

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const unreadCount = notifications.filter(n => !n.read).length;

    const handleMarkAsRead = id => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    const handleMarkAllAsRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })));

    const pillBase = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors border cursor-pointer';
    const pillActive = 'border-admin-primary-300 bg-admin-primary-50 text-admin-primary-700 hover:bg-admin-primary-100';
    const pillDefault = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Card chính ────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Thông báo</h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {notifications.length} thông báo • <span className="text-admin-primary-600 font-medium">{unreadCount} chưa đọc</span>
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={handleMarkAllAsRead}
                            className="flex items-center gap-2 px-4 py-2.5 bg-admin-primary-500 hover:bg-admin-primary-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm flex-shrink-0"
                        >
                            <FaCheckCircle /> Đánh dấu tất cả đã đọc
                        </button>
                    )}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mb-5">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                        <FaFilter className="text-gray-400" /> Lọc:
                    </span>

                    {/* Type filter */}
                    {[
                        { val: 'all', label: 'Tất cả' },
                        { val: 'new_order', label: 'Đơn mới' },
                        { val: 'urgent', label: 'Ưu tiên' },
                        { val: 'completed', label: 'Hoàn thành' },
                    ].map(opt => (
                        <button key={opt.val} onClick={() => { setFilterType(opt.val); setPage(1); }}
                            className={`${pillBase} ${filterType === opt.val ? pillActive : pillDefault}`}>
                            {opt.label}
                        </button>
                    ))}

                    {/* Read filter */}
                    <button onClick={() => { setFilterRead(filterRead === 'unread' ? 'all' : 'unread'); setPage(1); }}
                        className={`${pillBase} ${filterRead === 'unread' ? pillActive : pillDefault} ml-auto`}>
                        <HiClock className={filterRead === 'unread' ? 'text-admin-primary-500' : 'text-gray-400'} />
                        Chưa đọc ▾
                    </button>

                    <span className="text-xs text-gray-500">
                        Hiển thị <strong className="text-gray-800">{filtered.length}</strong> thông báo
                    </span>
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <th className="px-4 py-3 w-6"></th>
                                <th className="px-4 py-3">Tiêu đề</th>
                                <th className="px-4 py-3">Nội dung</th>
                                <th className="px-4 py-3">Loại</th>
                                <th className="hidden px-4 py-3">Thời gian</th>
                                <th className="px-4 py-3">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {visible.length > 0 ? visible.map(n => (
                                <tr key={n.id} className={`transition-colors ${!n.read ? 'bg-admin-primary-50/40' : 'hover:bg-gray-50/60'}`}>
                                    {/* Unread dot */}
                                    <td className="px-4 py-4 text-center">
                                        {!n.read && <span className="inline-block w-2 h-2 rounded-full bg-admin-primary-500" />}
                                    </td>
                                    <td className="px-4 py-4">
                                        <p className={`font-semibold leading-tight ${!n.read ? 'text-gray-900' : 'text-gray-600'}`}>
                                            {n.title}
                                        </p>
                                    </td>
                                    <td className="px-4 py-4 text-gray-500 max-w-xs">
                                        <p className="truncate">{n.message}</p>
                                    </td>
                                    <td className="px-4 py-4"><TypeBadge type={n.type} /></td>
                                    <td className="hidden px-4 py-4 text-gray-500 whitespace-nowrap">{n.time}</td>
                                    <td className="px-4 py-4">
                                        {!n.read ? (
                                            <button onClick={() => handleMarkAsRead(n.id)}
                                                className="text-admin-primary-500 hover:text-admin-primary-600 font-medium hover:underline transition-colors whitespace-nowrap">
                                                Đánh dấu đã đọc
                                            </button>
                                        ) : (
                                            <span className="text-gray-400 text-xs">Đã đọc</span>
                                        )}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="6" className="py-16 text-center text-gray-400">
                                        <FaBell className="mx-auto text-4xl mb-3 text-admin-primary-200 opacity-60" />
                                        <p className="text-base font-medium text-gray-500">Không có thông báo nào</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                        <span className="text-xs text-gray-500">
                            Hiển thị {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length} kết quả
                        </span>
                        <div className="flex items-center gap-1">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                                <FaChevronLeft size={11} />
                            </button>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                                <button key={n} onClick={() => setPage(n)}
                                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border transition-colors ${n === page ? 'bg-admin-primary-500 text-white border-admin-primary-500 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                        }`}>
                                    {n}
                                </button>
                            ))}
                            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                                <FaChevronRight size={11} />
                            </button>
                        </div>
                    </div>
                )}

                {/* Footer hint */}
                <p className="mt-5 text-center text-xs text-gray-400">
                    Cập nhật tự động mỗi 15 giây • Hiển thị thông báo trong 24 giờ gần nhất
                </p>
            </div>
        </div>
    );
};

export default NotificationPage;
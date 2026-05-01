import React, { useState } from 'react';
import { FaBell, FaFilter, FaChevronLeft, FaChevronRight, FaBoxOpen, FaTruck, FaCheckCircle } from 'react-icons/fa';

const initNotifications = [
    { id: '1', title: 'Đơn mới #CF-1030', content: 'Có đơn giao mới gần bạn (2.3km) – 185,000₫', type: 'new_order', time: 'vừa xong', read: false },
    { id: '2', title: 'Giao thành công #CF-1023', content: 'Bạn đã giao thành công đơn #CF-1023', type: 'completed', time: '5 phút', read: false },
    { id: '3', title: 'Đơn ưu tiên #CF-1028', content: 'Đơn cần giao gấp trong 15 phút tới', type: 'urgent', time: '8 phút', read: false },
    { id: '4', title: 'Thưởng hoàn thành', content: 'Bạn nhận được thưởng 50,000₫ vì giao đủ 10 đơn', type: 'reward', time: '12 phút', read: true },
    { id: '5', title: 'Đơn mới #CF-1025', content: 'Đơn giao đến Bình Thạnh (4.1km) – 240,000₫', type: 'new_order', time: '15 phút', read: true },
    { id: '6', title: 'Cập nhật hệ thống', content: 'Ứng dụng đã được cập nhật lên phiên bản mới.', type: 'system', time: '1 giờ', read: true },
];

const PAGE_SIZE = 5;

const typeBadge = (type) => {
    switch (type) {
        case 'new_order': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200"><FaBoxOpen /> Đơn mới</span>;
        case 'urgent': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">🔥 Khẩn cấp</span>;
        case 'completed': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200"><FaCheckCircle /> Hoàn thành</span>;
        case 'reward': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">🎁 Thưởng</span>;
        default: return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">Hệ thống</span>;
    }
};

// ─── Notification Page ────────────────────────────────────────────────────────
const NotificationPage = () => {
    const [notifications, setNotifications] = useState(initNotifications);
    const [filterType, setFilterType] = useState('all');
    const [filterRead, setFilterRead] = useState('all');
    const [page, setPage] = useState(1);

    const unreadCount = notifications.filter(n => !n.read).length;

    const filtered = notifications.filter(n => {
        const typeOk = filterType === 'all' || n.type === filterType;
        const readOk = filterRead === 'all' || (filterRead === 'unread' && !n.read);
        return typeOk && readOk;
    });
    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const markRead = id => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })));

    const pillBase = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors cursor-pointer';
    const pillActive = 'border-admin-primary-300 bg-admin-primary-50 text-admin-primary-700';
    const pillOff = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* Main card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                            <FaBell className="text-admin-primary-500" /> Thông báo
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {notifications.length} thông báo •{' '}
                            <span className="text-admin-primary-600 font-medium">{unreadCount} chưa đọc</span>
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <button onClick={markAllRead}
                            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-admin-primary-500 hover:bg-admin-primary-600 transition-colors shadow-sm active:scale-95">
                            Đánh dấu tất cả đã đọc
                        </button>
                    )}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mb-5">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                        <FaFilter className="text-gray-400" /> Lọc:
                    </span>
                    {[{ val: 'all', label: 'Tất cả' }, { val: 'new_order', label: 'Đơn mới' }, { val: 'urgent', label: 'Khẩn cấp' }, { val: 'completed', label: 'Hoàn thành' }]
                        .map(opt => (
                            <button key={opt.val} onClick={() => { setFilterType(opt.val); setPage(1); }}
                                className={`${pillBase} ${filterType === opt.val ? pillActive : pillOff}`}>{opt.label}</button>
                        ))}
                    <div className="h-4 w-px bg-gray-200 mx-1" />
                    <button onClick={() => { setFilterRead(p => p === 'unread' ? 'all' : 'unread'); setPage(1); }}
                        className={`${pillBase} ${filterRead === 'unread' ? pillActive : pillOff}`}>
                        Chưa đọc {unreadCount > 0 && `(${unreadCount})`}
                    </button>
                    <span className="ml-auto text-xs text-gray-500">
                        Hiển thị <strong className="text-gray-800">{filtered.length}</strong> thông báo
                    </span>
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <th className="px-4 py-3 w-8"></th>
                                <th className="px-4 py-3">Tiêu đề</th>
                                <th className="px-4 py-3">Nội dung</th>
                                <th className="px-4 py-3">Loại</th>
                                <th className="hidden px-4 py-3">Thời gian</th>
                                <th className="px-4 py-3">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {visible.length > 0 ? visible.map(n => (
                                <tr key={n.id} className={`transition-colors ${!n.read ? 'bg-admin-primary-50/30 hover:bg-admin-primary-50/50' : 'hover:bg-gray-50/60'}`}>
                                    <td className="px-4 py-3.5">
                                        {!n.read
                                            ? <span className="w-2.5 h-2.5 rounded-full bg-admin-primary-500 block mx-auto" />
                                            : <span className="w-2.5 h-2.5 rounded-full bg-gray-200 block mx-auto" />}
                                    </td>
                                    <td className="px-4 py-3.5 font-semibold text-gray-800">{n.title}</td>
                                    <td className="px-4 py-3.5 text-gray-500 max-w-xs">{n.content}</td>
                                    <td className="px-4 py-3.5">{typeBadge(n.type)}</td>
                                    <td className="hidden px-4 py-3.5 text-gray-400 text-xs whitespace-nowrap">{n.time}</td>
                                    <td className="px-4 py-3.5">
                                        {!n.read
                                            ? <button onClick={() => markRead(n.id)}
                                                className="text-admin-primary-500 hover:text-admin-primary-600 font-medium text-sm hover:underline transition-colors">
                                                Đánh dấu đọc
                                            </button>
                                            : <span className="text-gray-400 text-xs">Đã đọc</span>}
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

export default NotificationPage;

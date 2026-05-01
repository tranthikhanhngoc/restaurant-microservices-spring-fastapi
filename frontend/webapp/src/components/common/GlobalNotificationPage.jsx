import React, { useState } from 'react';
import { 
    Bell, 
    BellOff, 
    Calendar, 
    CheckCheck, 
    Clock, 
    Filter, 
    Search, 
    Utensils, 
    X,
    ChevronRight,
    Loader2,
    Trash2
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { useNotifications } from '../../hooks/useNotifications';
import { useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { notificationNavigator } from '../../utils/notificationNavigator';

const GlobalNotificationPage = () => {
    const { user, isLoaded, isSignedIn } = useUser();
    const navigate = useNavigate();
    const { 
        notifications, 
        unreadCount, 
        handleMarkAsRead, 
        handleMarkAllAsRead 
    } = useNotifications(user, isSignedIn);

    const [filter, setFilter] = useState('all'); // all, unread, read
    const [searchTerm, setSearchTerm] = useState('');

    const filteredNotifications = notifications
        .filter(notif => {
            const matchesFilter = 
                filter === 'all' ? true :
                filter === 'unread' ? notif.status === 'UNREAD' :
                notif.status === 'READ';
                
            const matchesSearch = 
                notif.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                notif.message.toLowerCase().includes(searchTerm.toLowerCase());
                
            return matchesFilter && matchesSearch;
        })
        .filter((notif, index, arr) => 
            notif?.id && arr.findIndex(n => n?.id === notif.id) === index
        );

    const getIcon = (type) => {
        switch (type) {
            case 'RESERVATION_CREATED': return <Calendar className="text-blue-500" size={20} />;
            case 'RESERVATION_CANCELLED': return <X className="text-red-500" size={20} />;
            case 'ORDER_CREATED': return <Utensils className="text-green-500" size={20} />;
            default: return <Bell className="text-admin-primary-500" size={20} />;
        }
    };

    if (!isLoaded) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <Loader2 className="w-10 h-10 text-admin-primary-500 animate-spin mb-4" />
                <p className="text-gray-500 font-medium">Đang tải thông báo...</p>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
                        <div className="p-2 bg-admin-primary-100 rounded-xl">
                            <Bell className="w-6 h-6 text-admin-primary-600" />
                        </div>
                        TRUNG TÂM THÔNG BÁO
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Quản lý tất cả cập nhật và thông báo hệ thống dành cho bạn.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {unreadCount > 0 && (
                        <button 
                            onClick={handleMarkAllAsRead}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50 hover:border-admin-primary-300 transition-all shadow-sm"
                        >
                            <CheckCheck size={18} className="text-admin-primary-500" />
                            Đánh dấu đọc tất cả
                        </button>
                    )}
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
                <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
                    {[
                        { id: 'all', label: 'Tất cả', count: notifications.length },
                        { id: 'unread', label: 'Chưa đọc', count: unreadCount },
                        { id: 'read', label: 'Đã đọc', count: notifications.length - unreadCount }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setFilter(tab.id)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all flex-1 md:flex-none ${
                                filter === tab.id 
                                ? 'bg-white text-admin-primary-600 shadow-sm' 
                                : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            {tab.label}
                            {tab.count > 0 && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                    filter === tab.id ? 'bg-admin-primary-100' : 'bg-gray-200'
                                }`}>
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input 
                        type="text"
                        placeholder="Tìm kiếm theo tiêu đề hoặc nội dung..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200/40"
                    />
                </div>
            </div>

            {/* Notifications List */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden min-h-[400px]">
                {filteredNotifications.length > 0 ? (
                    <div className="divide-y divide-gray-50">
                        {filteredNotifications.map((notif) => (
                            <div 
                                key={notif.id}
                                onClick={() => {
                                    if (notif.status === 'UNREAD') handleMarkAsRead(notif.id);
                                    notificationNavigator(notif, navigate);
                                }}
                                className={`p-5 flex gap-4 transition-all cursor-pointer group relative ${
                                    notif.status === 'UNREAD' 
                                    ? 'bg-admin-primary-50/30 hover:bg-admin-primary-50' 
                                    : 'hover:bg-gray-50'
                                }`}
                            >
                                {/* Unread Status Indicator */}
                                {notif.status === 'UNREAD' && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-12 bg-admin-primary-500 rounded-r-full" />
                                )}

                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                                    notif.status === 'UNREAD' ? 'bg-white' : 'bg-gray-100'
                                }`}>
                                    {getIcon(notif.type)}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className={`text-base font-black tracking-tight ${
                                            notif.status === 'UNREAD' ? 'text-admin-primary-900' : 'text-gray-700'
                                        }`}>
                                            {notif.title}
                                        </h3>
                                        <div className="flex items-center gap-2 text-gray-400">
                                            <span className="hidden text-[11px] font-medium flex items-center gap-1.5 bg-gray-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                                                <Clock size={12} />
                                                {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true, locale: vi })}
                                            </span>
                                        </div>
                                    </div>
                                    <p className={`text-sm leading-relaxed mb-3 ${
                                        notif.status === 'UNREAD' ? 'text-gray-700 font-medium' : 'text-gray-500'
                                    }`}>
                                        {notif.message}
                                    </p>
                                    
                                    <div className="flex items-center gap-4">
                                        <button className="text-xs font-bold text-admin-primary-600 flex items-center gap-1 py-1 px-3 bg-admin-primary-100/50 rounded-lg hover:bg-admin-primary-100 transition-colors">
                                            Xem chi tiết <ChevronRight size={14} />
                                        </button>
                                        
                                        {notif.status === 'UNREAD' && (
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleMarkAsRead(notif.id);
                                                }}
                                                className="text-[10px] font-black text-gray-400 hover:text-emerald-600 transition-colors uppercase tracking-widest"
                                            >
                                                Đánh dấu đã đọc
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="py-24 flex flex-col items-center justify-center text-center opacity-40">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                            <BellOff size={40} className="text-gray-400" />
                        </div>
                        <p className="text-xl font-black text-gray-900 uppercase">Không tìm thấy thông báo</p>
                        <p className="text-sm mt-2 max-w-xs mx-auto">
                            {searchTerm 
                                ? `Không có thông báo nào khớp với từ khóa "${searchTerm}"` 
                                : "Danh sách này hiện đang trống. Mọi thông báo quan trọng sẽ hiển thị ở đây."}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GlobalNotificationPage;

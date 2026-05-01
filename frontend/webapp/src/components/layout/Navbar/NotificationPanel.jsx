import React from 'react';
import { motion } from 'framer-motion';
import { 
    Bell, 
    CheckCheck, 
    Info, 
    AlertCircle, 
    Calendar,
    Utensils,
    X,
    Clock,
    User
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { vi } from 'date-fns/locale';

const NotificationPanel = ({ notifications, unreadCount, isDark, onClose, onMarkAsRead, onMarkAllAsRead, onNavigate }) => {
    const uniqueNotifications = (Array.isArray(notifications) ? notifications : []).filter((notif, index, arr) =>
        notif?.id && arr.findIndex(n => n?.id === notif.id) === index
    );
    
    const getIcon = (type) => {
        switch (type) {
            case 'RESERVATION_CREATED': return <Calendar className="text-blue-500" size={16} />;
            case 'RESERVATION_CANCELLED': return <X className="text-red-500" size={16} />;
            case 'ORDER_CREATED': return <Utensils className="text-green-500" size={16} />;
            default: return <Info className="text-teal-500" size={16} />;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className={`absolute right-0 top-full mt-2 w-96 rounded-2xl shadow-2xl border z-[60] origin-top-right overflow-hidden flex flex-col ${
                isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100'
            }`}
        >
            {/* Header */}
            <div className={`flex justify-between items-center px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="flex items-center gap-2">
                    <h3 className={`text-[11px] uppercase font-black tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Thông báo
                    </h3>
                    {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-red-500 text-white text-[10px] font-black rounded-full">
                            {unreadCount} MỚI
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={onMarkAllAsRead}
                        className={`text-[10px] font-bold flex items-center gap-1 transition-colors ${
                            isDark ? 'text-gray-500 hover:text-teal-400' : 'text-gray-400 hover:text-teal-600'
                        }`}
                        title="Đánh dấu tất cả là đã đọc"
                    >
                        <CheckCheck size={12} /> Đọc tất cả
                    </button>
                    <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors">
                        <X size={14} />
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
                {uniqueNotifications.length > 0 ? (
                    <div className="flex flex-col gap-px bg-gray-200 dark:bg-gray-800">
                        {uniqueNotifications.map((notif) => (
                            <motion.div
                                key={notif.id}
                                onClick={() => {
                                    if (notif.status === 'UNREAD') onMarkAsRead(notif.id);
                                    if (typeof onNavigate === 'function') onNavigate(notif);
                                }}
                                className={`px-4 py-4 flex gap-4 transition-all cursor-pointer relative group ${
                                    notif.status === 'UNREAD' 
                                        ? (isDark ? 'bg-gray-800/80 hover:bg-gray-800' : 'bg-red-50/50 hover:bg-red-50') 
                                        : (isDark ? 'bg-gray-900 hover:bg-gray-800' : 'bg-white hover:bg-gray-50')
                                }`}
                            >
                                {/* Unread Dot */}
                                {notif.status === 'UNREAD' && (
                                    <div className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-8 bg-red-500 rounded-full" />
                                )}

                                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                    isDark ? 'bg-gray-700' : 'bg-gray-100'
                                }`}>
                                    {getIcon(notif.type)}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start mb-0.5">
                                        <p className={`text-sm font-bold truncate pr-2 ${
                                            isDark ? 'text-gray-100' : 'text-gray-800'
                                        }`}>
                                            {notif.title}
                                        </p>
                                        <span className={`hidden text-[10px] whitespace-nowrap opacity-60 flex items-center gap-1 ${
                                            isDark ? 'text-gray-400' : 'text-gray-500'
                                        }`}>
                                            <Clock size={10} />
                                            {(() => {
                                                try {
                                                    let dateStr = notif.createdAt;
                                                    if (!dateStr) return '';
                                                    // Add Z for UTC if missing to prevent timezone offset bugs
                                                    if (!dateStr.endsWith('Z') && !dateStr.includes('+')) {
                                                        dateStr += 'Z';
                                                    }
                                                    const dateObj = new Date(dateStr);
                                                    return formatDistanceToNow(dateObj, { locale: vi, addSuffix: true });
                                                } catch (e) {
                                                    return 'Không rõ';
                                                }
                                            })()}
                                        </span>
                                    </div>
                                    <p className={`text-xs leading-relaxed line-clamp-2 ${
                                        isDark ? 'text-gray-400' : 'text-gray-500'
                                    }`}>
                                        {notif.message}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <div className="py-12 px-6 flex flex-col items-center justify-center text-center opacity-40">
                        <div className="w-16 h-16 bg-gray-200 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                            <Bell size={24} />
                        </div>
                        <p className="text-sm font-medium">Bạn chưa có thông báo nào.</p>
                        <p className="text-xs">Mọi cập nhật sẽ được hiển thị tại đây.</p>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className={`p-2 border-t ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
                <button 
                    className="w-full py-2 rounded-lg text-xs font-bold text-teal-500 hover:bg-teal-500/10 transition-all uppercase tracking-widest"
                >
                    Xem tất cả thông báo
                </button>
            </div>
        </motion.div>
    );
};

export default NotificationPanel;

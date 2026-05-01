import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, LogOut, User, ChevronDown } from 'lucide-react';
import { RiRestaurantLine } from 'react-icons/ri';
import { useNavigate } from 'react-router-dom';
import { useUser, useClerk } from '@clerk/clerk-react';
import { notificationNavigator } from '../../../../utils/notificationNavigator';
import NotificationPanel from '../../../common/NotificationPanel';
import { useNotifications } from '../../../../hooks/useNotifications';

const WaiterTopBar = ({ onAttendance }) => {
    const { user, isLoaded, isSignedIn } = useUser();
    const { signOut } = useClerk();

    const { 
        notifications, 
        unreadCount, 
        notificationOpen, 
        setNotificationOpen, 
        handleMarkAsRead, 
        handleMarkAllAsRead 
    } = useNotifications(user, isSignedIn);

    const navigate = useNavigate();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const dropdownRef = useRef(null);

    const handleNotificationClick = (notif) => {
        notificationNavigator(notif, navigate);
        setNotificationOpen(false);
    };

    useEffect(() => {
        const handle = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handle);
        return () => document.removeEventListener('mousedown', handle);
    }, []);

    const displayName = isLoaded && user ? user.fullName : 'Đang tải...';
    const displayRole = user?.publicMetadata?.role || 'Phục vụ viên';
    const displayAvatar = user?.imageUrl || 'https://placehold.co/150';

    return (
        <header className="h-auto min-h-[56px] bg-white/95 backdrop-blur-sm border-b border-gray-100 flex items-center justify-between px-3 sm:px-6 sticky top-0 z-20 py-2 gap-2 flex-wrap">
            {/* Mobile: Brand logo | Desktop: Search bar */}
            <div className="flex items-center gap-3 flex-1">
                {/* Mobile logo — hidden on desktop */}
                <div className="flex items-center gap-2.5 md:hidden">
                    <div className="w-8 h-8 bg-gradient-to-br from-admin-primary-500 to-admin-primary-600 rounded-xl flex items-center justify-center shadow-md">
                        <Search className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <p className="text-sm font-extrabold text-gray-900 leading-tight tracking-tight">Waiter Pro</p>
                        <p className="text-[10px] text-admin-primary-500 font-semibold leading-none">PHỤC VỤ VIÊN</p>
                    </div>
                </div>

                {/* Desktop search */}
                <div className="relative flex-1 max-w-md hidden md:block">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Tìm bàn, đơn hàng..."
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200/40"
                    />
                </div>
            </div>


            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 flex-wrap">
                {/* Shift badge */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-admin-primary-50 border border-admin-primary-100">
                    <span className="w-2.5 h-2.5 rounded-full bg-admin-primary-400 animate-pulse" />
                    <span className="text-sm font-medium text-admin-primary-600">Ca sáng (08:00 – 16:00)</span>
                </div>

                <div className="flex items-center gap-3 sm:gap-4">
                    <div className="relative">
                        <button 
                            onClick={() => { 
                                if (notificationOpen) {
                                    navigate('/waiter/notifications');
                                    setNotificationOpen(false);
                                } else {
                                    setNotificationOpen(true); 
                                    setIsProfileOpen(false); 
                                }
                            }}
                            className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
                                notificationOpen ? 'bg-admin-primary-100 text-admin-primary-600' : 'bg-gray-100 hover:bg-gray-200'
                            }`}
                            title={notificationOpen ? "Xem tất cả thông báo" : "Thông báo"}
                        >
                            <Bell className={`w-5 h-5 ${notificationOpen ? 'text-admin-primary-600' : 'text-gray-600'}`} />
                            {unreadCount > 0 && (
                                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
                            )}
                        </button>

                        {notificationOpen && (
                            <NotificationPanel 
                                notifications={notifications}
                                unreadCount={unreadCount}
                                isDark={false}
                                onClose={() => setNotificationOpen(false)}
                                onMarkAsRead={handleMarkAsRead}
                                onMarkAllAsRead={handleMarkAllAsRead}
                                onNavigate={handleNotificationClick}
                                onViewAll={() => {
                                    navigate('/waiter/notifications');
                                    setNotificationOpen(false);
                                }}
                            />
                        )}
                    </div>


                </div>

                {/* Profile Dropdown */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-3 pl-3 sm:pl-4 border-l border-gray-200 hover:bg-gray-50 rounded-r-xl transition-all p-1"
                    >
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-semibold text-gray-800 leading-tight">{displayName}</p>
                            <p className="text-xs text-gray-500 font-medium">{displayRole}</p>
                        </div>
                        <img
                            src={displayAvatar}
                            alt="Avatar"
                            onError={(e) => (e.target.src = 'https://placehold.co/150')}
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-admin-primary-200/50 shadow-sm"
                        />
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''} hidden sm:block`} />
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
                            <div className="px-2 space-y-1">
                                <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:bg-admin-primary-50 hover:text-admin-primary-700 rounded-lg transition-colors font-medium">
                                    <User className="w-4 h-4" /> Hồ sơ cá nhân
                                </button>
                            </div>
                            <div className="h-px bg-gray-50 my-2 mx-2" />
                            <div className="px-2">
                                <button
                                    onClick={() => signOut()}
                                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                >
                                    <LogOut className="w-4 h-4" /> Đăng xuất
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default WaiterTopBar;

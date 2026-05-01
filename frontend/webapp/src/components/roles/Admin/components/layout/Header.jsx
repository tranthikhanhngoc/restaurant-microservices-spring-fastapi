import { Search, Bell, LogOut, User, ChevronDown, ShieldCheck } from 'lucide-react';
import { RiRestaurantLine } from 'react-icons/ri';
import { useNavigate } from 'react-router-dom';
import { useUser, useClerk, useAuth } from '@clerk/clerk-react';
import { useState, useRef, useEffect } from 'react';
import NotificationPanel from '../../../../common/NotificationPanel';
import { useNotifications } from '../../../../../hooks/useNotifications';
import { notificationNavigator } from '../../../../../utils/notificationNavigator';

const Header = () => {
    // 1. Lấy thông tin User và hàm SignOut từ Clerk
    const { user, isLoaded, isSignedIn } = useUser();
    const { signOut } = useClerk();
    const navigate = useNavigate();

    const { 
        notifications, 
        unreadCount, 
        notificationOpen, 
        setNotificationOpen, 
        handleMarkAsRead, 
        handleMarkAllAsRead 
    } = useNotifications(user, isSignedIn);

    const handleNotificationClick = (notif) => {
        notificationNavigator(notif, navigate);
        setNotificationOpen(false);
    };

    // 2. State quản lý hiển thị menu popup
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);

    // Xử lý click ra ngoài để đóng menu (Click Outside)
    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [menuRef]);

    // 3. Xử lý dữ liệu hiển thị (Fallback an toàn)
    if (!isLoaded) return <div className="h-16 bg-white border-b sticky top-0 z-20" />;

    const fullName = user?.fullName || "Admin User";
    const avatarUrl = user?.imageUrl || "https://via.placeholder.com/40";
    const email = user?.primaryEmailAddress?.emailAddress || "admin@system.com";
    
    // Lấy Role từ metadata, nếu không có thì mặc định là Administrator
    const role = user?.publicMetadata?.role || "Administrator";

    return (
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
            
            {/* --- SEARCH BAR --- */}
            <div className="relative flex-1 max-w-md hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="Tìm kiếm hệ thống..."
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200/40 transition-all"
                />
            </div>

            {/* --- RIGHT SECTION --- */}
            <div className="flex items-center gap-4">
                
                {/* Nút Thông báo (Cyan Style) */}
                <div className="relative">
                    <button 
                        onClick={() => { 
                            if (notificationOpen) {
                                navigate('/admin/notifications');
                                setNotificationOpen(false);
                            } else {
                                setNotificationOpen(true); 
                                setIsMenuOpen(false); 
                            }
                        }}
                        className={`relative p-2 rounded-xl transition-all group ${
                            notificationOpen ? 'bg-admin-primary-100 text-admin-primary-600' : 'hover:bg-admin-primary-50'
                        }`}
                        title={notificationOpen ? "Xem tất cả thông báo" : "Thông báo"}
                    >
                        <Bell className={`w-5 h-5 ${notificationOpen ? 'text-admin-primary-600' : 'text-gray-500 group-hover:text-admin-primary-600'}`} />
                        {unreadCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-admin-primary-500 rounded-full ring-2 ring-white"></span>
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
                                navigate('/admin/notifications');
                                setNotificationOpen(false);
                            }}
                        />
                    )}
                </div>

                {/* --- AVATAR & POPUP MENU --- */}
                <div className="relative" ref={menuRef}>
                    <button 
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="flex items-center gap-3 pl-4 border-l border-gray-200 hover:bg-gray-50 p-1 pr-2 rounded-r-xl transition-all"
                    >
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-bold text-gray-800 leading-tight">{fullName}</p>
                            <p className="text-[11px] font-bold text-admin-primary-600 uppercase tracking-wide">{role}</p>
                        </div>
                        
                        <img
                            src={avatarUrl}
                            alt={fullName}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-admin-primary-100 hover:ring-admin-primary-300 transition-all"
                        />
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {/* --- DROPDOWN POPUP --- */}
                    {isMenuOpen && (
                        <div className="absolute right-0 mt-3 w-72 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden transform origin-top-right animate-in fade-in zoom-in-95 duration-200 z-50">
                            
                            {/* Header Popup (Gradient Blue/Cyan) */}
                            <div className="bg-gradient-to-r from-admin-primary-500 to-admin-secondary-600 p-4 text-white">
                                <div className="flex items-center gap-3">
                                    <div className="relative">
                                        <img src={avatarUrl} alt="" className="w-12 h-12 rounded-full border-2 border-white/40" />
                                        <div className="absolute -bottom-1 -right-1 bg-white text-admin-primary-600 rounded-full p-0.5">
                                            <ShieldCheck className="w-3 h-3" />
                                        </div>
                                    </div>
                                    <div className="overflow-hidden">
                                        <p className="font-bold text-base truncate">{fullName}</p>
                                        <p className="text-xs text-white/90 truncate">{email}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Body Popup */}
                            <div className="p-2 space-y-1">
                                <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:bg-admin-primary-50 hover:text-admin-primary-700 rounded-lg transition-colors font-medium">
                                    <User className="w-4 h-4" />
                                    Tài khoản Admin
                                </button>
                                
                                <div className="h-px bg-gray-100 my-1 mx-2"></div>

                                <button 
                                    onClick={() => signOut({ redirectUrl: '/login' })}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors font-bold"
                                >
                                    <LogOut className="w-4 h-4" />
                                    Đăng xuất
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;

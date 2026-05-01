import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, LogOut, User, ChevronDown } from 'lucide-react';
import { RiRestaurantLine } from 'react-icons/ri';
import { useUser, useClerk, useAuth } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import NotificationPanel from '../../../../common/NotificationPanel';
import { useNotifications } from '../../../../../hooks/useNotifications';
import { notificationNavigator } from '../../../../../utils/notificationNavigator';
import { currentArea } from '../../data/mockData';
import ReceptionistProfile from '../../pages/ReceptionistProfile';
import { employeesAPI } from '../../../../../services/hrAPI';

const Header = () => {
    const { user, isLoaded, isSignedIn } = useUser();
    const { getToken } = useAuth();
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

    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);

    const handleNotificationClick = (notif) => {
        notificationNavigator(notif, navigate);
        setNotificationOpen(false);
    };

    // State này chỉ chứa link ảnh từ MongoDB (mặc định null)
    const [mongoAvatar, setMongoAvatar] = useState(null);
    // Version dùng để ép thẻ img render lại
    const [avatarVersion, setAvatarVersion] = useState(Date.now());

    const dropdownRef = useRef(null);

    // --- HÀM GỌI API LẤY DỮ LIỆU TƯƠI TỪ ATLAS ---
    const fetchFromAtlas = async () => {
        if (!isLoaded || !user) return;

        try {
            const token = await getToken();

            // Gọi endpoint lấy profile theo authUserId (nhiều trường hợp trước đây không có record trong list)
            const result = await employeesAPI.getProfileByAuthId(user.id, token);

            if (result && result.avatarUrl) {
                // Thêm timestamp để trình duyệt biết đây là ảnh mới nhất
                const freshUrl = `${result.avatarUrl}?t=${new Date().getTime()}`;
                setMongoAvatar(freshUrl);
                setAvatarVersion(Date.now()); // Ép giao diện vẽ lại ảnh
            }
        } catch (error) {
            console.error("Lỗi kết nối MongoDB Atlas:", error);
        }
    };

    // Gọi API mỗi khi reload trang hoặc user đăng nhập xong
    useEffect(() => {
        if (isLoaded && user) {
            fetchFromAtlas();
        }
    }, [isLoaded, user]);

    // Click outside để đóng menu
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [dropdownRef]);

    const displayName = user ? user.fullName : "Đang tải...";
    const displayRole = user?.publicMetadata?.role || "Nhân viên";

    // Ưu tiên hiển thị: Ảnh MongoDB -> Ảnh Clerk -> Ảnh Placeholder
    const displayAvatar = mongoAvatar || user?.imageUrl || "https://placehold.co/150";

    return (
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-gray-100 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20 font-sans">
            {/* Mobile: Brand | Desktop: Search */}
            <div className="flex items-center gap-3 flex-1">
                {/* Mobile brand */}
                <div className="flex items-center gap-2.5 md:hidden">
                    <div className="w-8 h-8 bg-gradient-to-br from-admin-primary-400 to-admin-primary-600 rounded-xl flex items-center justify-center shadow-md">
                        <Search className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <p className="text-sm font-extrabold text-gray-900 leading-tight tracking-tight">Lễ tân</p>
                        <p className="text-[10px] text-admin-primary-500 font-semibold leading-none">CERTIFIED FLAVOR</p>
                    </div>
                </div>

                {/* Desktop search */}
                <div className="relative flex-1 max-w-md hidden md:block">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input type="text" placeholder="Tìm kiếm..." className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200/40" />
                </div>
            </div>


            <div className="flex items-center gap-3 sm:gap-5">
                {/* ... Phần Area ... */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-admin-primary-50 border border-admin-primary-100">
                    <span className="w-2.5 h-2.5 rounded-full bg-admin-primary-400 animate-pulse"></span>
                    <span className="text-sm font-medium text-admin-primary-600">Khu vực: {currentArea.name}</span>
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

                        {/* QUAN TRỌNG: Key thay đổi giúp ảnh không bị cache cũ */}
                        <img
                            key={avatarVersion}
                            src={displayAvatar}
                            alt="Avatar"
                            onError={(e) => e.target.src = "https://placehold.co/150"}
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-admin-primary-200/50 shadow-sm"
                        />
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''} hidden sm:block`} />
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                            <div className="px-2 space-y-1">
                                <button
                                    onClick={() => { setIsProfileOpen(false); setShowProfileModal(true); }}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:bg-admin-primary-50 rounded-lg transition-colors font-medium"
                                >
                                    <User className="w-4 h-4" /> Hồ sơ cá nhân
                                </button>
                            </div>
                            <div className="h-px bg-gray-50 my-2 mx-2"></div>
                            <div className="px-2">
                                <button onClick={() => signOut()} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors">
                                    <LogOut className="w-4 h-4" /> Đăng xuất
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Truyền hàm fetchFromAtlas xuống để Modal gọi khi update xong */}
            <ReceptionistProfile
                isOpen={showProfileModal}
                onClose={() => setShowProfileModal(false)}
                onUpdateSuccess={fetchFromAtlas}
            />
            <div className="flex items-center gap-3 sm:gap-4">
                <div className="relative">
                    <button 
                        onClick={() => { 
                            if (notificationOpen) {
                                navigate('/receptionist/notifications');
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
                                navigate('/receptionist/notifications');
                                setNotificationOpen(false);
                            }}
                        />
                    )}
                </div>


            </div>
        </header>
    );
};

export default Header;

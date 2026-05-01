import React from 'react';
import { NavLink } from 'react-router-dom';
import logoImg from '../../../../assets/Beige & Brown Illustration Restaurant Logo.png';
import {
    LayoutDashboard,
    ClipboardList,
    History,
    ChefHat,
    Bell,
    Clock,
    BarChart3
} from 'lucide-react';

const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, path: '/chef' },
    { id: 'schedule', label: 'Ca làm', icon: Clock, path: '/chef/schedule' },
    { id: 'orders', label: 'Đơn đang chờ', icon: ClipboardList, path: '/chef/pending-orders', badge: null },
    { id: 'cooking', label: 'Đang chế biến', icon: ChefHat, path: '/chef/processing' },
    { id: 'history', label: 'Lịch sử món nấu', icon: History, path: '/chef/history' },
    { id: 'notify', label: 'Thông báo', icon: Bell, path: '/chef/notifications' },
    { id: 'reports', label: 'Báo cáo', icon: BarChart3, path: '/chef/reports' },
];

const ChefSidebar = () => {
    return (
        <aside className="w-64 bg-white h-screen fixed left-0 top-0 border-r border-gray-100 flex flex-col shadow-sm z-50 font-['Inter']">
            {/* Logo + tên thương hiệu */}
            <div className="px-5 py-5 flex items-center gap-3">
                <img
                    src={logoImg}
                    alt="Restaurant Logo"
                    className="w-12 h-12 rounded-xl object-cover shadow-md flex-shrink-0"
                />
                <div className="flex flex-col items-start">
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold font-serif leading-none tracking-tighter text-red-600">
                            CERTIFIED
                        </span>
                        <span className="text-sm font-light font-serif italic text-teal-500 tracking-wide">
                            flavor
                        </span>
                    </div>
                    <div className="w-full h-px bg-gradient-to-r from-red-400/60 via-teal-400/40 to-transparent mt-0.5" />
                </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 px-3 py-4 overflow-y-auto custom-scrollbar">
                <ul className="space-y-1">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isJumpLink = item.path.includes('#');

                        return (
                            <li key={item.id}>
                                <NavLink
                                    to={item.path}
                                    end={item.path === '/chef'}
                                    className={({ isActive }) => {
                                        const showActive = isActive && !isJumpLink;
                                        return `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden ${showActive
                                            ? 'bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 text-white shadow-md'
                                            : 'text-gray-600 hover:bg-admin-primary-100 hover:text-admin-primary-600'
                                            }`;
                                    }}
                                >
                                    {({ isActive }) => {
                                        const showActive = isActive && !isJumpLink;
                                        return (
                                            <>
                                                <Icon
                                                    className={`w-5 h-5 transition-colors ${showActive
                                                        ? 'text-white'
                                                        : 'text-gray-400 group-hover:text-admin-primary-400'
                                                        }`}
                                                />
                                                <span className="font-medium text-sm flex-1">
                                                    {item.label}
                                                </span>
                                                {item.badge && (
                                                    <span
                                                        className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${showActive
                                                            ? 'bg-white/20 text-white'
                                                            : 'bg-admin-primary-100 text-admin-primary-700'
                                                            }`}
                                                    >
                                                        {item.badge}
                                                    </span>
                                                )}
                                                {showActive && (
                                                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/30" />
                                                )}
                                            </>
                                        );
                                    }}
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* Phần hỗ trợ kỹ thuật */}
            <div className="p-4 border-t border-gray-100 bg-white mt-auto">
                <div className="text-xs text-gray-400 mb-1 font-semibold uppercase tracking-widest">HỖ TRỢ KỸ THUẬT</div>
                <div className="bg-gray-900 text-white px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-between shadow-lg">
                    <span>Hotline:</span>
                    <span className="text-admin-primary-400 font-bold">0949384829</span>
                </div>
            </div>
        </aside>
    );
};

export default ChefSidebar;

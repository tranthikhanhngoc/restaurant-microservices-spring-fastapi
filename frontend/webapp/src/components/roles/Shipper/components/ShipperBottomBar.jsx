import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, PackageCheck, Truck, History, Bell, FileText } from 'lucide-react';

const TABS = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, path: '/shipper', end: true },
    { id: 'orders', label: 'Cần giao', icon: PackageCheck, path: '/shipper/orders', end: false },
    { id: 'fab', label: null, icon: null, path: null, end: false },
    { id: 'history', label: 'Lịch sử', icon: History, path: '/shipper/history', end: false },
    { id: 'reports', label: 'Báo cáo', icon: FileText, path: '/shipper/reports', end: false },
];

const ShipperBottomBar = () => {
    const navigate = useNavigate();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-sm
                        border-t border-gray-100 shadow-[0_-2px_20px_rgba(109,40,217,0.08)]
                        flex items-center justify-around px-1 h-[62px]">
            {TABS.map((tab) => {
                /* ── FAB Centre Button ── */
                if (tab.id === 'fab') {
                    return (
                        <button
                            key="fab"
                            onClick={() => navigate('/shipper/delivery')}
                            aria-label="Đang giao"
                            className="relative -top-5 w-14 h-14 rounded-full flex items-center justify-center
                                       bg-gradient-to-br from-admin-primary-500 to-admin-primary-600 text-white
                                       shadow-xl shadow-admin-primary-400/40
                                       hover:opacity-95 active:scale-95 transition-all duration-150"
                        >
                            <Truck className="w-6 h-6" />
                        </button>
                    );
                }

                /* ── Regular Tab ── */
                const Icon = tab.icon;
                return (
                    <NavLink
                        key={tab.id}
                        to={tab.path}
                        end={tab.end}
                        className="flex-1 flex flex-col items-center justify-center py-1 gap-[3px] group"
                    >
                        {({ isActive }) => (
                            <>
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150
                                    ${isActive ? 'bg-admin-primary-100 scale-105' : 'group-hover:bg-admin-primary-50'}`}>
                                    <Icon className={`w-[21px] h-[21px] transition-colors
                                        ${isActive ? 'text-admin-primary-600' : 'text-gray-400 group-hover:text-admin-primary-400'}`} />
                                </div>
                                <span className={`text-[10px] font-semibold leading-none tracking-tight transition-colors
                                    ${isActive ? 'text-admin-primary-600' : 'text-gray-400'}`}>
                                    {tab.label}
                                </span>
                            </>
                        )}
                    </NavLink>
                );
            })}
        </nav>
    );
};

export default ShipperBottomBar;

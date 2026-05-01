import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, Grid3X3, MessageSquare, CreditCard } from 'lucide-react';

const TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/receptionist', end: true },
    { id: 'reservations', label: 'Đặt bàn', icon: CalendarDays, path: '/receptionist/reservations', end: false },
    { id: 'fab', label: null, icon: null, path: null, end: false },
    { id: 'tablemap', label: 'Sơ đồ', icon: Grid3X3, path: '/receptionist/tablemap', end: false },
    { id: 'messages', label: 'Chat', icon: MessageSquare, path: '/receptionist/messages', end: false },
];

const ReceptionistBottomBar = () => {
    const navigate = useNavigate();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-sm
                        border-t border-gray-100 shadow-[0_-2px_20px_rgba(192,38,211,0.08)]
                        flex items-center justify-around px-1 h-[62px]">
            {TABS.map((tab) => {
                if (tab.id === 'fab') {
                    return (
                        <button
                            key="fab"
                            onClick={() => navigate('/receptionist/serving/payment-history')}
                            aria-label="Thanh toán"
                            className="relative -top-5 w-14 h-14 rounded-full flex items-center justify-center
                                       bg-gradient-to-br from-admin-primary-400 to-admin-primary-600 text-white
                                       shadow-xl shadow-admin-primary-300/50
                                       hover:opacity-95 active:scale-95 transition-all duration-150"
                        >
                            <CreditCard className="w-6 h-6" />
                        </button>
                    );
                }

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

export default ReceptionistBottomBar;

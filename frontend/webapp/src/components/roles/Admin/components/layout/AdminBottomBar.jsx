import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, UtensilsCrossed, Users, BarChart3, Settings } from 'lucide-react';

const TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/admin', end: true },
    { id: 'tables', label: 'BÃ n Äƒn', icon: UtensilsCrossed, path: '/admin/tables', end: false },
    { id: 'fab', label: null, icon: null, path: null, end: false },
    { id: 'staff', label: 'NhÃ¢n sá»±', icon: Users, path: '/admin/staff', end: false },
    { id: 'reports', label: 'BÃ¡o cÃ¡o', icon: BarChart3, path: '/admin/reports', end: false },
];

const AdminBottomBar = () => {
    const navigate = useNavigate();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-sm
                        border-t border-gray-100 shadow-[0_-2px_20px_rgba(6,182,212,0.08)]
                        flex items-center justify-around px-1 h-[62px]">
            {TABS.map((tab) => {
                if (tab.id === 'fab') {
                    return (
                        <button
                            key="fab"
                            onClick={() => navigate('/admin/settings')}
                            aria-label="CÃ i Ä‘áº·t"
                            className="relative -top-5 w-14 h-14 rounded-full flex items-center justify-center
                                       bg-gradient-to-br from-admin-primary-400 to-admin-secondary-500 text-white
                                       shadow-xl shadow-admin-primary-300/50
                                       hover:opacity-95 active:scale-95 transition-all duration-150"
                        >
                            <Settings className="w-6 h-6" />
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

export default AdminBottomBar;


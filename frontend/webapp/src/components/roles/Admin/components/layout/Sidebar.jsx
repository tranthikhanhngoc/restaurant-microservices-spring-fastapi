import React from 'react';
import logoImg from '../../../../../assets/Beige & Brown Illustration Restaurant Logo.png';

import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Grid3X3,
    MapPin,
    Users,
    BarChart3,
    Settings,
    Utensils,
    UtensilsCrossed,
    Layers,
    Newspaper,
    Bot,
    MessageSquareQuote,
    Bell,
    Receipt,
    ChevronRight,
    CreditCard,
    PieChart,
} from 'lucide-react';
import { menuItems } from '../../data/mockData';
import { motion, AnimatePresence } from 'framer-motion';

// Mapping tên icon string → component icon thật
const iconMap = {
    LayoutDashboard,
    Grid3X3,
    MapPin,
    Users,
    BarChart3,
    Settings,
    UtensilsCrossed,
    Layers,
    Newspaper,
    Bot,
    MessageSquareQuote,
    Bell,
    Receipt,
    ChevronRight,
    CreditCard,
    PieChart,
};

const Sidebar = () => {
    const [openGroups, setOpenGroups] = React.useState({
        finance_group: true,
        management: true,
        content: false
    });

    const toggleGroup = (id) => {
        setOpenGroups(prev => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <aside className="w-64 bg-white h-screen fixed left-0 top-0 border-r border-gray-100 flex flex-col shadow-sm z-50">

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

            {/* Menu điều hướng chính */}
            <nav className="flex-1 px-3 py-2 overflow-y-auto custom-scrollbar">
                <ul className="space-y-1">
                    {menuItems.map((item, index) => {
                        const Icon = iconMap[item.icon] || Grid3X3;
                        const isGroup = !!item.children;
                        const isOpen = openGroups[item.id];

                        if (isGroup) {
                            return (
                                <li key={item.id} className="mb-2">
                                    <button
                                        onClick={() => toggleGroup(item.id)}
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all font-bold text-[10px] tracking-widest uppercase"
                                    >
                                        <Icon className="w-4 h-4" />
                                        <span>{item.label}</span>
                                        <ChevronRight className={`ml-auto w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-90' : ''}`} />
                                    </button>

                                    <AnimatePresence initial={false}>
                                        {isOpen && (
                                            <motion.ul
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.3, ease: 'easeInOut' }}
                                                className="overflow-hidden mt-1 ml-4 border-l-2 border-gray-50 pl-2 space-y-1"
                                            >
                                                {item.children.map(child => {
                                                    const ChildIcon = iconMap[child.icon] || Grid3X3;
                                                    return (
                                                        <li key={child.id}>
                                                            <NavLink
                                                                to={child.path}
                                                                className={({ isActive }) =>
                                                                    `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group ${isActive
                                                                        ? 'bg-gradient-to-r from-admin-primary-100/50 to-admin-primary-200/50 text-admin-primary-700 shadow-sm font-semibold'
                                                                        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                                                                    }`
                                                                }
                                                            >
                                                                <ChildIcon className="w-4 h-4" />
                                                                <span className="text-sm">{child.label}</span>
                                                            </NavLink>
                                                        </li>
                                                    );
                                                })}
                                            </motion.ul>
                                        )}
                                    </AnimatePresence>
                                </li>
                            );
                        }

                        return (
                            <li key={item.id || index}>
                                <NavLink
                                    to={item.path}
                                    end={item.path === '/admin'}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive
                                            ? 'bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 text-white shadow-md'
                                            : 'text-gray-600 hover:bg-admin-primary-100'
                                        }`
                                    }
                                >
                                    {({ isActive }) => (
                                        <>
                                            <Icon className={`w-5 h-5 ${isActive
                                                ? 'text-white'
                                                : 'text-gray-400 group-hover:text-admin-primary-400'
                                                }`} />

                                            <span className="font-medium">{item.label}</span>

                                            {item.badge && (
                                                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${isActive
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-admin-primary-200 text-gray-700'
                                                    }`}>
                                                    {item.badge}
                                                </span>
                                            )}
                                        </>
                                    )}
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* Phần hỗ trợ kỹ thuật */}
            <div className="p-4 border-t border-gray-100 bg-white">
                <div className="text-xs text-gray-400 mb-1 font-semibold">HỖ TRỢ KỸ THUẬT</div>
                <div className="bg-gray-900 text-white px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-between shadow-lg">
                    <span>Hotline:</span>
                    <span className="text-admin-primary-400">0949384829 </span>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
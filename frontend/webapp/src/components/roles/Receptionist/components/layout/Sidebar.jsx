import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    MessageSquare,
    CalendarDays,
    Grid3X3,
    CreditCard,
    BarChart3,
    Utensils,
    ChevronRight,
    Clock,
    Bell
} from 'lucide-react';
import logoImg from '../../../../../assets/Beige & Brown Illustration Restaurant Logo.png';
import { menuItems } from '../../data/mockData';
import { motion, AnimatePresence } from 'framer-motion';

// Mapping tên icon dạng string → component thực tế từ lucide-react
const iconMap = {
    LayoutDashboard,
    MessageSquare,
    CalendarDays,
    Grid3X3,
    CreditCard,
    BarChart3,
    Utensils,
    Clock,
    Bell,
};

const Sidebar = () => {
    const [expandedItems, setExpandedItems] = useState(['serving']);

    const toggleExpand = (itemId) => {
        setExpandedItems(prev =>
            prev.includes(itemId)
                ? prev.filter(id => id !== itemId)
                : [...prev, itemId]
        );
    };

    return (
        <aside className="w-64 bg-white h-screen fixed left-0 top-0 border-r border-gray-100 hidden md:flex flex-col shadow-sm z-30">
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
            <nav className="flex-1 px-3 py-4 overflow-y-auto custom-scrollbar">
                <ul className="space-y-1">
                    {menuItems.map((item) => {
                        const Icon = iconMap[item.icon] || Grid3X3;
                        const isExpanded = expandedItems.includes(item.id);
                        const hasSubItems = item.subItems && item.subItems.length > 0;

                        if (hasSubItems) {
                            return (
                                <li key={item.id} className="mb-2">
                                    <button
                                        onClick={() => toggleExpand(item.id)}
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all font-bold text-[10px] tracking-widest uppercase"
                                    >
                                        <Icon className="w-4 h-4" />
                                        <span className="flex-1 text-left">{item.label}</span>
                                        <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-90' : ''}`} />
                                    </button>

                                    <AnimatePresence initial={false}>
                                        {isExpanded && (
                                            <motion.ul
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.3, ease: 'easeInOut' }}
                                                className="overflow-hidden mt-1 ml-4 border-l-2 border-gray-50 pl-2 space-y-1"
                                            >
                                                {item.subItems.map((subItem) => (
                                                    <li key={subItem.id}>
                                                        <NavLink
                                                            to={subItem.path}
                                                            className={({ isActive }) =>
                                                                `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group ${isActive
                                                                    ? 'bg-gradient-to-r from-admin-primary-100/50 to-admin-primary-200/50 text-admin-primary-700 shadow-sm font-semibold'
                                                                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                                                                }`
                                                            }
                                                        >
                                                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                                            <span className="text-sm font-medium">{subItem.label}</span>
                                                        </NavLink>
                                                    </li>
                                                ))}
                                            </motion.ul>
                                        )}
                                    </AnimatePresence>
                                </li>
                            );
                        }

                        return (
                            <li key={item.id}>
                                <NavLink
                                    to={item.path}
                                    end={item.path === '/receptionist'}
                                    className={({ isActive }) => {
                                        const isJumpLink = item.path.includes('#');
                                        const showActive = isActive && !isJumpLink;

                                        return `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden ${showActive
                                            ? 'bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 text-white shadow-md'
                                            : 'text-gray-600 hover:bg-admin-primary-100 hover:text-admin-primary-600'
                                        }`;
                                    }}
                                >
                                    {({ isActive }) => {
                                        const isJumpLink = item.path.includes('#');
                                        const showActive = isActive && !isJumpLink;

                                        return (
                                            <>
                                                <Icon
                                                    className={`w-5 h-5 transition-colors ${showActive ? 'text-white' : 'text-gray-400 group-hover:text-admin-primary-400'}`}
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

export default Sidebar;
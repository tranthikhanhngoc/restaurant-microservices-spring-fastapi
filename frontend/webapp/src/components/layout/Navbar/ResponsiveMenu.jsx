// src/components/layout/Navbar/ResponsiveMenu.jsx
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, ChevronRight, ChevronDown, User, LogIn, UserPlus,
  Moon, Sun, UtensilsCrossed, Salad, Coffee, Cake,
  ChefHat, Star, Newspaper, MapPin, CalendarDays, Clock,
  Bell, ShoppingBag,
} from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

import { useUser, useClerk } from '@clerk/clerk-react';
import { useTheme } from '../../../context/ThemeContext';
import { getRoleBasedHome } from '../../../hooks/useRoleBasedHome';

// ─── Menu data (đồng bộ với Navbar.jsx) ────────────────────────────────────────
const NAV_ITEMS = [
  { title: 'Trang Chủ', link: null }, // link sẽ là homeLink
  { title: 'Giới Thiệu', link: '/about' },
  {
    title: 'Thực Đơn',
    link: '/menu',
    sub: [
      { icon: UtensilsCrossed, label: 'Món Chính', link: '/menu?cat=main' },
      { icon: Salad, label: 'Món Khai Vị', link: '/menu?cat=starter' },
      { icon: Coffee, label: 'Đồ Uống', link: '/menu?cat=drink' },
      { icon: Cake, label: 'Tráng Miệng', link: '/menu?cat=dessert' },
      { icon: ChefHat, label: 'Đặc Sản', link: '/menu?tag=signature' },
      { icon: Star, label: 'Bán Chạy', link: '/menu?tag=bestseller' },
    ],
  },
  {
    title: 'Tin Tức',
    link: '/news',
    sub: [
      { icon: Newspaper, label: 'Tất Cả', link: '/news' },
      { icon: UtensilsCrossed, label: 'Ẩm Thực', link: '/news?cat=am-thuc' },
      { icon: Salad, label: 'Sức Khỏe', link: '/news?cat=suc-khoe' },
      { icon: ChefHat, label: 'Đầu Bếp', link: '/news?cat=dau-bep' },
      { icon: Star, label: 'Xu Hướng', link: '/news?cat=xu-huong' },
    ],
  },
  { title: 'Liên Hệ', link: '/contact' },
  {
    title: 'Đặt Chỗ & Món',
    link: '/reservation',
    sub: [
      { icon: MapPin, label: 'Đặt Bàn', link: '/reservation' },
      { icon: CalendarDays, label: 'Đặt Tiệc', link: '/booking?type=party' },
      { icon: UtensilsCrossed, label: 'Gọi Món Online', link: '/order/checkout' },
      { icon: Clock, label: 'Lịch Hoạt Động', link: '/contact' },
    ],
  },
  { title: 'Hồ Sơ Cá Nhân', link: '/profile', authOnly: true },
];

const ResponsiveMenu = ({ open, setOpen, setCartOpen, setNotificationOpen, unreadCount }) => {
  const { user, isSignedIn } = useUser();
  const { signOut } = useClerk();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const homeLink = getRoleBasedHome(isSignedIn, user);

  const [expanded, setExpanded] = useState(null); // title of expanded accordion

  const handleLogout = async () => {
    await signOut();
    setOpen(false);
    navigate(homeLink || '/');
  };

  const toggleExpand = (title) => {
    setExpanded(prev => prev === title ? null : title);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
          />

          {/* Sidebar */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 200 }}
            className={`fixed top-0 left-0 w-4/5 max-w-[340px] h-full z-50 flex flex-col overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900 text-gray-100' : 'bg-white text-gray-900'
              }`}
          >
            {/* ── Header (Logo + close) ─────────────────────────────────── */}
            <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${isDark ? 'border-gray-800 bg-gray-950' : 'border-red-100 bg-red-50'
              }`}>
              <Link to={homeLink} onClick={() => setOpen(false)} className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold font-serif tracking-tighter text-red-600">CERTIFIED</span>
                <span className={`text-base font-light font-serif italic text-teal-500`}>flavor</span>
              </Link>
              <button
                onClick={() => setOpen(false)}
                className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-red-100 text-gray-500'
                  }`}
              >
                <X size={22} />
              </button>
            </div>

            {/* ── User Section ──────────────────────────────────────────── */}
            <div className={`px-5 py-4 border-b shrink-0 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              {isSignedIn ? (
                <div className="flex items-center gap-3">
                  {user?.imageUrl ? (
                    <img src={user.imageUrl} alt="Avatar"
                      className="w-12 h-12 rounded-full object-cover border-2 border-red-200 shadow-sm shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white shrink-0 shadow-sm">
                      <User size={22} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate">{user?.fullName || user?.username || 'Người dùng'}</p>
                    <p className={`text-xs truncate mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {user?.primaryEmailAddress?.emailAddress || '—'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setOpen(false)}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold text-sm border transition-all ${isDark ? 'border-red-500/60 text-red-400 hover:bg-red-900/20' : 'border-red-400 text-red-600 hover:bg-red-50'
                      }`}>
                    <LogIn size={16} /> Đăng nhập
                  </Link>
                  <Link to="/register" onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold text-sm bg-red-500 hover:bg-red-600 text-white transition-all shadow-sm">
                    <UserPlus size={16} /> Đăng ký
                  </Link>
                </div>
              )}
            </div>

            {/* ── Menu Items ────────────────────────────────────────────── */}
            <nav className="flex-1 overflow-y-auto py-2">
              {NAV_ITEMS.map((item) => {
                if (item.authOnly && !isSignedIn) return null;
                const resolvedLink = item.link === null ? homeLink : item.link;
                const isActive = resolvedLink && location.pathname.startsWith(resolvedLink) && resolvedLink !== '/';
                const isExpanded = expanded === item.title;

                if (item.sub) {
                  return (
                    <div key={item.title}>
                      {/* Accordion toggle row */}
                      <button
                        onClick={() => toggleExpand(item.title)}
                        className={`w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold transition-colors ${isActive
                            ? 'text-red-500'
                            : isDark
                              ? 'text-gray-200 hover:bg-gray-800'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        <span>{item.title}</span>
                        <ChevronDown
                          size={16}
                          className={`transition-transform duration-200 opacity-60 ${isExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {/* Sub-items */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: 'easeInOut' }}
                            className="overflow-hidden"
                          >
                            {/* Quick link to main page */}
                            <Link to={resolvedLink} onClick={() => setOpen(false)}
                              className={`flex items-center gap-2 px-8 py-2.5 text-xs font-bold uppercase tracking-widest border-b ${isDark
                                  ? 'text-red-400 border-gray-800 hover:bg-gray-800'
                                  : 'text-red-500 border-gray-100 hover:bg-red-50'
                                }`}>
                              Xem tất cả <ChevronRight size={12} />
                            </Link>
                            {item.sub.map((s) => (
                              <Link key={s.link} to={s.link} onClick={() => setOpen(false)}
                                className={`flex items-center gap-3 px-8 py-2.5 text-sm transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-600 hover:text-red-600 hover:bg-red-50'
                                  }`}>
                                <s.icon size={14} className="text-red-400 shrink-0" />
                                <span>{s.label}</span>
                              </Link>
                            ))}
                            <div className={`mx-5 my-1 border-t ${isDark ? 'border-gray-800' : 'border-gray-100'}`} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                // Simple link
                return (
                  <Link
                    key={item.title}
                    to={resolvedLink}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between px-5 py-3.5 text-sm font-bold transition-colors ${isActive
                        ? 'text-red-500'
                        : isDark
                          ? 'text-gray-200 hover:bg-gray-800 hover:text-white'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-red-600'
                      }`}
                  >
                    {item.title}
                    <ChevronRight size={16} className="opacity-40" />
                  </Link>
                );
              })}

              {/* ── App-Level Actions in Mobile ── */}
              {isSignedIn && (
                <>
                  <div className={`mx-5 my-2 border-t ${isDark ? 'border-gray-800' : 'border-gray-100'}`} />
                  
                  <button
                    onClick={() => { setOpen(false); setNotificationOpen(true); }}
                    className={`w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold transition-colors ${
                      isDark ? 'text-gray-200 hover:bg-gray-800 hover:text-white' : 'text-gray-700 hover:bg-gray-50 hover:text-red-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Bell size={18} className="text-gray-400" />
                      Thông báo hệ thống
                    </div>
                    {unreadCount > 0 ? (
                      <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">
                        {unreadCount} Tin mới
                      </span>
                    ) : (
                      <ChevronRight size={16} className="opacity-40" />
                    )}
                  </button>

                  <button
                    onClick={() => { setOpen(false); setCartOpen(true); }}
                    className={`w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold transition-colors ${
                      isDark ? 'text-gray-200 hover:bg-gray-800 hover:text-white' : 'text-gray-700 hover:bg-gray-50 hover:text-red-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ShoppingBag size={18} className="text-gray-400" />
                      Giỏ hàng của bạn
                    </div>
                    <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">
                      Mở ra
                    </span>
                  </button>
                </>
              )}
            </nav>

            {/* ── Footer ───────────────────────────────────────────────── */}
            <div className={`px-5 py-4 border-t shrink-0 space-y-2 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              {/* Theme toggle */}
              <button
                onClick={toggleTheme}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 hover:bg-gray-700 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
              >
                <span>{isDark ? 'Chế độ sáng' : 'Chế độ tối'}</span>
                {isDark ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} />}
              </button>

              {/* Logout */}
              {isSignedIn && (
                <button
                  onClick={handleLogout}
                  className={`w-full py-3 text-sm font-semibold rounded-xl transition-colors ${isDark ? 'bg-red-900/30 hover:bg-red-900/50 text-red-400' : 'bg-red-50 hover:bg-red-100 text-red-600'
                    }`}
                >
                  Đăng xuất
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ResponsiveMenu;
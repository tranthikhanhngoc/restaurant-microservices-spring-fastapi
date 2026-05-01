// src/components/layout/Navbar/Navbar.jsx
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MdMenu, MdPhone, MdLocalOffer } from 'react-icons/md';
import {
  ChevronDown,
  User,
  LogOut,
  ShoppingBag,
  Star,
  Receipt,
  Bell,
  Sun,
  Moon,
  History,
  UtensilsCrossed,
  Newspaper,
  CalendarDays,
  ChefHat,
  Salad,
  Coffee,
  Cake,
  MapPin,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

import { useUser, useClerk } from '@clerk/clerk-react';
import { useTheme } from '../../../context/ThemeContext';
import { notificationNavigator } from '../../../utils/notificationNavigator';
import { getRoleBasedHome } from '../../../hooks/useRoleBasedHome';
import { useDineIn } from '../../../context/DineInContext';
import { useCart } from '../../../context/CartContext';

import CartPanel from './CartPanel';
import InvoicePanel from './InvoicePanel';
import ResponsiveMenu from './ResponsiveMenu';
import ThemeSettingsModal from './ThemeSettingsModal';
import NotificationPanel from '../../common/NotificationPanel';
import { useNotifications } from '../../../hooks/useNotifications';

// ─── DROPDOWN DATA ────────────────────────────────────────────────────────────
const MENU_DROPDOWN = {
  cols: [
    {
      title: 'Danh Mục',
      items: [
        { icon: UtensilsCrossed, label: 'Món Chính', desc: 'Cơm, bún, phở, mì', link: '/menu?cat=main' },
        { icon: Salad, label: 'Món Khai Vị', desc: 'Gỏi, chả nem, súp', link: '/menu?cat=starter' },
        { icon: Coffee, label: 'Đồ Uống', desc: 'Sinh tố, cà phê, trà', link: '/menu?cat=drink' },
        { icon: Cake, label: 'Tráng Miệng', desc: 'Chè, bánh, kem', link: '/menu?cat=dessert' },
      ],
    },
    {
      title: 'Gợi Ý',
      items: [
        { icon: ChefHat, label: 'Đặc Sản Nhà Hàng', desc: 'Món signature độc quyền', link: '/menu?tag=signature' },
        { icon: Star, label: 'Bán Chạy Nhất', desc: 'Yêu thích của thực khách', link: '/menu?tag=bestseller' },
      ],
    },
  ],
  featured: {
    label: 'Thực đơn mới',
    title: 'Bộ Sưu Tập Mùa Hè 2026',
    desc: 'Những món ăn nhẹ nhàng, thanh mát đặc biệt cho mùa hè.',
    link: '/menu?season=summer',
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=300&q=80',
  },
};

const NEWS_DROPDOWN = [
  { icon: Newspaper, label: 'Tất Cả Tin Tức', desc: 'Mọi chủ đề ẩm thực', link: '/news' },
  { icon: UtensilsCrossed, label: 'Ẩm Thực', desc: 'Công thức và xu hướng', link: '/news?cat=am-thuc' },
  { icon: Salad, label: 'Sức Khỏe', desc: 'Dinh dưỡng & lối sống', link: '/news?cat=suc-khoe' },
  { icon: ChefHat, label: 'Đầu Bếp', desc: 'Câu chuyện hậu bường', link: '/news?cat=dau-bep' },
  { icon: Star, label: 'Xu Hướng', desc: 'Trào lưu đang hot', link: '/news?cat=xu-huong' },
];

const BOOKING_DROPDOWN = [
  { icon: MapPin, label: 'Đặt Bàn', desc: 'Đặt chỗ dùng bữa tại nhà hàng', link: '/reservation' },
  { icon: CalendarDays, label: 'Đặt Tiệc', desc: 'Tổ chức sự kiện & tiệc nhóm', link: '/booking?type=party' },
  { icon: UtensilsCrossed, label: 'Gọi Món Online', desc: 'Đặt món giao về tận nơi', link: '/order/checkout' },
  { icon: Clock, label: 'Lịch Hoạt Động', desc: 'Giờ mở cửa & thông tin', link: '/contact' },
];

// ─── NAV ITEMS ────────────────────────────────────────────────────────────────
const NavbarMenu = [
  { id: 1, title: 'Giới Thiệu', link: '/about' },
  { id: 2, title: 'Thực Đơn', link: '/menu', dropdown: 'menu' },
  { id: 3, title: 'Tin Tức', link: '/news', dropdown: 'news' },
  { id: 4, title: 'Liên Hệ', link: '/contact' },
  { id: 5, title: 'Đặt Chỗ & Món', link: '/reservation', dropdown: 'booking' },
];

// ─── DROPDOWN PANELS ─────────────────────────────────────────────────────────
const MenuDropdown = ({ isDark }) => (
  <div className={`grid grid-cols-[1fr_1fr_220px] gap-0 divide-x ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
    {MENU_DROPDOWN.cols.map((col) => (
      <div key={col.title} className="p-5">
        <p className={`text-[9px] uppercase font-black tracking-[4px] mb-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {col.title}
        </p>
        <div className="flex flex-col gap-1">
          {col.items.map((item) => (
            <Link key={item.label} to={item.link}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg group transition-colors ${isDark ? 'hover:bg-gray-700' : 'hover:bg-red-50'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isDark ? 'bg-gray-700 group-hover:bg-red-500/20' : 'bg-gray-100 group-hover:bg-red-100'}`}>
                <item.icon size={15} className="text-red-500" />
              </div>
              <div>
                <p className={`text-sm font-bold leading-none mb-0.5 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{item.label}</p>
                <p className={`text-[11px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    ))}
    {/* Featured */}
    <Link to={MENU_DROPDOWN.featured.link} className="block group">
      <div className="relative h-full overflow-hidden">
        <img src={MENU_DROPDOWN.featured.image} alt={MENU_DROPDOWN.featured.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        <div className="absolute bottom-0 left-0 p-4 text-white">
          <span className="text-[9px] font-black uppercase tracking-[3px] text-red-300">{MENU_DROPDOWN.featured.label}</span>
          <h4 className="text-sm font-black font-serif leading-tight mt-1">{MENU_DROPDOWN.featured.title}</h4>
          <p className="text-[11px] text-gray-300 mt-1 leading-snug">{MENU_DROPDOWN.featured.desc}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-red-400 group-hover:gap-2 transition-all">
            Xem thêm <ArrowRight size={12} />
          </span>
        </div>
      </div>
    </Link>
  </div>
);

const SimpleDropdown = ({ items, isDark }) => (
  <div className="max-w-[1440px] mx-auto px-10 py-5 grid grid-cols-4 gap-2">
    {items.map((item) => (
      <Link key={item.label} to={item.link}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl group transition-colors ${isDark ? 'hover:bg-gray-700' : 'hover:bg-red-50'}`}>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isDark ? 'bg-gray-700 group-hover:bg-red-500/20' : 'bg-gray-100 group-hover:bg-red-100'}`}>
          <item.icon size={16} className="text-red-500" />
        </div>
        <div>
          <p className={`text-sm font-bold leading-none mb-1 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{item.label}</p>
          <p className={`text-[11px] leading-snug ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{item.desc}</p>
        </div>
      </Link>
    ))}
  </div>
);

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [viewedPages, setViewedPages] = useState([]);
  const [activeDropdown, setActiveDropdown] = useState(null); // 'menu' | 'news' | 'booking'
  
  const location = useLocation();
  const { user, isLoaded, isSignedIn } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const homeLink = getRoleBasedHome(isSignedIn, user);
  const { activeDineInTable } = useDineIn();
  const hasDineInTable = !!activeDineInTable;
  const { totalItems: cartCount } = useCart();

  const userRole = user?.publicMetadata?.role?.toUpperCase() || 'CUSTOMER';

  const { 
    notifications, 
    unreadCount, 
    notificationOpen, 
    setNotificationOpen, 
    handleMarkAsRead, 
    handleMarkAllAsRead 
  } = useNotifications(user, isSignedIn);

  const userRef = useRef(null);
  const navRef = useRef(null);

  const displayName = user?.firstName || user?.username || 'Khách';

  // Close user dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserDropdownOpen(false);
      if (navRef.current && !navRef.current.contains(e.target)) setActiveDropdown(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setActiveDropdown(null);
    setHistoryOpen(false);
    setUserDropdownOpen(false);
  }, [location.pathname]);

  // Track page view history
  useEffect(() => {
    const currentPath = location.pathname;
    if (currentPath.match(/^\/(login|register|admin|receptionist)/)) return;

    const getPageTitle = (path) => {
      if (path === '/' || path === '/home' || path === '/customer') return 'Trang Chủ';
      if (path.startsWith('/menu')) return 'Thực Đơn';
      if (path.startsWith('/booking')) return 'Đặt Chỗ & Món';
      if (path.startsWith('/reservation')) return 'Đặt Chỗ & Món';
      if (path.startsWith('/about')) return 'Giới Thiệu';
      if (path.startsWith('/contact')) return 'Liên Hệ';
      if (path.startsWith('/profile')) return 'Hồ Sơ Cá Nhân';
      if (path.startsWith('/news')) return 'Tin Tức & Câu Chuyện';
      return 'Trang Web';
    };

    const history = JSON.parse(localStorage.getItem('viewHistory') || '[]');
    const filtered = history.filter((item) => item.path !== currentPath);
    const now = new Date();
    const formattedTime =
      now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
      ' ' +
      now.toLocaleDateString('vi-VN');
    filtered.unshift({ path: currentPath, title: getPageTitle(currentPath), viewedAt: formattedTime });
    const newHistory = filtered.slice(0, 10);
    localStorage.setItem('viewHistory', JSON.stringify(newHistory));
    setViewedPages(newHistory);
  }, [location.pathname]);

  const handleNotificationClick = (notif) => {
    notificationNavigator(notif, navigate, userRole);
    setNotificationOpen(false);
  };

  const handleLogout = async () => {
    await signOut();
    setNotificationOpen(false);
    navigate(homeLink || '/');
  };

  if (!isLoaded) return null;

  return (
    <>
      {/* ── TOP BAR ── */}
      <div className={`py-1.5 px-4 border-b text-xs font-medium transition-colors ${isDark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-[#FFF5F5] border-red-100 text-gray-600'
        }`}>
        <div className="max-w-[1440px] mx-auto flex justify-between items-center">
          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-1.5">
              <MdPhone className="text-red-500" />
              <span>Hotline: <strong className="text-red-500">1900 1234</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <MdLocalOffer className="text-red-500" />
              {isSignedIn ? (
                <span>Chào, <strong className="text-red-500">{displayName}</strong>! Hôm nay bạn muốn ăn gì?</span>
              ) : (
                <span>Bạn mới? <Link to="/register" className="text-red-500 font-bold hover:underline">Đăng ký ngay</Link></span>
              )}
            </div>
          </div>
          <div className={`hidden sm:flex items-center gap-1 text-[11px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            <Clock size={11} />
            <span>Mở cửa: 06:00 – 22:00 hàng ngày</span>
          </div>
        </div>
      </div>

      {/* ── MAIN NAV ── */}
      <nav
        ref={navRef}
        className={`sticky top-0 z-50 border-b transition-colors ${isDark ? 'bg-gray-900/95 border-gray-800 backdrop-blur-md' : 'bg-white/95 border-gray-200 backdrop-blur-md'
          }`}
      >
        <div className="max-w-[1440px] mx-auto flex items-center justify-between py-5 px-5 md:px-10">

          {/* ── LOGO ── */}
          <Link to={homeLink} className="group flex flex-col items-start shrink-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-extrabold font-serif leading-none tracking-tighter text-red-600 dark:text-white">
                CERTIFIED
              </span>
              <span className="text-xl sm:text-2xl font-light font-serif italic text-teal-500 dark:text-teal-400 tracking-wide">
                flavor
              </span>
            </div>
            <div className="w-full h-px bg-gradient-to-r from-red-400/60 via-teal-400/40 to-transparent mt-1" />
          </Link>

          {/* ── DESKTOP MENU ── */}
          <div className="hidden lg:flex items-center gap-1">
            {NavbarMenu.map((item) => (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => item.dropdown && setActiveDropdown(item.dropdown)}
                onMouseLeave={() => item.dropdown && setActiveDropdown(null)}
              >
                <Link
                  to={item.link}
                  className={`flex items-center gap-1 px-3 py-2 rounded-lg text-[13px] font-bold uppercase tracking-wide transition-colors ${location.pathname.startsWith(item.link) && item.link !== '/'
                      ? 'text-red-500'
                      : isDark
                        ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                        : 'text-gray-700 hover:text-red-500 hover:bg-red-50'
                    }`}
                >
                  {item.title}
                  {item.dropdown && (
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-200 ${activeDropdown === item.dropdown ? 'rotate-180' : ''}`}
                    />
                  )}
                </Link>

                {/* Active underline */}
                {location.pathname.startsWith(item.link) && item.link !== '/' && (
                  <motion.div layoutId="nav-active" className="absolute bottom-0 left-2 right-2 h-0.5 bg-red-500 rounded-full" />
                )}

                {/* Mega Dropdown – full width, rendered via portal-style fixed panel below nav */}
                <AnimatePresence>
                  {item.dropdown && activeDropdown === item.dropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                      transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}
                      className={`fixed left-0 right-0 z-50 border-b shadow-2xl overflow-hidden backdrop-blur-2xl ${isDark ? 'bg-gray-950/40 border-gray-700' : 'bg-red-50/40 border-red-100'
                        }`}
                      style={{ top: navRef.current ? navRef.current.getBoundingClientRect().bottom : 0 }}
                    >
                      {/* Header stripe */}
                      <div className={`px-10 py-2 border-b text-[9px] uppercase font-black tracking-[5px] ${isDark ? 'bg-gray-800/80 border-gray-700 text-gray-500' : 'bg-gray-50 border-gray-100 text-gray-400'
                        }`}>
                        <span className="max-w-[1440px] mx-auto block">{item.title}</span>
                      </div>

                      {item.dropdown === 'menu' && (
                        <div className="max-w-[1440px] mx-auto">
                          <MenuDropdown isDark={isDark} />
                        </div>
                      )}
                      {item.dropdown === 'news' && <SimpleDropdown items={NEWS_DROPDOWN} isDark={isDark} />}
                      {item.dropdown === 'booking' && <SimpleDropdown items={BOOKING_DROPDOWN} isDark={isDark} />}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          {/* ── RIGHT CONTROLS ── */}
          <div className="flex items-center gap-1">

            {/* Theme toggle */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setThemeModalOpen(!themeModalOpen)}
                className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-yellow-300' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                title="Cài đặt giao diện"
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <ThemeSettingsModal isOpen={themeModalOpen} onClose={() => setThemeModalOpen(false)} />
            </div>

            {/* View history */}
            <div className="relative hidden md:block">
              <button
                onClick={() => { setHistoryOpen(!historyOpen); setUserDropdownOpen(false); }}
                className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-purple-400' : 'hover:bg-gray-100 text-purple-500'
                  }`}
                title="Trang đã xem"
              >
                <History size={18} />
              </button>

              <AnimatePresence>
                {historyOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className={`absolute right-0 top-full mt-2 w-80 rounded-xl shadow-2xl border z-50 origin-top-right overflow-hidden flex flex-col ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100'
                      }`}
                  >
                    <div className={`flex justify-between items-center px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                      <h3 className={`text-[10px] uppercase font-black tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Trang bạn vừa xem
                      </h3>
                      <button onClick={() => setHistoryOpen(false)} className="text-gray-400 hover:text-red-500 text-xs font-bold">✕</button>
                    </div>
                    <div className="max-h-[60vh] overflow-y-auto p-2">
                      {viewedPages.length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          {viewedPages.map((page, idx) => (
                            <Link
                              key={idx}
                              to={page.path}
                              onClick={() => setHistoryOpen(false)}
                              className={`px-3 py-2.5 rounded-lg transition-colors block ${isDark ? 'hover:bg-gray-800 text-gray-200' : 'hover:bg-gray-50 text-gray-800'
                                }`}
                            >
                              <div className="flex justify-between items-center mb-0.5">
                                <span className="text-sm font-bold truncate">{page.title}</span>
                                {page.viewedAt && (
                                  <span className={`text-[10px] whitespace-nowrap ml-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                    {page.viewedAt}
                                  </span>
                                )}
                              </div>
                              <div className={`text-[11px] truncate ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{page.path}</div>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400 text-center py-4">Chưa có lịch sử.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isSignedIn ? (
              <>
                {/* Bell */}
                <div className="relative">
                  <button 
                    onClick={() => { setNotificationOpen(!notificationOpen); setHistoryOpen(false); setUserDropdownOpen(false); }}
                    className={`relative p-2 rounded-lg flex transition-all ${
                      notificationOpen 
                        ? (isDark ? 'bg-gray-800 text-red-500' : 'bg-red-50 text-red-500') 
                        : (isDark ? 'hover:bg-gray-800 transition-colors' : 'hover:bg-gray-100')
                    }`}
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    )}
                  </button>

                  <AnimatePresence>
                    {notificationOpen && (
                      <NotificationPanel 
                        notifications={notifications}
                        unreadCount={unreadCount}
                        isDark={isDark}
                        onClose={() => setNotificationOpen(false)}
                        onMarkAsRead={handleMarkAsRead}
                        onMarkAllAsRead={handleMarkAllAsRead}
                        onNavigate={handleNotificationClick}
                      />
                    )}
                  </AnimatePresence>
                </div>

                {/* Cart */}
                <button
                  onClick={() => setCartOpen(true)}
                  className={`relative p-2 rounded-lg flex ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
                >
                  <ShoppingBag size={18} />
                  {cartCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </button>

                {/* User menu */}
                <div className="relative ml-1" ref={userRef}>
                  <button
                    onClick={() => { setUserDropdownOpen(!userDropdownOpen); setHistoryOpen(false); }}
                    className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border transition-all ${isDark
                        ? 'bg-gray-800 border-gray-700 hover:border-gray-500'
                        : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    {user?.imageUrl ? (
                      <img src={user.imageUrl} alt="" className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white">
                        <User size={14} />
                      </div>
                    )}
                    <span className={`text-[13px] font-bold hidden md:block ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                      {displayName}
                    </span>
                    <ChevronDown size={13} className={`${isDark ? 'text-gray-400' : 'text-gray-400'} transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {userDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97 }}
                        className={`absolute right-0 mt-2 w-60 rounded-xl shadow-2xl border overflow-hidden z-50 ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100'
                          }`}
                      >
                        <div className={`px-4 py-3 border-b ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <p className={`text-[10px] uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Tài khoản</p>
                          <p className={`font-bold truncate mt-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {user?.fullName || displayName}
                          </p>
                        </div>
                        <div className="py-1.5">
                          {hasDineInTable && (
                            <button
                              onClick={() => { setInvoiceOpen(true); setUserDropdownOpen(false); }}
                              className={`w-full text-left px-4 py-2.5 flex items-center gap-3 text-sm font-medium transition-colors ${isDark ? 'hover:bg-gray-800 text-teal-300' : 'hover:bg-teal-50 text-teal-700'
                                }`}
                            >
                              <Receipt size={16} /> Thanh toán bàn
                            </button>
                          )}
                          <Link
                            to="/profile"
                            onClick={() => setUserDropdownOpen(false)}
                            className={`w-full text-left px-4 py-2.5 flex items-center gap-3 text-sm font-medium transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-50 text-gray-700'
                              }`}
                          >
                            <User size={16} /> Hồ sơ cá nhân
                          </Link>
                          <button
                            onClick={handleLogout}
                            className={`w-full text-left px-4 py-2.5 flex items-center gap-3 text-sm font-medium transition-colors ${isDark ? 'hover:bg-red-500/10 text-red-400' : 'hover:bg-red-50 text-red-600'
                              }`}
                          >
                            <LogOut size={16} /> Đăng xuất
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 ml-1">
                <Link
                  to="/login"
                  className={`hidden sm:flex items-center gap-1.5 px-4 py-2 text-[13px] font-bold rounded-full transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-gray-100 text-gray-700'
                    }`}
                >
                  <User size={15} /> Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="flex items-center gap-1.5 px-4 py-2 bg-red-500 text-white text-[13px] font-bold rounded-full shadow-sm hover:bg-red-600 transition-all"
                >
                  <Star size={13} fill="white" /> Đăng ký
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              className={`lg:hidden p-2 rounded-lg ml-1 ${isDark ? 'text-teal-400 hover:bg-gray-800' : 'text-red-500 hover:bg-red-50'}`}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <MdMenu size={24} />
            </button>
          </div>
        </div>
      </nav>

      <ResponsiveMenu 
        open={mobileOpen} 
        setOpen={setMobileOpen} 
        setCartOpen={setCartOpen} 
        setNotificationOpen={setNotificationOpen} 
        unreadCount={unreadCount} 
      />
      <CartPanel isOpen={cartOpen} onClose={() => setCartOpen(false)} />
      <InvoicePanel isOpen={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
    </>
  );
};

export default Navbar;

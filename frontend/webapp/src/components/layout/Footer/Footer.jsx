import React from 'react';
// --- Thư viện Hiệu ứng & Điều hướng ---
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

// --- Thư viện Icons ---
import {
    MdPhone,
    MdEmail,
    MdLocationOn,
    MdFacebook
} from 'react-icons/md';
import {
    Instagram,
    Twitter,
    Youtube,
    ArrowRight,
    MapPin,
    Send,
    Heart,
    Utensils,
    Clock,
    CreditCard
} from 'lucide-react';

// --- Context ---
import { useTheme } from '../../../context/ThemeContext';

const colors = {
    red: '#FF3F33',
    softPeach: '#FFE2E2',
    brightTeal: '#99DDCC',
    darkGreen: '#075B5E',
};

// --- Animation Variants ---
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.1,
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: 'easeOut' }
    }
};

const feedbackVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.98 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.6, ease: 'easeOut' }
    }
};

const Footer = () => {
    const { isDark } = useTheme();

    const quickLinks = [
        { name: 'Thực Đơn', link: '/menu' },
        { name: 'Đặt Bàn', link: '/reservation' },
        { name: 'Khuyến Mãi', link: '/offers' },
        { name: 'Về Chúng Tôi', link: '/about' },
    ];

    const supportLinks = [
        { name: 'Trung Tâm Hỗ Trợ', link: '/support' },
        { name: 'Chính Sách Bảo Mật', link: '/privacy' },
        { name: 'Điều Khoản Dịch Vụ', link: '/terms' },
        { name: 'Liên Hệ', link: '/contact' },
    ];

    return (
        <footer className={`relative overflow-hidden transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>

            {/* 1. Thanh Gradient - Chạy lại mỗi khi thấy */}
            <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: false }} 
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-teal-400 to-green-400 origin-left"
            />

            <div className="max-w-[1440px] mx-auto px-6 md:px-10 pt-16 pb-8">

                {/* 2. Phần Feedback - Chạy lại mỗi khi thấy */}
                <motion.div
                    variants={feedbackVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: false, amount: 0.3 }}
                    className={`flex flex-col lg:flex-row items-center justify-between gap-8 pb-12 border-b ${isDark ? 'border-gray-700/50' : 'border-gray-200'}`}
                >
                    <div className="text-center lg:text-left">
                        <h3 className={`text-2xl font-black mb-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                            Góp ý chất lượng dịch vụ
                        </h3>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Ý kiến của bạn giúp Certified Flavor hoàn thiện hơn mỗi ngày
                        </p>
                    </div>

                    <div className="flex w-full max-w-md">
                        <input
                            type="text"
                            placeholder="Lời nhắn của bạn đến chúng tôi..."
                            className={`flex-1 px-5 py-3 rounded-l-full border-2 border-r-0 focus:outline-none transition-colors ${isDark
                                    ? 'bg-gray-800 text-white border-gray-700 focus:border-teal-500'
                                    : 'bg-white text-gray-800 border-gray-200 focus:border-teal-500'
                                }`}
                        />
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            style={{ backgroundColor: colors.red }}
                            className="px-6 py-3 rounded-r-full text-white font-bold flex items-center gap-2"
                        >
                            <Send size={18} />
                            <span className="hidden sm:inline">Gửi góp ý</span>
                        </motion.button>
                    </div>
                </motion.div>

                {/* 3. Lưới nội dung chính - Chạy lại mỗi khi thấy */}
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: false, amount: 0.1 }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 py-12"
                >
                    {/* Cột 1 */}
                    <motion.div variants={itemVariants} className="lg:col-span-1">
                        <Link to="/" className="inline-block mb-6">
                            <span style={{ color: colors.red }} className="text-3xl font-serif font-black uppercase tracking-tighter">
                                Certified
                            </span>
                            <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-bold tracking-[0.4em] uppercase ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Flavor</span>
                                <div style={{ backgroundColor: colors.brightTeal }} className="h-[2px] w-8 rounded-full"></div>
                            </div>
                        </Link>
                        <p className={`text-sm leading-relaxed mb-6 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Hệ thống nhà hàng thông minh với trải nghiệm hiện đại.
                        </p>
                        <div className="flex gap-3">
                            {[{ icon: <MdFacebook size={18} />, color: '#1877f2' }, { icon: <Instagram size={18} />, color: '#e4405f' }, { icon: <Twitter size={18} />, color: '#1da1f2' }].map((item, idx) => (
                                <motion.a key={idx} whileHover={{ y: -5, backgroundColor: item.color }} href="#" className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}>
                                    {item.icon}
                                </motion.a>
                            ))}
                        </div>
                    </motion.div>

                    {/* Cột 2 & 3: Links */}
                    {[
                        { title: 'Khám Phá', icon: <Utensils size={16} />, links: quickLinks, color: colors.brightTeal },
                        { title: 'Hỗ Trợ', icon: <Heart size={16} />, links: supportLinks, color: colors.red }
                    ].map((col, colIdx) => (
                        <motion.div variants={itemVariants} key={colIdx}>
                            <h4 className={`font-black text-sm uppercase mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                <span style={{ color: col.color }}>{col.icon}</span>
                                {col.title}
                            </h4>
                            <ul className="space-y-3">
                                {col.links.map((item, idx) => (
                                    <li key={idx}>
                                        <Link to={item.link} className={`text-sm flex items-center gap-2 group transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`}>
                                            <ArrowRight size={14} className="opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all" style={{ color: colors.red }} />
                                            {item.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}

                    {/* Cột 4: Liên hệ */}
                    <motion.div variants={itemVariants}>
                        <h4 className={`font-black text-sm uppercase mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                            <MapPin size={16} style={{ color: colors.brightTeal }} />
                            Liên Hệ
                        </h4>
                        <div className="space-y-4">
                            {[
                                { icon: <MdLocationOn size={18} />, text: 'Trung tâm Học liệu, Trường Đại học Cần Thơ' },
                                { icon: <MdPhone size={18} />, text: '0938472638', bold: true },
                                { icon: <MdEmail size={18} />, text: 'ngocnguyen@certifiedflavor.vn' },
                            ].map((item, idx) => (
                                <div key={idx} className="flex items-center gap-3">
                                    <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{item.icon}</span>
                                    <p className={`text-sm ${item.bold ? 'font-bold text-teal-500' : (isDark ? 'text-gray-400' : 'text-gray-600')}`}>
                                        {item.text}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </motion.div>

                {/* 4. Bottom Bar - Chạy lại mỗi khi thấy */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false }}
                    transition={{ duration: 0.5 }}
                    className={`pt-8 border-t flex flex-col md:flex-row justify-between items-center gap-4 ${isDark ? 'border-gray-800' : 'border-gray-200'}`}
                >
                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        © 2026 <span className="font-bold">Certified Flavor</span>. Tất cả quyền được bảo lưu.
                    </p>
                    <div className="flex items-center gap-4">
                        <div className={`flex items-center gap-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            <CreditCard size={20} />
                            <span className="text-xs font-bold">VNPAY</span>
                            <span className="text-xs font-bold">SePay</span>
                            <span className="text-xs font-bold">COD</span>
                        </div>
                    </div>
                </motion.div>
            </div>
        </footer>
    );
};

export default Footer;
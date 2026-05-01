import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNavigate } from 'react-router-dom';

// Component Hero Section (phần đầu trang chính) với hiệu ứng Parallax Scroll đẹp mắt
const HeroSection = () => {
    // nav
    const navigate = useNavigate();
    // Lấy trạng thái theme từ context (dù trong code này chủ yếu dùng dark theme)
    const { isDark } = useTheme();

    // Tham chiếu đến section để theo dõi vị trí scroll
    const sectionRef = useRef(null);

    // Theo dõi tiến trình scroll trong phạm vi của section này
    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start start", "end start"] // Từ khi đầu section chạm đầu màn hình -> cuối section rời đầu màn hình
    });

    // Tạo hiệu ứng Parallax:
    // - Background di chuyển chậm hơn (0 → 50%)
    // - Nội dung di chuyển nhẹ hơn (0 → 25%)
    // - Độ mờ dần khi scroll xuống
    const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
    const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
    const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

    return (
        // Section full viewport đầu tiên, nền tối, overflow ẩn để xử lý parallax
        <section 
            ref={sectionRef} 
            className="relative min-h-screen bg-[#1a1a1a] overflow-hidden"
        >
            {/* Layer nền parallax - di chuyển chậm tạo chiều sâu */}
            <motion.div
                className="absolute inset-0 will-change-transform"
                style={{ y: backgroundY }}
            >
                <img
                    src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1920&q=80"
                    alt="Gourmet Dish"
                    className="w-full h-[120%] object-cover opacity-60"
                />
                {/* Lớp gradient tối từ trái sang phải để chữ dễ đọc */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
            </motion.div>

            {/* Nội dung chính - nằm trên nền, cũng có parallax nhẹ + mờ dần */}
            <motion.div
                className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 h-screen flex items-center"
                style={{ y: contentY, opacity }}
            >
                <div className="max-w-2xl">
                    {/* Nhãn nhỏ "Est. Since 2026" */}
                    <motion.span
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="inline-block px-4 py-2 bg-[#e07b4c] text-white text-xs font-semibold uppercase tracking-wider rounded-full mb-6"
                    >
                        Thành lập từ năm 2026
                    </motion.span>

                    {/* Tiêu đề chính - chữ lớn, có highlight màu */}
                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight mb-6"
                    >
                        Hương Vị <span className="italic font-serif-vn text-[#e07b4c]">Của</span>{' '}
                        <span className="italic font-serif-vn text-[#c4a35a]">Truyền Thống</span>
                    </motion.h1>

                    {/* Mô tả ngắn gọn */}
                    <motion.p
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="text-gray-300 text-lg md:text-xl mb-10 leading-relaxed"
                    >
                        Trải nghiệm tinh hoa của ẩm thực truyền thống, nơi mỗi món ăn kể một câu chuyện
                        về đam mê, sự tỉ mỉ và nghệ thuật chế biến qua nhiều thế hệ.
                    </motion.p>

                    {/* Hai nút kêu gọi hành động (CTA) */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6 }}
                        className="flex flex-wrap gap-4"
                    >
                        <motion.button
                            onClick={() => navigate('/menu')}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="px-8 py-4 bg-[#e07b4c] text-white font-semibold rounded-full hover:bg-[#c96a3e] transition-colors"
                        >
                            Khám Phá Thực Đơn
                        </motion.button>
                        <motion.button
                            onClick={() => navigate('/reservation')}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="px-8 py-4 border-2 border-white text-white font-semibold rounded-full hover:bg-white hover:text-black transition-colors"
                        >
                            Đặt bàn trước
                        </motion.button>
                    </motion.div>
                </div>
            </motion.div>

            {/* Chỉ báo cuộn xuống (scroll down indicator) */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
                style={{ opacity }}
                className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20"
            >
                <motion.div
                    animate={{ y: [0, 10, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center pt-2"
                >
                    <div className="w-1 h-2 bg-white/50 rounded-full" />
                </motion.div>
            </motion.div>
        </section>
    );
};

export default HeroSection;
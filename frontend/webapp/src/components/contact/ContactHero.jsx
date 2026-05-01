import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { MapPin, Phone } from 'lucide-react';
import heroBg from '../../assets/AnhGiaoDien/AnhKhachDongDuc.jpg';

const ContactHero = () => {
    const { isDark } = useTheme();
    const sectionRef = useRef(null);

    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start start", "end start"]
    });

    const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "60%"]);
    const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
    const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

    return (
        <section
            ref={sectionRef}
            className="relative h-[90vh] min-h-screen bg-gray-950 overflow-hidden"
        >
            {/* Background layer */}
            <motion.div
                className="absolute inset-0"
                style={{ y: backgroundY }}
            >
                <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                        backgroundImage: `url(${heroBg})`,
                        filter: 'blur(3px)',
                        transform: 'scale(1.15)'
                    }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/80" />
            </motion.div>

            {/* Nội dung chính */}
            <motion.div
                className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 h-full flex flex-col items-center justify-center text-center"
                style={{ y: contentY, opacity }}
            >
                {/* Badge trang trí */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.6 }}
                    className="mb-6"
                >
                    <div className="w-16 h-16 mx-auto border-2 border-red-500 rounded-lg flex items-center justify-center">
                        <span className="text-red-500 font-serif text-2xl">E</span>
                    </div>
                </motion.div>

                {/* Badge / Subheading */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="inline-flex items-center gap-3 mb-6"
                >
                    <span className="w-8 h-px bg-orange-400" />
                    <span className="text-orange-300 text-xs font-bold uppercase tracking-[0.25em]">
                        Liên Hệ &amp; Đặt Bàn
                    </span>
                    <span className="w-8 h-px bg-orange-400" />
                </motion.div>

                {/* Tiêu đề chính */}
                <motion.h1
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                    className="text-4xl md:text-5xl lg:text-6xl font-serif font-medium text-white leading-tight mb-6"
                >
                    Kết Nối Với <span className="italic text-orange-300">Chúng Tôi</span>
                </motion.h1>

                {/* Thông tin liên hệ */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                    className="space-y-3 mb-8"
                >
                    <p className="flex items-center justify-center gap-2 text-gray-300 text-sm">
                        <Phone size={15} className="text-red-400" />
                        <span>+84 292 123 4567</span>
                    </p>
                    <p className="flex items-center justify-center gap-2 text-gray-300 text-sm">
                        <MapPin size={15} className="text-red-400" />
                        <span>Trung tâm Học liệu, Trường Đại học Cần Thơ</span>
                    </p>
                </motion.div>

                {/* Nút CTA */}
                <motion.button
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.7 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="group inline-flex items-center gap-3 bg-orange-500 hover:bg-orange-600 text-white px-8 py-3.5 font-bold text-xs uppercase tracking-[0.2em] transition-all duration-300 hover:shadow-lg hover:shadow-orange-500/30"
                >
                    Xem Đường Đi
                    <span className="text-base transition-transform duration-300 group-hover:translate-x-1">→</span>
                </motion.button>
            </motion.div>
        </section>
    );
};

export default ContactHero;
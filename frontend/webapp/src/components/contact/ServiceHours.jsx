import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { Clock } from 'lucide-react';

const ServiceHours = () => {
    const { isDark } = useTheme();

    const hours = [
        { day: 'Thứ Hai', lunch: '11:00 - 14:30', dinner: '18:00 - 22:00' },
        { day: 'Thứ Ba', lunch: '11:00 - 14:30', dinner: '18:00 - 22:00' },
        { day: 'Thứ Tư', lunch: '11:00 - 14:30', dinner: '18:00 - 22:00' },
        { day: 'Thứ Năm', lunch: '11:00 - 14:30', dinner: '18:00 - 22:00' },
        { day: 'Thứ Sáu', lunch: '11:00 - 14:30', dinner: '18:00 - 23:00' },
        { day: 'Thứ Bảy', lunch: '10:00 - 15:00', dinner: '18:00 - 23:00' },
        { day: 'Chủ Nhật', lunch: '10:00 - 15:00', dinner: '18:00 - 21:00' },
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
    };

    const itemVariants = {
        hidden: { opacity: 0, x: -20 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.4 } }
    };

    return (
        <section className={`py-20 px-6 lg:px-10 ${isDark ? 'bg-gray-950' : 'bg-white'}`}>
            <div className="max-w-4xl mx-auto">

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-12"
                >
                    <div className="inline-flex items-center gap-3 mb-4">
                        <span className="w-8 h-px bg-orange-400" />
                        <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.25em]">
                            Lịch Mở Cửa
                        </span>
                        <span className="w-8 h-px bg-orange-400" />
                    </div>
                    <h2 className={`text-3xl md:text-4xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Giờ <span className="italic text-orange-400">Phục Vụ</span>
                    </h2>
                </motion.div>

                {/* Bảng giờ */}
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    className={`rounded-xl overflow-hidden border ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-gray-50'}`}
                >
                    {/* Header */}
                    <div className={`grid grid-cols-3 gap-4 px-6 py-4 border-b ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                        <div className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Ngày</div>
                        <div className={`text-[10px] font-black uppercase tracking-widest text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bữa trưa</div>
                        <div className={`text-[10px] font-black uppercase tracking-widest text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bữa tối</div>
                    </div>

                    {hours.map((item, index) => (
                        <motion.div
                            key={item.day}
                            variants={itemVariants}
                            className={`grid grid-cols-3 gap-4 px-6 py-4 border-b transition-colors hover:bg-red-50/30 dark:hover:bg-white/5 ${
                                isDark ? 'border-gray-800' : 'border-gray-100'
                            } ${index === hours.length - 1 ? 'border-b-0' : ''}`}
                        >
                            <div className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                {item.day}
                            </div>
                            <div className={`text-center text-sm flex items-center justify-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" />
                                {item.lunch}
                            </div>
                            <div className={`text-center text-sm flex items-center justify-center gap-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" />
                                {item.dinner}
                            </div>
                        </motion.div>
                    ))}
                </motion.div>

                <motion.p
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 }}
                    className={`mt-6 text-center text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
                >
                    * Bếp sẽ đóng cửa 30 phút trước giờ kết thúc. Đặt bàn trước được khuyến khích cho bữa tối.
                </motion.p>
            </div>
        </section>
    );
};

export default ServiceHours;
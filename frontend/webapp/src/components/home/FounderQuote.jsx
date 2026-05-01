import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { ArrowRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import anhSanThuong from '../../assets/AnhGiaoDien/AnhSanThuong.jpg';
import anhSanThuongBuoiSang from '../../assets/AnhGiaoDien/AnhSanThuongBuoiSang.jpg';

// Section câu chuyện thương hiệu – hiển thị 2 ảnh không gian nhà hàng dạng collage + quote
const FounderQuote = () => {
    const { isDark } = useTheme();

    return (
        <section className={`relative py-16 md:py-24 px-4 sm:px-6 lg:px-10 overflow-hidden ${isDark ? 'bg-gray-900' : 'bg-[#f5f0eb]'}`}>
            {/* Các blob trang trí nền */}
            <div className="absolute top-0 left-0 w-72 h-72 rounded-full -translate-x-1/2 -translate-y-1/2 opacity-40"
                style={{ background: isDark ? '#1f2937' : '#ddd5cb' }} />
            <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] rounded-full translate-x-1/3 translate-y-1/3 opacity-40"
                style={{ background: isDark ? '#1f2937' : '#ddd5cb' }} />

            <div className="max-w-7xl mx-auto relative z-10">
                <div className="flex flex-col lg:flex-row items-center gap-14 lg:gap-20">

                    {/* ── Collage 2 ảnh nhà hàng ── */}
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.85 }}
                        className="lg:w-5/12 w-full shrink-0"
                    >
                        <div className="relative h-[380px] sm:h-[440px]">
                            {/* Ảnh lớn – sân thượng ban ngày/tối */}
                            <div className="absolute top-0 left-0 w-[72%] h-[80%] rounded-2xl overflow-hidden shadow-2xl">
                                <img
                                    src={anhSanThuong}
                                    alt="Không gian sân thượng nhà hàng"
                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                                {/* Overlay gradient nhẹ */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                            </div>

                            {/* Ảnh nhỏ – sân thượng buổi sáng, lệch xuống dưới phải */}
                            <div className="absolute bottom-0 right-0 w-[52%] h-[62%] rounded-2xl overflow-hidden shadow-2xl border-4 border-white dark:border-gray-800">
                                <img
                                    src={anhSanThuongBuoiSang}
                                    alt="Không gian sân thượng buổi sáng"
                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </div>

                            {/* Badge đánh dấu số năm */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.7 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{ delay: 0.5, duration: 0.4 }}
                                className="absolute top-[58%] left-[58%] -translate-x-1/2 -translate-y-1/2 z-10 bg-white dark:bg-gray-900 rounded-2xl shadow-xl px-5 py-4 text-center border border-gray-100 dark:border-gray-700"
                            >
                                <p className="text-3xl font-extrabold font-serif text-red-600 leading-none">5+</p>
                                <p className="text-[11px] uppercase tracking-widest text-gray-500 mt-1 font-bold">Năm phục vụ</p>
                            </motion.div>

                            {/* Số sao */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: 0.65, duration: 0.4 }}
                                className="absolute top-4 right-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-xl shadow-lg px-3 py-2 flex items-center gap-1.5 border border-gray-100 dark:border-gray-700"
                            >
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} size={13} className="text-amber-400 fill-amber-400" />
                                ))}
                                <span className="text-xs font-bold text-gray-700 dark:text-gray-200 ml-1">4.9</span>
                            </motion.div>
                        </div>
                    </motion.div>

                    {/* ── Nội dung câu chuyện ── */}
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.85, delay: 0.2 }}
                        className="lg:w-7/12 text-center lg:text-left"
                    >
                        {/* Label */}
                        <div className="inline-flex items-center gap-3 mb-3">
                            <span className="w-8 h-px bg-red-500" />
                            <span className="text-red-500 text-xs font-bold uppercase tracking-[0.25em]">
                                Câu Chuyện Thương Hiệu
                            </span>
                            <span className="w-8 h-px bg-red-500" />
                        </div>

                        {/* Quote chính */}
                        <blockquote className={`mt-4 text-2xl sm:text-3xl md:text-4xl font-serif italic leading-snug ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
                            "Mỗi bữa ăn là một{' '}
                            <span className="text-red-500 not-italic font-bold">hành trình vị giác</span>{' '}
                            – nơi ẩm thực miền Tây hội tụ."
                        </blockquote>

                        {/* Đoạn mô tả */}
                        <p className={`mt-6 leading-relaxed max-w-xl mx-auto lg:mx-0 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Tọa lạc tại trung tâm Cần Thơ, <strong className={isDark ? 'text-gray-200' : 'text-gray-800'}>Certified Flavor</strong> mang đến không gian sân thượng thoáng đãng với tầm nhìn thành phố, kết hợp hương vị đặc sản miền Tây Nam Bộ được chắt lọc qua nhiều thế hệ.
                        </p>

                        {/* 2 điểm nổi bật */}
                        <div className="mt-8 grid grid-cols-2 gap-4 max-w-sm mx-auto lg:mx-0">
                            {[
                                { num: '50+', label: 'Món ăn đặc sắc' },
                                { num: '200+', label: 'Khách hàng / ngày' },
                            ].map(({ num, label }) => (
                                <div key={label} className={`rounded-xl px-4 py-3 text-center border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                                    <p className="text-2xl font-extrabold font-serif text-red-500">{num}</p>
                                    <p className={`text-xs mt-0.5 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
                                </div>
                            ))}
                        </div>

                        {/* CTA */}
                        <Link to="/menu">
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="mt-8 inline-flex items-center gap-2 px-7 py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold text-sm tracking-wide shadow-lg shadow-red-500/30 transition-all"
                            >
                                Khám Phá Thực Đơn
                                <ArrowRight size={18} />
                            </motion.button>
                        </Link>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default FounderQuote;
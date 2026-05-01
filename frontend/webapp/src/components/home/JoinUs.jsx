import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, Instagram } from 'lucide-react';
import { MdFacebook } from 'react-icons/md';

const JoinUs = () => {
    return (
        <section className="relative py-14 md:py-24 px-4 sm:px-6 lg:px-10 bg-[#1a1a1a] overflow-hidden">
            {/* Background layer */}
            <div className="absolute inset-0 -z-10">
                {/* Ảnh nền với opacity thấp */}
                <div
                    className="absolute inset-0 w-full h-full bg-cover bg-center"
                    style={{
                        backgroundImage: 'url(https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1920&q=80)',
                    }}
                />
                {/* Gradient overlay tối */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/80" />
            </div>

            {/* Nội dung chính */}
            <div className="relative z-10 max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:gap-16 items-center">
                    {/* Cột trái: Kêu gọi đặt bàn */}
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <div className="inline-flex items-center gap-3 mb-4">
                            <span className="w-8 h-px bg-orange-400" />
                            <span className="text-orange-300 text-xs font-bold uppercase tracking-[0.25em]">
                                Đặt Bàn Ngay
                            </span>
                            <span className="w-8 h-px bg-orange-400" />
                        </div>
                        <h2 className="mt-2 text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif font-medium text-white leading-tight">
                            Ghé thăm{' '}
                            <span className="italic font-serif text-[#c4a35a]">Epicure Table</span>
                        </h2>
                        <p className="mt-6 text-gray-400 text-lg leading-relaxed max-w-lg">
                            Đặt bàn để trải nghiệm hành trình ẩm thực khó quên.
                            Chúng tôi rất hân hạnh được chào đón bạn.
                        </p>

                        <div className="mt-6 md:mt-10 flex flex-col sm:flex-row flex-wrap gap-3 md:gap-4">
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="px-8 py-4 bg-[#e07b4c] text-white font-semibold rounded-full hover:bg-[#c96a3e] transition-colors"
                            >
                                Hỏi Thông Tin
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="px-8 py-4 bg-transparent border-2 border-[#c4a35a] text-[#c4a35a] font-semibold rounded-full hover:bg-[#c4a35a] hover:text-black transition-colors"
                            >
                                Đặt Bàn
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="px-8 py-4 bg-white text-black font-semibold rounded-full hover:bg-gray-100 transition-colors"
                            >
                                Tham Gia Ngay
                            </motion.button>
                        </div>
                    </motion.div>

                    {/* Cột phải: Thông tin liên hệ + MXH */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="space-y-8"
                    >
                        <div className="mb-8">
                            <p className="text-gray-500 text-sm uppercase tracking-widest">Thương Hiệu</p>
                            <p className="text-white font-serif text-xl mt-2">Epicure Table | <span className="text-gray-400">Signature</span></p>
                        </div>

                        <div className="space-y-6">
                            <div className="flex items-start gap-4">
                                <MapPin className="w-5 h-5 text-[#e07b4c] mt-1 flex-shrink-0" />
                                <div>
                                    <p className="text-white font-semibold">Địa chỉ</p>
                                    <p className="text-gray-400">Trung tâm Học liệu, Trường Đại học Cần Thơ</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Phone className="w-5 h-5 text-[#e07b4c] mt-1 flex-shrink-0" />
                                <div>
                                    <p className="text-white font-semibold">Điện thoại</p>
                                    <p className="text-gray-400">+84 938 472 638</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Clock className="w-5 h-5 text-[#e07b4c] mt-1 flex-shrink-0" />
                                <div>
                                    <p className="text-white font-semibold">Giờ mở cửa</p>
                                    <p className="text-gray-400">Thứ 2 - Chủ nhật: 10:00 - 22:00</p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-gray-800">
                            <p className="text-gray-500 text-sm mb-4">Theo dõi chúng tôi</p>
                            <div className="flex gap-4">
                                <motion.a
                                    href="#"
                                    whileHover={{ y: -3, backgroundColor: '#e07b4c' }}
                                    className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-white transition-colors"
                                >
                                    <MdFacebook size={20} />
                                </motion.a>
                                <motion.a
                                    href="#"
                                    whileHover={{ y: -3, backgroundColor: '#e07b4c' }}
                                    className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-white transition-colors"
                                >
                                    <Instagram size={18} />
                                </motion.a>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Footer nhỏ */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.4 }}
                    className="mt-20 pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4"
                >
                    <p className="text-gray-500 text-sm">
                        © 2026 <span className="text-white font-semibold">Epicure Table</span>. All rights reserved.
                    </p>
                    <div className="flex gap-6 text-gray-500 text-sm">
                        <Link to="/privacy" className="hover:text-white transition-colors">Chính sách bảo mật</Link>
                        <Link to="/terms" className="hover:text-white transition-colors">Điều khoản sử dụng</Link>
                        <Link to="/contact" className="hover:text-white transition-colors">Liên hệ</Link>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default JoinUs;
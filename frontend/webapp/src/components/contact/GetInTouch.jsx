import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { Send, User, Mail, Phone, MessageSquare } from 'lucide-react';
import { toast } from '../../utils/toast';
import bannerContact from '../../assets/AnhGiaoDien/PannerContact.jpg';
import contactAPI from '../../services/contactAPI';

const GetInTouch = () => {
    const { isDark } = useTheme();

    const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            await contactAPI.sendInquiry(formData);
            toast.success('Tin nhắn đã được gửi thành công! Chúng tôi sẽ phản hồi sớm nhất.');
            setFormData({ name: '', email: '', phone: '', message: '' });
        } catch (error) {
            console.error('Contact form error:', error);
            toast.error('Không thể gửi tin nhắn. Vui lòng thử lại sau.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const inputClasses = `w-full px-5 py-4 rounded-xl border-2 transition-all focus:outline-none text-sm ${isDark
        ? 'bg-gray-800 text-white border-gray-700 focus:border-red-500 placeholder-gray-500'
        : 'bg-white text-gray-900 border-gray-100 focus:border-red-500 placeholder-gray-400'
        }`;

    return (
        <section className={`relative py-24 overflow-hidden ${isDark ? 'bg-gray-950' : 'bg-white'}`}>
            {/* Background accent – ảnh nhà hàng */}
            <div className="absolute inset-0 pointer-events-none">
                <div
                    className="absolute inset-0 bg-cover bg-center opacity-10"
                    style={{ backgroundImage: `url(${bannerContact})` }}
                />
                <div className={`absolute inset-0 ${isDark ? 'bg-gray-950/90' : 'bg-white/90'}`} />
            </div>

            <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10">

                {/* Section header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mb-12"
                >
                    <div className="inline-flex items-center gap-3 mb-4">
                        <span className="w-8 h-px bg-orange-400" />
                        <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.25em]">
                            Gửi Tin Nhắn
                        </span>
                        <span className="w-8 h-px bg-orange-400" />
                    </div>
                    <h2 className={`text-3xl md:text-4xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Liên hệ với <span className="italic text-orange-400">chúng tôi</span>
                    </h2>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    {/* Ảnh minh họa */}
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="hidden lg:block"
                    >
                        <div className="relative">
                            <img
                                src={bannerContact}
                                alt="Không gian nhà hàng sang trọng"
                                className="rounded-2xl shadow-xl w-full object-cover"
                                style={{ maxHeight: 480 }}
                            />
                            {/* Accent corner */}
                            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-red-500/10 rounded-2xl -z-10" />
                            <div className="absolute -top-4 -left-4 w-24 h-24 border-t-4 border-l-4 border-red-500 rounded-tl-2xl" />
                        </div>
                    </motion.div>

                    {/* Form */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    >
                        <p className={`text-sm leading-relaxed mb-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Đặt bàn, yêu cầu đặc biệt hoặc bất kỳ câu hỏi nào – chúng tôi rất mong nhận được tin nhắn từ bạn.
                        </p>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input type="text" name="name" placeholder="Họ và tên"
                                    value={formData.name} onChange={handleChange} required
                                    className={`${inputClasses} pl-12`} />
                            </div>

                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input type="email" name="email" placeholder="Địa chỉ email"
                                    value={formData.email} onChange={handleChange} required
                                    className={`${inputClasses} pl-12`} />
                            </div>

                            <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input type="tel" name="phone" placeholder="Số điện thoại"
                                    value={formData.phone} onChange={handleChange}
                                    className={`${inputClasses} pl-12`} />
                            </div>

                            <div className="relative">
                                <MessageSquare className="absolute left-4 top-4 text-gray-400" size={18} />
                                <textarea name="message" placeholder="Nội dung tin nhắn của bạn"
                                    value={formData.message} onChange={handleChange} required
                                    rows={4} className={`${inputClasses} pl-12 resize-none`} />
                            </div>

                            <motion.button
                                type="submit"
                                disabled={isSubmitting}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="group w-full py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-[0.2em] transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-50 hover:shadow-lg hover:shadow-orange-500/30"
                            >
                                {isSubmitting ? (
                                    <span>Đang gửi...</span>
                                ) : (
                                    <>
                                        Gửi Tin Nhắn
                                        <span className="text-base transition-transform duration-300 group-hover:translate-x-1">→</span>
                                    </>
                                )}
                            </motion.button>
                        </form>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default GetInTouch;
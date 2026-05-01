import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { ChevronDown, HelpCircle } from 'lucide-react';

const InquiryDetails = () => {
    const { isDark } = useTheme();
    const [openIndex, setOpenIndex] = useState(null);
    const sectionRef = useRef(null);

    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start start", "end start"]
    });

    const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
    const opacity = useTransform(scrollYProgress, [0, 0.5], [0.08, 0]);

    const inquiries = [
        {
            question: 'Đặt bàn và tình trạng chỗ ngồi',
            answer: 'Chúng tôi khuyên bạn nên đặt bàn trước ít nhất 48 giờ, đặc biệt vào cuối tuần. Với nhóm từ 6 người trở lên, vui lòng gọi điện trực tiếp. Khách vãng lai vẫn được đón tiếp tùy theo tình trạng chỗ trống tại thời điểm đến.'
        },
        {
            question: 'Tổ chức sự kiện riêng tư và tiệc lớn',
            answer: 'Phòng riêng của chúng tôi có thể chứa tối đa 20 khách cho các dịp đặc biệt. Chúng tôi cung cấp thực đơn tùy chỉnh và dịch vụ riêng biệt cho các sự kiện tư nhân. Vui lòng liên hệ để thảo luận yêu cầu và nhận báo giá chi tiết.'
        },
        {
            question: 'Hỗ trợ chế độ ăn đặc biệt',
            answer: 'Chúng tôi rất sẵn lòng hỗ trợ các chế độ ăn kiêng như chay, thuần chay, không gluten và các dị ứng phổ biến. Vui lòng thông báo nhu cầu ăn uống khi đặt bàn để đầu bếp chuẩn bị phù hợp.'
        },
        {
            question: 'Quy định trang phục và ứng xử',
            answer: 'Nhà hàng áp dụng quy định trang phục smart casual. Quý ông được khuyến khích mặc áo có cổ. Chúng tôi kính mong khách không mặc đồ thể thao, đồ biển hoặc dép lê. Trẻ em được chào đón trong khung giờ ăn trưa.'
        },
        {
            question: 'Chính sách hủy bàn',
            answer: 'Chúng tôi mong nhận được thông báo hủy trước ít nhất 24 giờ. Với nhóm từ 6 người trở lên cần thông báo trước 48 giờ. Việc hủy muộn hoặc không đến có thể bị tính phí 500.000 VNĐ/người.'
        }
    ];

    const toggleOpen = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <section
            ref={sectionRef}
            className={`relative py-20 px-6 lg:px-10 overflow-hidden ${isDark ? 'bg-gray-950' : 'bg-gray-50'}`}
        >
            {/* Subtle background image */}
            <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{ y: backgroundY, opacity }}
            >
                <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                        backgroundImage: 'url(https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1920&q=80)',
                    }}
                />
            </motion.div>

            <div className="relative z-10 max-w-4xl mx-auto">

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
                            Hỗ Trợ Khách Hàng
                        </span>
                        <span className="w-8 h-px bg-orange-400" />
                    </div>
                    <h2 className={`text-3xl md:text-4xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Câu Hỏi <span className="italic text-orange-400">Thường Gặp</span>
                    </h2>
                    <p className={`mt-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Các thắc mắc phổ biến khi dùng bữa tại nhà hàng chúng tôi
                    </p>
                </motion.div>

                <div className="space-y-3">
                    {inquiries.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.4, delay: index * 0.08 }}
                            className={`rounded-xl overflow-hidden border transition-shadow hover:shadow-md ${
                                isDark
                                    ? 'border-gray-800 bg-gray-900'
                                    : 'border-gray-100 bg-white'
                            }`}
                        >
                            <button
                                onClick={() => toggleOpen(index)}
                                className={`w-full px-6 py-4 flex items-center justify-between text-left transition-colors ${
                                    openIndex === index
                                        ? isDark ? 'bg-gray-800/60' : 'bg-red-50/50'
                                        : ''
                                }`}
                            >
                                <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {item.question}
                                </span>
                                <motion.div
                                    animate={{ rotate: openIndex === index ? 180 : 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="shrink-0 ml-4"
                                >
                                    <ChevronDown className={openIndex === index ? 'text-red-500' : isDark ? 'text-gray-500' : 'text-gray-400'} size={18} />
                                </motion.div>
                            </button>

                            <AnimatePresence>
                                {openIndex === index && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.3 }}
                                        className="overflow-hidden"
                                    >
                                        <div className={`px-6 pb-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                            <div className={`pt-3 border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                                                <p className="pt-3 leading-relaxed text-sm">
                                                    {item.answer}
                                                </p>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default InquiryDetails;
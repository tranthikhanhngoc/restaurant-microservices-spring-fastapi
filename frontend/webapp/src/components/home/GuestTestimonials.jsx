import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { Quote } from 'lucide-react';

// Component hiển thị phần đánh giá / lời nhận xét từ khách hàng (Testimonials)
const GuestTestimonials = () => {
    // Lấy trạng thái theme sáng/tối từ context
    const { isDark } = useTheme();

    // Dữ liệu các đánh giá từ khách hàng (đã dịch sang tiếng Việt)
    const testimonials = [
        {
            id: 1,
            quote: "Thực đơn degustation như một tác phẩm nghệ thuật. Vợ chồng tôi đã kỷ niệm ngày cưới tại đây và mọi thứ đều hoàn hảo. Sự chăm chút từng chi tiết thật đáng kinh ngạc.",
            name: "Peter Richardson",
            role: "Người yêu ẩm thực",
            image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&q=80"
        },
        {
            id: 2,
            quote: "Tươi mới, nguyên liệu địa phương và cực kỳ sáng tạo. Nhà hàng này thực sự là viên ngọc quý của thành phố chúng tôi. Mỗi món ăn đều khiến chúng tôi bất ngờ và thích thú.",
            name: "Sarah Mitchell",
            role: "Hướng dẫn viên địa phương",
            image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80"
        },
        {
            id: 3,
            quote: "Tôi đã tổ chức sinh nhật 50 tuổi cùng gia đình tại đây, thật sự kỳ diệu. Nhân viên khiến chúng tôi cảm thấy vô cùng đặc biệt.",
            name: "Margaret Thompson",
            role: "Khách quen",
            image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&q=80"
        }
    ];

    // Variants cho animation container (các card xuất hiện lần lượt)
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.15, // Độ trễ giữa các card
            }
        }
    };

    // Variants cho từng card testimonial (trượt lên từ dưới + mờ dần hiện ra)
    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: 'easeOut' }
        }
    };

    return (
        // Section chính - background thay đổi theo dark/light mode
        <section className={`py-8 md:py-24 px-3 sm:px-6 lg:px-10 ${isDark ? 'bg-gray-800' : 'bg-[#faf8f5]'}`}>
            <div className="max-w-7xl mx-auto">

                {/* Phần tiêu đề của section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="mb-6 md:mb-16"
                >
                    <div className="inline-flex items-center gap-3 mb-4">
                        <span className="w-8 h-px bg-orange-400" />
                        <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.25em]">
                            Đánh Giá
                        </span>
                        <span className="w-8 h-px bg-orange-400" />
                    </div>
                    <h2 className={`text-xl sm:text-3xl md:text-4xl lg:text-5xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Khách Hàng Nói Gì Về Chúng Tôi
                    </h2>
                    <p className={`mt-2 text-xs sm:text-base hidden sm:block ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Lắng nghe từ những người đã trải nghiệm dịch vụ của chúng tôi
                    </p>
                </motion.div>

                {/* Grid chứa các card testimonial - animate đồng bộ */}
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5 md:gap-8"
                >
                    {testimonials.map((testimonial) => (
                        <motion.div
                            key={testimonial.id}
                            variants={itemVariants}
                            className={`relative p-4 sm:p-5 md:p-8 rounded-xl md:rounded-3xl ${isDark
                                ? 'bg-gray-900 border border-gray-700'
                                : 'bg-white shadow-lg border border-gray-100'
                            }`}
                        >
                            {/* Icon dấu ngoặc kép trang trí - nằm phía trên card */}
                            <div className="absolute -top-4 left-8 w-10 h-10 bg-[#e07b4c] rounded-full flex items-center justify-center">
                                <Quote className="w-5 h-5 text-white" />
                            </div>

                            {/* Nội dung lời nhận xét */}
                            <p className={`mt-2 md:mt-4 text-xs sm:text-sm md:text-base leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-700'} line-clamp-4 sm:line-clamp-none`}>
                                "{testimonial.quote}"
                            </p>

                            {/* Thông tin người đánh giá: ảnh + tên + vai trò */}
                            <div className="mt-4 md:mt-8 flex items-center gap-2 sm:gap-4">
                                <img
                                    src={testimonial.image}
                                    alt={testimonial.name}
                                    className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full object-cover ring-2 ring-[#e07b4c]/20"
                                />
                                <div>
                                    <p className={`text-xs sm:text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {testimonial.name}
                                    </p>
                                    <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                                        {testimonial.role}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
};

export default GuestTestimonials;
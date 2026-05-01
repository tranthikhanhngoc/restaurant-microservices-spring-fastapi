import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { Leaf, UtensilsCrossed, Sparkles } from 'lucide-react';

// Component hiển thị "Cam kết của chúng tôi" - thể hiện 3 giá trị cốt lõi của nhà hàng
const OurCommitment = () => {
    // Lấy trạng thái theme sáng/tối từ context
    const { isDark } = useTheme();

    // Dữ liệu 3 cam kết chính (icon + tiêu đề + mô tả + màu chủ đạo)
    const commitments = [
        {
            icon: <Leaf className="w-8 h-8" />,
            tag: 'eco_friendly',
            title: 'Nguyên liệu bền vững',
            description: 'Chúng tôi hợp tác với nông dân và nhà cung cấp địa phương sử dụng phương pháp canh tác bền vững, tôn trọng và bảo vệ môi trường.',
            color: '#4ade80' // Màu xanh lá
        },
        {
            icon: <UtensilsCrossed className="w-8 h-8" />,
            tag: 'hospitality',
            title: 'Dịch vụ tận tâm',
            description: 'Đội ngũ của chúng tôi luôn nỗ lực mang đến trải nghiệm đáng nhớ, đối xử với mỗi thực khách như người thân từ khoảnh khắc đầu tiên.',
            color: '#e07b4c' // Màu cam
        },
        {
            icon: <Sparkles className="w-8 h-8" />,
            tag: 'innovation',
            title: 'Sáng tạo từ đầu bếp',
            description: 'Đội ngũ bếp liên tục khám phá kỹ thuật và hương vị mới, đồng thời luôn tôn trọng và gìn giữ những giá trị truyền thống.',
            color: '#c4a35a' // Màu vàng đồng
        }
    ];

    // Variants cho animation toàn bộ container (các card xuất hiện lần lượt)
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2, // Độ trễ giữa các card
            }
        }
    };

    // Variants cho từng card (trượt lên từ dưới + hiện dần)
    const itemVariants = {
        hidden: { opacity: 0, y: 40 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: 'easeOut' }
        }
    };

    return (
        // Section chính - background thay đổi theo dark/light mode
        <section className={`py-8 md:py-24 px-2 sm:px-6 lg:px-10 ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
            <div className="max-w-7xl mx-auto">

                {/* Phần tiêu đề của section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-6 md:mb-16"
                >
                    <div className="inline-flex items-center gap-3 mb-4">
                        <span className="w-8 h-px bg-orange-400" />
                        <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.25em]">
                            Giá Trị Cốt Lõi
                        </span>
                        <span className="w-8 h-px bg-orange-400" />
                    </div>
                    <h2 className={`text-xl sm:text-3xl md:text-4xl lg:text-5xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Cam kết của chúng tôi
                    </h2>
                    <p className={`mt-2 max-w-2xl mx-auto text-xs sm:text-base hidden sm:block ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Chúng tôi tận tâm với sự bền vững và mang đến những hương vị làm say lòng mỗi thực khách đến với bàn ăn.
                    </p>
                </motion.div>

                {/* Grid chứa 3 card cam kết - animate đồng bộ */}
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    className="grid grid-cols-3 gap-2 sm:gap-6 md:gap-8"
                >
                    {commitments.map((item, index) => (
                        <motion.div
                            key={index}
                            variants={itemVariants}
                            className={`relative p-3 sm:p-5 md:p-8 rounded-xl md:rounded-3xl text-center group cursor-pointer transition-all duration-300 ${isDark
                                ? 'bg-gray-800 hover:bg-gray-750 border border-gray-700'
                                : 'bg-gray-50 hover:bg-white hover:shadow-xl border border-gray-100'
                            }`}
                        >
                            {/* Icon nền tròn với màu chủ đạo */}
                            <div
                                className="inline-flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 rounded-xl mb-2 sm:mb-4 md:mb-6 transition-transform group-hover:scale-110"
                                style={{ backgroundColor: `${item.color}20`, color: item.color }}
                            >
                                {React.cloneElement(item.icon, { className: 'w-4 h-4 sm:w-6 sm:h-6 md:w-8 md:h-8' })}
                            </div>

                            {/* Tag nhỏ (mã định danh) */}
                            <p
                                className="text-[9px] sm:text-xs font-mono font-semibold mb-1 sm:mb-2"
                                style={{ color: item.color }}
                            >
                                {item.tag}
                            </p>

                            {/* Tiêu đề card */}
                            <h3 className={`text-xs sm:text-base md:text-xl font-bold mb-1 sm:mb-3 md:mb-4 leading-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {item.title}
                            </h3>

                            {/* Mô tả ngắn */}
                            <p className={`text-[10px] sm:text-xs md:text-sm leading-relaxed hidden sm:block ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                {item.description}
                            </p>

                            {/* Đường line dưới chân card - chỉ hiện khi hover */}
                            <div
                                className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-0 group-hover:w-3/4 transition-all duration-300 rounded-full"
                                style={{ backgroundColor: item.color }}
                            />
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
};

export default OurCommitment;
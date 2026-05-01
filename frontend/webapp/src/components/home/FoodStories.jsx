import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';

const FoodStories = () => {
    const { isDark } = useTheme();

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
    };

    const stories = [
        {
            id: 1,
            title: 'Mùa Thu Hoạch',
            subtitle: 'Nguyên liệu tươi ngon từ nông trại địa phương',
            image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800&q=80',
            size: 'large'
        },
        {
            id: 2,
            title: 'Từ Bếp Ra Bàn',
            subtitle: 'Phương pháp nấu nướng truyền thống được gìn giữ',
            image: 'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=800&q=80',
            size: 'small'
        },
        {
            id: 3,
            title: 'Hương Vị Di Sản',
            subtitle: 'Công thức gia truyền qua nhiều thế hệ',
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
            size: 'small'
        },
        {
            id: 4,
            title: 'Đặc Sản Việt Nam',
            subtitle: 'Hương vị đậm đà của quê hương',
            image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&q=80',
            size: 'medium'
        }
    ];

    return (
        <section className={`py-8 md:py-20 px-3 sm:px-6 lg:px-10 ${isDark ? 'bg-gray-900' : 'bg-[#faf8f5]'}`}>
            <div className="max-w-7xl mx-auto">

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
                            Bộ Sưu Tập
                        </span>
                        <span className="w-8 h-px bg-orange-400" />
                    </div>
                    <h2 className={`text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Câu Chuyện Ẩm Thực
                    </h2>
                    <p className={`mt-2 max-w-2xl mx-auto text-xs sm:text-sm md:text-base ${isDark ? 'text-gray-400' : 'text-gray-600'} hidden sm:block`}>
                        Hành trình kể bằng hình ảnh về di sản ẩm thực của chúng tôi, từ nguyên liệu tươi ngon đến những
                        hương vị đặc trưng trong từng món ăn.
                    </p>
                </motion.div>

                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 md:gap-6"
                >
                    {/* Card lớn (span 2 hàng) */}
                    <motion.div
                        variants={itemVariants}
                        className="relative group col-span-2 md:col-span-1 md:row-span-2 rounded-xl md:rounded-3xl overflow-hidden cursor-pointer"
                    >
                        <img
                            src={stories[0].image}
                            alt={stories[0].title}
                            className="w-full h-full min-h-[180px] sm:min-h-[240px] md:min-h-[400px] object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 md:p-8">
                            <span className="text-[#c4a35a] text-[10px] sm:text-sm font-medium">Nổi Bật</span>
                            <h3 className="text-sm sm:text-xl md:text-2xl font-bold text-white mt-0.5 leading-tight">{stories[0].title}</h3>
                            <p className="text-gray-300 mt-0.5 text-[10px] sm:text-sm md:text-base hidden sm:block">{stories[0].subtitle}</p>
                        </div>
                    </motion.div>

                    {/* 2 Card nhỏ */}
                    {stories.slice(1, 3).map((story) => (
                        <motion.div
                            key={story.id}
                            variants={itemVariants}
                            className="relative group rounded-xl md:rounded-3xl overflow-hidden cursor-pointer h-[110px] sm:h-[180px] md:h-[250px]"
                        >
                            <img
                                src={story.image}
                                alt={story.title}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                            <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 md:p-6">
                                <h3 className="text-xs sm:text-base md:text-xl font-bold text-white leading-tight">{story.title}</h3>
                                <p className="text-gray-300 text-[10px] sm:text-xs md:text-sm mt-0.5 hidden sm:block">{story.subtitle}</p>
                            </div>
                        </motion.div>
                    ))}

                    {/* Card ngang lớn (span 2 cột ở desktop) */}
                    <motion.div
                        variants={itemVariants}
                        className="relative group rounded-xl md:rounded-3xl overflow-hidden cursor-pointer h-[110px] sm:h-[180px] md:h-[250px] col-span-2 lg:col-span-2"
                    >
                        <img
                            src={stories[3].image}
                            alt={stories[3].title}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 md:p-6">
                            <h3 className="text-xs sm:text-base md:text-xl font-bold text-white leading-tight">{stories[3].title}</h3>
                            <p className="text-gray-300 text-[10px] sm:text-xs md:text-sm mt-0.5 hidden sm:block">{stories[3].subtitle}</p>
                        </div>
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
};

export default FoodStories;
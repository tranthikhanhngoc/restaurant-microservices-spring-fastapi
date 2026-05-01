import React, { useState, useEffect, useRef } from 'react';
import { menuAPI } from '../services/menuAPI';
import { reviewAPI } from '../services/reviewAPI';
import ReviewModal from '../components/shop/review/ReviewModal';
import MenuSlider from '../components/shared/MenuSlider';
import { useCart } from '../context/CartContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, ShoppingCart, MessageSquarePlus, Star, Heart } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';
import { orderAPI } from '../services/orderAPI';

// --- COMPONENT CON: HIỆU ỨNG CUỘN ---
const SectionReveal = ({ children }) => {
    const [isVisible, setIsVisible] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                setIsVisible(entry.isIntersecting);
            },
            { threshold: 0.1 }
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        return () => {
            if (ref.current) observer.unobserve(ref.current);
        };
    }, []);

    return (
        <div
            ref={ref}
            className={`transition-all duration-500 ease-out transform ${isVisible
                ? 'opacity-100 translate-y-0 blur-none'
                : 'opacity-0 translate-y-12 blur-sm'
                }`}
        >
            {children}
        </div>
    );
};

// --- COMPONENT CHÍNH ---
const MenuPage = () => {
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedItem, setSelectedItem] = useState(null);
    const [showReview, setShowReview] = useState(false);
    const [highlightReviewId, setHighlightReviewId] = useState(null);
    const [ratingsMap, setRatingsMap] = useState({});
    const [toast, setToast] = useState(null);
    const { addItem, totalItems, loading: cartLoading } = useCart();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, isLoaded: userLoaded } = useUser();
    const [favoritesMap, setFavoritesMap] = useState({}); // { menuItemId: totalQuantity }

    // Thêm vào giỏ hàng
    const handleAddToCart = async (e, item) => {
        e.stopPropagation();
        const success = await addItem({ id: item.id, quantity: 1 });
        if (success) {
            setToast({ name: item.name, image: item.image || "https://placehold.co/200x200?text=Food" });
            setTimeout(() => setToast(null), 2500);
        }
    };

    // --- HÀM TÍNH TOÁN RATING ---
    const calculateRatingsMap = (allReviews) => {
        const mapping = {};
        allReviews.forEach(r => {
            const mid = r.menuItemId;
            if (!mid) return;
            if (!mapping[mid]) {
                mapping[mid] = { total: 0, count: 0 };
            }
            mapping[mid].total += (r.rating || 0);
            mapping[mid].count += 1;
        });

        const finalMap = {};
        Object.keys(mapping).forEach(mid => {
            finalMap[mid] = {
                avg: (mapping[mid].total / mapping[mid].count).toFixed(1),
                count: mapping[mid].count
            };
        });
        setRatingsMap(finalMap);
    };

    const fetchAllReviews = async () => {
        try {
            const data = await reviewAPI.getAll();
            const list = Array.isArray(data) ? data : (data?.data ?? []);
            calculateRatingsMap(list);
        } catch (error) {
            console.error("Error fetching reviews for ratings:", error);
        }
    };

    // --- TRONG COMPONENT MENU PAGE ---

    useEffect(() => {
        // Hàm gọi API (Tách riêng để dùng lại)
        const fetchMenuData = async (isBackground = false) => {
            // Chỉ hiện Loading nếu không phải là chạy ngầm (lần đầu tiên)
            if (!isBackground) setLoading(true);

            try {
                const data = await menuAPI.getAll('TẤT CẢ');

                // Cập nhật State
                setMenuItems(data);
                // Sau khi có menu, lấy thêm review để tính rating
                fetchAllReviews();
            } catch (error) {
                console.error("Error loading menu:", error);
            } finally {
                // Tắt Loading
                if (!isBackground) setLoading(false);
            }
        };

        // 1. Gọi ngay lập tức khi vào trang (Hiện Loading)
        fetchMenuData();

        // 2. Thiết lập chu kỳ tự động gọi lại sau mỗi 5 giây (Chạy ngầm - Không hiện Loading)
        const intervalId = setInterval(() => {
            fetchMenuData(true); // Tham số true để biết là đang chạy ngầm
        }, 5000); // 5000ms = 5 giây

        // 3. Dọn dẹp khi thoát trang (Tránh rò rỉ bộ nhớ)
        return () => clearInterval(intervalId);
    }, []);

    // --- FETCH FAVORITE ITEMS ---
    useEffect(() => {
        const fetchFavorites = async () => {
            if (userLoaded && user?.id) {
                try {
                    const response = await orderAPI.getFavoriteItems(user.id);
                    const data = response.data || [];
                    const map = {};
                    data.forEach(item => {
                        map[item.menuItemId] = item.totalQuantity;
                    });
                    setFavoritesMap(map);
                } catch (error) {
                    console.error("Error fetching favorite items:", error);
                }
            }
        };
        fetchFavorites();
    }, [user, userLoaded]);

    // Handle URL parameters (from notification click)
    useEffect(() => {
        const searchParams = new URLSearchParams(location.search);
        const menuItemId = searchParams.get('menuItemId');
        const reviewId = searchParams.get('reviewId');

        if (menuItemId && menuItems.length > 0) {
            const item = menuItems.find(m => m.id === menuItemId);
            if (item) {
                setSelectedItem(item);
                setShowReview(true);
                if (reviewId) {
                    setHighlightReviewId(reviewId);
                }
                // Clear URL parameters after handling
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }
    }, [location.search, menuItems]);

    const scrollToSection = (sectionId) => {
        const element = document.getElementById(sectionId);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    // --- HÀM MỚI: CẮT CHỮ (Chỉ lấy khoảng 10 từ) ---
    const truncateWords = (str, numWords) => {
        if (!str) return "";
        const words = str.split(" ");
        // Nếu số từ ít hơn giới hạn thì giữ nguyên, ngược lại cắt và thêm "..."
        if (words.length <= numWords) return str;
        return words.slice(0, numWords).join(" ") + "...";
    };

    const groupByCategory = (items) => {
        const groups = {};
        items.forEach(item => {
            // 1. Chuẩn hóa về chữ thường để so sánh cho dễ
            let key = item.category ? item.category.toLowerCase().trim() : 'other';

            // 2. Map từ các từ khóa (Việt/Anh) sang Tên hiển thị chuẩn (Display Name)
            if (key === 'khai vị' || key === 'starter') {
                key = 'STARTERS';
            }
            else if (key === 'món chính' || key === 'main course') {
                key = 'MAIN COURSES';
            }
            else if (key === 'tráng miệng' || key === 'dessert') {
                key = 'DESSERTS';
            }
            else if (key === 'cocktail') {
                key = 'COCKTAILS';
            }
            else if (key === 'pizza') {
                key = 'PIZZAS';
            }
            // Nếu không thuộc nhóm nào ở trên, nó sẽ giữ nguyên tên gốc (ví dụ: 'DRINKS')

            if (!groups[key]) groups[key] = [];
            groups[key].push(item);
        });
        return groups;
    };

    const groupedMenu = groupByCategory(menuItems);
    const sectionsToDisplay = ['STARTERS', 'MAIN COURSES', 'PIZZAS', 'DESSERTS', 'COCKTAILS'];

    const renderStars = (rating) => {
        const point = rating ? parseFloat(rating) : 0;
        return (
            <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                        key={i}
                        size={16}
                        className={`${i <= Math.round(point) ? 'text-orange-400 fill-orange-400' : 'text-gray-300'}`}
                    />
                ))}
            </div>
        );
    };

    const formatRating = (menuItemId, fallbackRating) => {
        const fromMap = ratingsMap[menuItemId];
        if (fromMap) return fromMap.avg;
        return fallbackRating ? parseFloat(fallbackRating).toFixed(1) : '0.0';
    };

    const getRatingCount = (menuItemId) => {
        return ratingsMap[menuItemId]?.count || 0;
    };

    if (loading) return (
        <div className="bg-white min-h-screen text-orange-500 flex items-center justify-center font-serif text-2xl italic">
            Loading...
        </div>
    );

    return (
        <div className="font-sans text-gray-700 bg-white min-h-screen pb-20 relative selection:bg-orange-100 selection:text-orange-800">

            {/* --- MODAL (POPUP) CHI TIẾT MÓN --- */}
            {selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-md transition-opacity duration-300" 
                        onClick={() => { setSelectedItem(null); setShowReview(false); }}
                    />
                    
                    {/* Modal Container */}
                    <div className="relative w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-fadeIn">
                        {/* Close Button */}
                        <button
                            onClick={() => { setSelectedItem(null); setShowReview(false); }}
                            className="absolute top-6 right-6 z-10 bg-white/95 hover:bg-red-50 text-gray-700 hover:text-red-600 rounded-full p-3 transition-all duration-300 shadow-lg hover:shadow-xl"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:h-[650px]">
                            {/* Left: Image Section */}
                            <div className="relative h-80 md:h-full bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden group">
                                <img
                                    src={selectedItem.image || "https://placehold.co/600x600?text=No+Image"}
                                    alt={selectedItem.name}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                                    onError={(e) => e.target.src = "https://placehold.co/600x600?text=Error"}
                                />
                                {/* Overlay Gradient */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent"></div>
                                
                                {/* Status Badges */}
                                <div className="absolute top-6 left-6 flex flex-col gap-2">
                                    <span className="inline-block bg-orange-500 text-white px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg">
                                        {selectedItem.category}
                                    </span>
                                    {favoritesMap[selectedItem.id] >= 0 && (
                                        <span className="inline-block bg-white/90 backdrop-blur-sm text-orange-600 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-tighter shadow-md border border-orange-100">
                                            🌟 Bạn đã đặt món này {favoritesMap[selectedItem.id]} lần
                                        </span>
                                    )}
                                </div>

                                {/* Rating Badge */}
                                <div className="absolute bottom-6 left-6 bg-white/95 backdrop-blur-md rounded-full px-5 py-3 shadow-lg">
                                    <div className="flex items-center gap-2">
                                        <div className="flex gap-0.5">{renderStars(formatRating(selectedItem.id, selectedItem.rating))}</div>
                                        <span className="text-xs font-bold text-gray-700 ml-2">
                                            {formatRating(selectedItem.id, selectedItem.rating)}
                                            <span className="text-gray-400 font-normal ml-1">({getRatingCount(selectedItem.id)})</span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Content Section */}
                            <div className="p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
                                {/* Title Section */}
                                <div className="mb-8">
                                    <h2 className="text-4xl md:text-5xl font-serif font-bold text-gray-900 mb-4 leading-tight">
                                        {selectedItem.name}
                                    </h2>
                                    <div className="w-16 h-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full"></div>
                                </div>

                                {/* Description */}
                                <div className="mb-8">
                                    <p className="text-gray-600 leading-8 font-light text-base">
                                        {selectedItem.description}
                                    </p>
                                </div>

                                {/* Rating & Price Section */}
                                <div className="grid grid-cols-2 gap-4 mb-8">
                                    {/* Rating Info */}
                                    <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-5 border border-orange-100">
                                        <p className="text-gray-600 text-xs font-semibold uppercase tracking-widest mb-3">Xếp hạng</p>
                                        <div className="flex items-baseline gap-2 mb-2">
                                            <div className="flex gap-0.5">{renderStars(formatRating(selectedItem.id, selectedItem.rating))}</div>
                                            <span className="text-2xl font-bold text-orange-600">{formatRating(selectedItem.id, selectedItem.rating)}</span>
                                        </div>
                                        <p className="text-xs text-gray-500">Từ {getRatingCount(selectedItem.id)} đánh giá</p>
                                    </div>
                                    
                                    {/* Price Info */}
                                    <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-5 border border-orange-100">
                                        <p className="text-gray-600 text-xs font-semibold uppercase tracking-widest mb-3">Giá tiền</p>
                                        <div className="text-3xl font-serif font-bold text-orange-600">
                                            {selectedItem.price?.toLocaleString?.() ?? selectedItem.price}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">VND</p>
                                    </div>
                                </div>

                                {/* Buttons Section */}
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <button
                                        onClick={(e) => { handleAddToCart(e, selectedItem); setSelectedItem(null); }}
                                        disabled={cartLoading}
                                        className="flex-1 flex items-center justify-center gap-3 bg-gradient-to-r from-gray-900 to-gray-800 hover:from-orange-600 hover:to-orange-700 text-white py-4 px-8 font-bold uppercase tracking-widest text-sm rounded-xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 disabled:opacity-50 group"
                                    >
                                        <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" /> 
                                        <span>Thêm vào giỏ</span>
                                    </button>
                                    <button
                                        onClick={() => setShowReview(true)}
                                        className="flex-1 flex items-center justify-center gap-3 border-3 border-orange-500 text-orange-600 hover:bg-orange-500 hover:text-white py-4 px-8 font-bold uppercase tracking-widest text-sm rounded-xl transition-all duration-300 hover:shadow-xl hover:scale-105 active:scale-95"
                                    >
                                        <MessageSquarePlus className="w-5 h-5" />
                                        <span>Xem đánh giá</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL REVIEW --- */}
            {showReview && selectedItem && (
                <ReviewModal
                    menuItemId={selectedItem.id}
                    highlightReviewId={highlightReviewId}
                    onClose={() => {
                        setShowReview(false);
                        setHighlightReviewId(null);
                    }}
                />
            )}

            {/* --- SLIDER BANNER --- */}
            <MenuSlider onScrollToSection={scrollToSection} height="360px" />

            <div className="container mx-auto px-4 sm:px-6 md:px-12 py-10 md:py-20">
                <div className="text-center mb-10 md:mb-20">
                    <span className="text-orange-500 font-bold tracking-[0.2em] uppercase text-[10px] border-b border-orange-200 pb-1">Awaken Your Senses</span>
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif mt-4 md:mt-6 text-gray-800 leading-tight">Refined Culinary <br /> <span className="italic text-orange-400">Artistry</span></h2>
                </div>

                {/* --- 4 CARDS --- */}
                <SectionReveal>
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 mb-12 md:mb-28">
                        {[
                            { title: 'Desserts', targetId: 'DESSERTS', img: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=400&q=80' },
                            { title: 'Starters', targetId: 'STARTERS', img: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80' },
                            { title: 'Main Courses', targetId: 'MAIN COURSES', img: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=400&q=80' },
                            { title: 'Cocktails', targetId: 'COCKTAILS', img: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=400&q=80' }
                        ].map((card, idx) => (
                            <div
                                key={idx}
                                onClick={() => scrollToSection(card.targetId)}
                                className="relative h-40 sm:h-48 md:h-72 rounded-sm overflow-hidden group cursor-pointer shadow-md hover:shadow-xl transition-all duration-500"
                            >
                                <img src={card.img} alt={card.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent group-hover:from-orange-900/70 transition-colors"></div>
                                <div className="absolute bottom-3 md:bottom-6 left-0 w-full text-center">
                                    <h3 className="text-white text-base sm:text-lg md:text-2xl font-serif italic mb-1 md:mb-2 tracking-wide">{card.title}</h3>
                                    <span className="text-orange-300 text-xs sm:text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300">View Menu ↓</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionReveal>

                {/* --- MÓN ĂN YÊU THÍCH (Chỉ hiện nếu có dữ liệu) --- */}
                {Object.keys(favoritesMap).length > 0 && (
                    <SectionReveal>
                        <div className="mb-24 px-2 sm:px-0">
                            <div className="flex items-center gap-3 mb-8">
                                <div className="p-3 bg-orange-100 text-orange-600 rounded-2xl shadow-sm border border-orange-200/50">
                                    <Heart className="w-6 h-6 fill-current animate-pulse" />
                                </div>
                                <div>
                                    <h3 className="text-2xl sm:text-3xl font-serif font-bold text-gray-800">Món ăn yêu thích của bạn</h3>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold mt-1">Dựa trên lịch sử gọi món tinh hoa của riêng bạn</p>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {menuItems
                                    .filter(item => favoritesMap[item.id] !== undefined)
                                    .sort((a, b) => (favoritesMap[b.id] || 0) - (favoritesMap[a.id] || 0))
                                    .slice(0, 3)
                                    .map(item => (
                                        <div 
                                            key={`fav-${item.id}`}
                                            onClick={() => setSelectedItem(item)}
                                            className="group relative bg-white rounded-[2rem] p-5 shadow-sm hover:shadow-2xl transition-all duration-500 border border-gray-100 cursor-pointer overflow-hidden active:scale-95"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-orange-50/0 via-transparent to-orange-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                                            {/* Ribbon Số lần đặt */}
                                            <div className="absolute top-4 right-4 z-10 bg-orange-600 text-white px-4 py-2 rounded-2xl text-[9px] font-black shadow-xl uppercase tracking-widest border border-orange-400/50">
                                                {favoritesMap[item.id]} lượt gọi
                                            </div>

                                            <div className="flex gap-5 items-center relative z-10">
                                                <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 shadow-lg border border-white group-hover:scale-110 transition-transform duration-700 ease-out">
                                                    <img 
                                                        src={item.image || "https://placehold.co/200x200?text=Fav"} 
                                                        alt={item.name} 
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-gray-900 font-serif font-bold text-lg mb-2 truncate group-hover:text-orange-600 transition-colors">
                                                        {item.name}
                                                    </h4>
                                                    <div className="flex items-center gap-1.5 mb-3">
                                                        {renderStars(formatRating(item.id, item.rating))}
                                                        <span className="text-[10px] text-gray-400 font-bold">({getRatingCount(item.id)})</span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <p className="text-orange-600 font-black text-base">
                                                            {item.price?.toLocaleString()} <span className="text-[8px] font-normal opacity-70 italic tracking-normal uppercase">VND</span>
                                                        </p>
                                                        <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-x-4 group-hover:translate-x-0">
                                                            <Plus className="w-4 h-4" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    </SectionReveal>
                )}

                {/* --- DANH SÁCH MÓN ĂN --- */}
                <div className="space-y-16 md:space-y-36">
                    {sectionsToDisplay.map((sectionName, index) => {
                        const items = groupedMenu[sectionName] || [];
                        if (items.length === 0) return null;
                        const isImageLeft = index % 2 === 0;
                        const categoryImage = items[0].image || "https://placehold.co/600x600?text=No+Image";

                        return (
                            <SectionReveal key={sectionName}>
                                <div id={sectionName} className={`flex flex-col lg:flex-row items-center gap-8 md:gap-16 ${isImageLeft ? '' : 'lg:flex-row-reverse'} scroll-mt-24`}>
                                    <div className="w-full lg:w-5/12 flex justify-center">
                                        <div className="relative w-60 h-60 sm:w-72 sm:h-72 md:w-[400px] md:h-[400px]">
                                            <div className="absolute inset-0 border border-orange-200 rounded-full rotate-6 transform transition-transform duration-700 hover:rotate-12"></div>
                                            <div className="absolute inset-0 rounded-full overflow-hidden shadow-2xl bg-gray-100">
                                                <img
                                                    src={categoryImage}
                                                    alt={sectionName}
                                                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                                                    onError={(e) => e.target.src = "https://placehold.co/600x600?text=Image+Error"}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="w-full lg:w-7/12 px-2 sm:px-0">
                                        <h3 className="text-2xl sm:text-3xl md:text-4xl font-serif font-medium mb-6 md:mb-10 text-gray-900 relative inline-block">
                                            <span className="relative z-10 italic">{sectionName}</span>
                                            <span className="absolute bottom-1 left-0 w-full h-3 bg-orange-100/60 -z-0"></span>
                                        </h3>

                                        <div className="space-y-6 md:space-y-10">
                                            {items.map((item) => (
                                                <div key={item.id} onClick={() => setSelectedItem(item)} className="group cursor-pointer p-4 -mx-4 rounded-2xl hover:bg-orange-50/50 transition-all duration-300 flex gap-4 items-start">
                                                    {/* Thumbnail nhỏ */}
                                                    <div className="w-20 h-20 rounded-xl overflow-hidden shadow-md shrink-0 border border-orange-100 group-hover:scale-110 transition-transform duration-500">
                                                        <img 
                                                            src={item.image || "https://placehold.co/200x200?text=No+Image"} 
                                                            alt={item.name} 
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => e.target.src = "https://placehold.co/200x200?text=Error"}
                                                        />
                                                    </div>

                                                    <div className="flex-1">
                                                        <div className="flex justify-between items-baseline mb-2 border-b border-gray-100 pb-2 group-hover:border-orange-200 transition-colors">
                                                            <h4 className="text-base sm:text-lg md:text-xl font-bold text-gray-800 group-hover:text-orange-600 transition-colors font-serif tracking-wide">
                                                                {item.name}
                                                            </h4>
                                                            <div className="text-sm md:text-lg font-bold text-orange-500 font-sans shrink-0 ml-2">
                                                                {item.price?.toLocaleString()} <span className="text-xs font-normal opacity-70">VND</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2 mb-2">
                                                            {renderStars(formatRating(item.id, item.rating))}
                                                            <span className="text-[10px] text-gray-400 font-bold">({getRatingCount(item.id)})</span>
                                                        </div>
                                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                                                            <p className="text-gray-500 text-sm font-light leading-relaxed sm:w-10/12 italic">
                                                                {truncateWords(item.description, 15)}
                                                            </p>
                                                            <button
                                                                onClick={(e) => handleAddToCart(e, item)}
                                                                disabled={cartLoading}
                                                                className="self-start sm:self-auto flex items-center gap-1.5 bg-gray-900 group-hover:bg-orange-500 text-white text-[10px] font-bold py-2 px-5 rounded-full transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 active:scale-95 disabled:opacity-50 whitespace-nowrap uppercase tracking-widest"
                                                            >
                                                                <Plus className="w-3 h-3" /> Thêm
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </SectionReveal>
                        );
                    })}
                </div>
            </div>

            <div className="text-center mt-32 border-t border-gray-100 pt-10 pb-10">
                <p className="font-serif italic text-gray-400 text-lg">"Good food is the foundation of genuine happiness."</p>
                <p className="text-gray-300 text-xs mt-4 uppercase tracking-widest">© 2024 La Carte Menu</p>
            </div>

            {/* Floating Cart Badge - đặt trên 2 nút chat */}
            {totalItems > 0 && (
                <button
                    onClick={() => navigate('/cart')}
                    className="fixed bottom-36 right-6 z-50 bg-orange-500 hover:bg-orange-600 text-white rounded-full p-4 shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 flex items-center gap-3 group"
                >
                    <ShoppingCart className="w-6 h-6" />
                    <span className="font-bold text-sm hidden group-hover:block">Đặt hàng</span>
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                        {totalItems}
                    </span>
                </button>
            )}

            {/* Toast Notification */}
            {toast && (
                <div className="fixed top-24 right-8 z-50 bg-white shadow-2xl rounded-xl p-4 flex items-center gap-3 border border-orange-100 max-w-sm">
                    {toast.image && (
                        <img src={toast.image} alt="" className="w-12 h-12 rounded-lg object-cover" />
                    )}
                    <div>
                        <p className="text-green-600 font-bold text-sm">✓ Đã thêm vào giỏ!</p>
                        <p className="text-gray-600 text-xs truncate max-w-[200px]">{toast.name}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MenuPage;
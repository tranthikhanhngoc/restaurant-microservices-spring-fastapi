import React from 'react';
import { Star, MapPin } from 'lucide-react';

const AreaCard = ({ area, tables, onClick, isActive, className = '' }) => {
    // 1. Tính toán thống kê bàn theo trạng thái (đã lọc sẵn theo areaId từ parent)
    const totalTables = tables.length;
    const availableTables = tables.filter(t => t.status === 'available').length;
    const reservedTables = tables.filter(t => t.status === 'reserved').length;
    const occupiedTables = tables.filter(t => t.status === 'occupied').length;

    // 2. Xác định text trạng thái ưu tiên (reserved > available > occupied)
    const getStatusText = () => {
        if (reservedTables > 0) return `${reservedTables} ĐÃ ĐẶT TRƯỚC`;
        if (availableTables > 0) return `${availableTables} BÀN TRỐNG`;
        if (occupiedTables > 0) return `${occupiedTables} ĐANG DÙNG`;
        return 'KHÔNG CÓ BÀN';
    };

    // Default placeholder images for areas without images
    const defaultImages = [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=400&fit=crop', // Restaurant interior
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&h=400&fit=crop', // Dining area
        'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=800&h=400&fit=crop', // Restaurant tables
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&h=400&fit=crop', // Fine dining
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&h=400&fit=crop', // Restaurant view
    ];

    // Get a consistent placeholder image based on area id or index
    const getPlaceholderImage = () => {
        const index = area.id ? area.id.charCodeAt(area.id.length - 1) % defaultImages.length : 0;
        return defaultImages[index];
    };

    const backgroundImage = area.imageUrl || getPlaceholderImage();

    return (
        // 3. Card chính - clickable, hover scale + shadow, chiều cao cố định
        <div
            onClick={onClick}
            className={`relative rounded-2xl overflow-hidden cursor-pointer hover:shadow-2xl group transition-all duration-300 ${
                isActive ? 'ring-4 ring-admin-primary-400 shadow-lg shadow-admin-primary-200' : ''
            } ${className || 'h-40'}`}
        >
            {/* 4. Layer nền ảnh - zoom nhẹ khi hover */}
            <div
                className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-110"
                style={{
                    backgroundImage: `url(${backgroundImage})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                }}
            />

            {/* 5. Overlay gradient nhẹ - chỉ che phần chữ bên dưới */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent group-hover:from-black/60 group-hover:via-black/30 transition-all duration-500"></div>

            {/* Active indicator badge */}
            {isActive && (
                <div className="absolute top-3 right-3 z-10">
                    <div className="bg-admin-primary-500 text-white px-3 py-1 rounded-lg text-xs font-bold shadow-lg">
                        ĐANG CHỌN
                    </div>
                </div>
            )}

            {/* 6. Badge góc trên trái (nếu có) - ví dụ: VIP, New, Hot */}
            {area.badge && (
                <div className="absolute top-3 left-3 z-10">
                    <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg flex items-center gap-1.5">
                        {area.isVIP && <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />}
                        <span className="text-xs font-semibold text-white">{area.badge}</span>
                    </div>
                </div>
            )}

            {/* 7. Logo VIP mờ ở giữa (chỉ hiển thị khi là khu VIP) */}
            {area.isVIP && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-0 opacity-20 group-hover:opacity-30 transition-opacity">
                    <div className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center">
                        <span className="text-white font-bold text-lg tracking-widest">VIP</span>
                    </div>
                </div>
            )}

            {/* 8. Nội dung chính - nằm dưới cùng, luôn hiển thị */}
            <div className="relative z-10 p-5 h-full flex flex-col justify-end">
                <div className="space-y-2">
                    {/* Tên khu vực - đổi màu cyan khi hover */}
                    <h3 className="text-xl font-bold text-white drop-shadow-lg group-hover:text-admin-primary-300 transition-colors">
                        {area.name}
                    </h3>

                    {/* Thống kê bàn + trạng thái ưu tiên */}
                    <div className="flex items-center gap-2 text-white/90">
                        <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-admin-primary-400"></div>
                            <span className="text-sm font-semibold">{totalTables} BÀN</span>
                        </div>
                        <span className="text-white/50">-</span>
                        <span className="text-xs font-medium">{getStatusText()}</span>
                    </div>
                </div>

                {/* 9. Icon MapPin góc dưới phải - chỉ hiện khi hover */}
                <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MapPin className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
        </div>
    );
};

export default AreaCard;
import React from 'react';
import { Star, MapPin } from 'lucide-react';

// AreaCard for Receptionist with fuchsia theme
const AreaCard = ({ area, tables, onClick, isActive, className = '' }) => {
    // Calculate table stats
    const totalTables = tables.length;
    const availableTables = tables.filter(t => t.status === 'available').length;
    const reservedTables = tables.filter(t => t.status === 'reserved').length;
    const occupiedTables = tables.filter(t => t.status === 'occupied').length;

    const getStatusText = () => {
        if (reservedTables > 0) return `${reservedTables} ĐÃ ĐẶT TRƯỚC`;
        if (availableTables > 0) return `${availableTables} BÀN TRỐNG`;
        if (occupiedTables > 0) return `${occupiedTables} ĐANG DÙNG`;
        return 'KHÔNG CÓ BÀN';
    };

    // Default placeholder images for areas without images
    const defaultImages = [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=400&fit=crop',
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&h=400&fit=crop',
        'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=800&h=400&fit=crop',
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&h=400&fit=crop',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&h=400&fit=crop',
    ];

    const getPlaceholderImage = () => {
        const index = area.id ? area.id.charCodeAt(area.id.length - 1) % defaultImages.length : 0;
        return defaultImages[index];
    };

    const backgroundImage = area.imageUrl || getPlaceholderImage();

    return (
        <div
            onClick={onClick}
            className={`relative rounded-2xl overflow-hidden cursor-pointer hover:shadow-2xl group transition-all duration-300 ${
                isActive ? 'ring-4 ring-admin-primary-400 shadow-lg shadow-admin-primary-200' : ''
            } ${className || 'h-40'}`}
        >
            {/* Background image */}
            <div
                className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-110"
                style={{
                    backgroundImage: `url(${backgroundImage})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                }}
            />

            {/* Overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent group-hover:from-black/60 group-hover:via-black/30 transition-all duration-500"></div>

            {/* Active indicator badge */}
            {isActive && (
                <div className="absolute top-3 right-3 z-10">
                    <div className="bg-admin-primary-500 text-white px-3 py-1 rounded-lg text-xs font-bold shadow-lg">
                        ĐANG CHỌN
                    </div>
                </div>
            )}

            {/* VIP badge */}
            {area.badge && (
                <div className="absolute top-3 left-3 z-10">
                    <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg flex items-center gap-1.5">
                        {area.isVIP && <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />}
                        <span className="text-xs font-semibold text-white">{area.badge}</span>
                    </div>
                </div>
            )}

            {/* Content */}
            <div className="relative z-10 p-5 h-full flex flex-col justify-end">
                <div className="space-y-2">
                    <h3 className="text-xl font-bold text-white drop-shadow-lg group-hover:text-admin-primary-300 transition-colors">
                        {area.name}
                    </h3>

                    <div className="flex items-center gap-2 text-white/90">
                        <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-admin-primary-400"></div>
                            <span className="text-sm font-semibold">{totalTables} BÀN</span>
                        </div>
                        <span className="text-white/50">-</span>
                        <span className="text-xs font-medium">{getStatusText()}</span>
                    </div>
                </div>

                {/* MapPin icon on hover */}
                <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MapPin className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
        </div>
    );
};

export default AreaCard;

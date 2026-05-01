import React, { useState, useEffect } from 'react';
import { Loader2, MapPin, Check } from 'lucide-react';
import tableAPI from '../../../../../services/tableAPI';

// Component AreaSelector - Chọn khu vực để xem sơ đồ bàn
const AreaSelector = ({ selectedAreaId, onAreaSelect }) => {
    const [areas, setAreas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch areas khi component mount
    useEffect(() => {
        const fetchAreas = async () => {
            try {
                const data = await tableAPI.areas.getAll();
                // API trả về mảng trực tiếp
                const areasArray = Array.isArray(data) ? data : [];
                // Transform data nếu cần
                const transformedAreas = areasArray.map(area =>
                    tableAPI.transformArea(area)
                );
                setAreas(transformedAreas);

                // Tự động chọn khu vực đầu tiên nếu chưa có selection
                if (!selectedAreaId && transformedAreas.length > 0) {
                    onAreaSelect(transformedAreas[0]);
                }
            } catch (err) {
                console.error('Error fetching areas:', err);
                setError('Không thể tải danh sách khu vực');
            } finally {
                setLoading(false);
            }
        };

        fetchAreas();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-4">
                <Loader2 className="w-6 h-6 text-admin-primary-500 animate-spin" />
                <span className="ml-2 text-gray-500">Đang tải khu vực...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-4 text-red-500">
                <p>{error}</p>
            </div>
        );
    }

    return (
        <div className="mb-6">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-admin-primary-500" />
                <h3 className="font-semibold text-gray-700">Chọn khu vực</h3>
            </div>

            {/* Area Cards - Scrollable horizontal */}
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                {areas.map(area => (
                    <div
                        key={area.id}
                        onClick={() => onAreaSelect(area)}
                        className={`
                            relative w-52 h-36 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer
                            transition-all duration-300 group
                            ${selectedAreaId === area.id
                                ? 'ring-4 ring-admin-primary-400 ring-offset-2 scale-[1.02]'
                                : 'hover:ring-2 hover:ring-admin-primary-200'
                            }
                        `}
                    >
                        {/* Background Image */}
                        <img
                            src={area.imageUrl || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=300&fit=crop'}
                            alt={area.name}
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />

                        {/* Overlay gradient */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                        {/* Selected indicator */}
                        {selectedAreaId === area.id && (
                            <div className="absolute top-2 right-2 w-6 h-6 bg-admin-primary-500 rounded-full flex items-center justify-center">
                                <Check className="w-4 h-4 text-white" strokeWidth={3} />
                            </div>
                        )}

                        {/* VIP Badge */}
                        {area.isVip && (
                            <div className="absolute top-2 left-2 px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-amber-500 rounded text-xs font-bold text-white shadow-lg">
                                VIP
                            </div>
                        )}

                        {/* Content */}
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                            <h4 className="font-bold text-white text-lg mb-1">
                                {area.name}
                            </h4>
                            <div className="flex items-center gap-3 text-white/80 text-sm">
                                <span>{area.totalTables || 0} bàn</span>
                                <span>•</span>
                                <span className="text-emerald-300">{area.availableTables || 0} trống</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AreaSelector;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { areasAPI, tablesAPI, transformArea, transformTable } from '../../../../../services/tableAPI';
import { MapPin, Loader2, ArrowRight } from 'lucide-react';

const AreaCards = () => {
    const navigate = useNavigate();
    const [areas, setAreas] = useState([]);
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [areasData, tablesData] = await Promise.all([
                    areasAPI.getAll(),
                    tablesAPI.getAll(),
                ]);
                console.log("📸 Raw areas data:", areasData);           // ← Thêm dòng này
                console.log("📸 Transformed areas:", areasData.map(transformArea));
                const transformedAreas = areasData.map(area => ({
                    ...transformArea(area),
                    image: area.imageUrl || null,   // ← Fix quan trọng
                }));
                const transformedTables = tablesData.map(t => transformTable(t, transformedAreas));
                setAreas(transformedAreas);
                setTables(transformedTables);
            } catch (err) {
                console.error('AreaCards fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleClick = (areaId) => {
        navigate('/receptionist/tablemap', { state: { activeAreaId: areaId } });
    };

    if (loading) {
        return (
            <div className="flex items-center gap-2 p-4 text-gray-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang tải khu vực...
            </div>
        );
    }

    if (areas.length === 0) {
        return (
            <p className="text-sm text-gray-400 p-4">Chưa có khu vực nào.</p>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-admin-primary-500" />
                    <h2 className="text-base font-bold text-gray-800">Các khu vực</h2>
                </div>
                <button
                    onClick={() => navigate('/receptionist/tablemap')}
                    className="flex items-center gap-1 text-xs font-semibold text-admin-primary-600 hover:text-admin-primary-700 transition-colors"
                >
                    Xem toàn bộ <ArrowRight className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Cards */}
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                {areas.map((area) => {
                    const areaTables = tables.filter(t => t.areaId === area.id);
                    const available = areaTables.filter(t => t.status === 'available').length;
                    const occupied = areaTables.filter(t => t.status === 'occupied').length;
                    const total = areaTables.length;

                    return (
                        <div
                            key={area.id}
                            onClick={() => handleClick(area.id)}
                            className="relative w-48 h-32 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer group"
                        >
                            {/* Background image */}
                            {area.image ? (
                                <img
                                    src={area.image}
                                    alt={area.name}
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                />
                            ) : (
                                <div className="absolute inset-0 bg-gradient-to-br from-admin-primary-400 to-admin-primary-600" />
                            )}

                            {/* Gradient overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                            {/* Hover overlay with arrow */}
                            <div className="absolute inset-0 bg-admin-primary-600/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="bg-white/90 text-admin-primary-700 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                                    Xem bàn <ArrowRight className="w-3 h-3" />
                                </span>
                            </div>

                            {/* VIP badge */}
                            {area.isVip && (
                                <div className="absolute top-2 left-2 px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-amber-500 rounded text-xs font-bold text-white shadow-lg">
                                    VIP
                                </div>
                            )}

                            {/* Occupied indicator dot */}
                            {occupied > 0 && (
                                <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                            )}

                            {/* Content */}
                            <div className="absolute bottom-0 left-0 right-0 p-3">
                                <h4 className="font-semibold text-white text-sm mb-0.5 truncate">{area.name}</h4>
                                <p className="text-[11px] text-white/80">
                                    {total} bàn • <span className="text-green-300 font-medium">{available} trống</span>
                                    {occupied > 0 && <span className="text-red-300 font-medium"> • {occupied} đang dùng</span>}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AreaCards;

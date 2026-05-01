import React, { useState, useEffect } from 'react';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import TableCard from './TableCard';
import tableAPI from '../../../../../services/tableAPI';

// Component TableGrid - Hiển thị lưới bàn theo khu vực
const TableGrid = ({ areaId, areaName }) => {
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Fetch tables khi areaId thay đổi
    useEffect(() => {
        if (!areaId) return;

        const fetchTables = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await tableAPI.tables.getByArea(areaId);
                // API trả về mảng trực tiếp
                const tablesArray = Array.isArray(data) ? data : [];
                // Transform data nếu cần
                const transformedTables = tablesArray.map(table =>
                    tableAPI.transformTable(table)
                );
                setTables(transformedTables);
            } catch (err) {
                console.error('Error fetching tables:', err);
                setError('Không thể tải danh sách bàn. Vui lòng thử lại.');
            } finally {
                setLoading(false);
            }
        };

        fetchTables();
    }, [areaId]);

    // Xử lý click vào bàn
    const handleTableClick = (table) => {
        console.log('Table clicked:', table);
        // TODO: Mở modal chi tiết hoặc thay đổi trạng thái
    };

    // Refresh data
    const handleRefresh = () => {
        if (areaId) {
            setTables([]);
            // Trigger useEffect lại bằng cách set state
            const fetchTables = async () => {
                setLoading(true);
                setError(null);
                try {
                    const data = await tableAPI.tables.getByArea(areaId);
                    const tablesArray = Array.isArray(data) ? data : [];
                    const transformedTables = tablesArray.map(table =>
                        tableAPI.transformTable(table)
                    );
                    setTables(transformedTables);
                } catch (err) {
                    setError('Không thể tải danh sách bàn. Vui lòng thử lại.');
                } finally {
                    setLoading(false);
                }
            };
            fetchTables();
        }
    };

    // Nếu chưa chọn khu vực
    if (!areaId) {
        return (
            <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 flex flex-col items-center justify-center text-gray-400">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <span className="text-3xl">📍</span>
                </div>
                <p className="text-lg font-medium">Chọn một khu vực để xem sơ đồ bàn</p>
            </div>
        );
    }

    // Loading state
    if (loading) {
        return (
            <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 flex flex-col items-center justify-center">
                <Loader2 className="w-10 h-10 text-admin-primary-500 animate-spin mb-4" />
                <p className="text-gray-500">Đang tải sơ đồ bàn...</p>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="bg-white rounded-2xl p-12 shadow-sm border border-red-100 flex flex-col items-center justify-center">
                <AlertCircle className="w-10 h-10 text-red-400 mb-4" />
                <p className="text-red-500 mb-4">{error}</p>
                <button
                    onClick={handleRefresh}
                    className="px-4 py-2 bg-admin-primary-500 text-white rounded-lg hover:bg-admin-primary-600 transition-colors flex items-center gap-2"
                >
                    <RefreshCw className="w-4 h-4" />
                    Thử lại
                </button>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">{areaName}</h2>
                    <p className="text-sm text-gray-500">{tables.length} bàn</p>
                </div>

                <button
                    onClick={handleRefresh}
                    className="p-2 text-gray-400 hover:text-admin-primary-500 hover:bg-admin-primary-50 rounded-lg transition-colors"
                    title="Làm mới"
                >
                    <RefreshCw className="w-5 h-5" />
                </button>
            </div>

            {/* Status Legend */}
            <div className="flex flex-wrap gap-4 mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gradient-to-br from-emerald-400 to-green-500" />
                    <span className="text-sm text-gray-600">Trống</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gradient-to-br from-rose-400 to-red-500" />
                    <span className="text-sm text-gray-600">Đang dùng</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500" />
                    <span className="text-sm text-gray-600">Đã đặt</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gradient-to-br from-gray-400 to-gray-500" />
                    <span className="text-sm text-gray-600">Đang dọn</span>
                </div>
            </div>

            {/* Tables Grid */}
            {tables.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                    <p>Chưa có bàn nào trong khu vực này</p>
                </div>
            ) : (
                <div className="flex flex-wrap gap-4">
                    {tables.map(table => (
                        <TableCard
                            key={table.id}
                            table={table}
                            onClick={handleTableClick}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default TableGrid;

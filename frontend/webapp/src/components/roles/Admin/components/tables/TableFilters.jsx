import React from 'react';

const TableFilters = ({ activeFilter, onFilterChange, stats }) => {
    // 1. Danh sách các bộ lọc (filter) cố định
    // Mỗi filter có: id, nhãn hiển thị, số lượng (từ stats), màu chủ đạo
    const filters = [
        {
            id: 'all',
            label: 'Tất cả',
            count: stats.totalTables,
            color: 'gray'
        },
        {
            id: 'occupied',
            label: 'Đang sử dụng',
            count: stats.inUse,
            color: 'red'
        },
        {
            id: 'available',
            label: 'Bàn trống',
            count: stats.available,
            color: 'green'
        },
        {
            id: 'vip',
            label: 'VIP',
            count: stats.vipTables,
            color: 'purple'
        }
    ];

    // 2. Hàm sinh class động cho button theo trạng thái active & màu
    const getButtonStyles = (filter) => {
        const isActive = activeFilter === filter.id;

        const colorStyles = {
            gray: isActive
                ? 'bg-gray-600 text-white border-gray-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300',
            red: isActive
                ? 'bg-red-500 text-white border-red-500'
                : 'bg-white text-red-500 border-red-200 hover:border-red-300',
            green: isActive
                ? 'bg-emerald-500 text-white border-emerald-500'
                : 'bg-white text-emerald-500 border-emerald-200 hover:border-emerald-300',
            purple: isActive
                ? 'bg-purple-500 text-white border-purple-500'
                : 'bg-white text-purple-500 border-purple-200 hover:border-purple-300'
        };

        return colorStyles[filter.color];
    };

    return (
        // 3. Container filters - flex wrap, khoảng cách đều
        <div className="flex flex-wrap gap-3">
            {filters.map((filter) => (
                // 4. Mỗi nút filter
                <button
                    key={filter.id}
                    onClick={() => onFilterChange(filter.id)}
                    className={`px-5 py-2.5 rounded-xl border-2 font-medium transition-all duration-200 flex items-center gap-2 ${getButtonStyles(filter)}`}
                >
                    {/* Nhãn filter */}
                    <span>{filter.label}</span>

                    {/* Badge số lượng - nền trắng khi active, xám khi không */}
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${activeFilter === filter.id
                        ? 'bg-white/20'
                        : 'bg-gray-100'
                    }`}>
                        {filter.count}
                    </span>
                </button>
            ))}
        </div>
    );
};

export default TableFilters;
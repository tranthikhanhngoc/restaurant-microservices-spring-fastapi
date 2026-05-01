import React from 'react';
import { Users, QrCode, Printer, Table, Armchair } from 'lucide-react';

const TableCard = ({ table, onEdit, onReserve, navigate, tableTypes = [] }) => {
    // 1. Cấu hình giao diện theo trạng thái bàn (available / occupied / reserved / cleaning)
    const statusConfig = {
        available: {
            label: 'SẴN SÀNG',
            subtitle: 'CẬP NHẬT TRƯỚC',    // có thể thay bằng thời gian thật
            bgColor: 'bg-admin-primary-50',
            textColor: 'text-admin-primary-600',
            iconBg: 'bg-admin-primary-100',
            iconColor: 'text-admin-primary-600'
        },
        occupied: {
            label: 'ĐANG CÓ KHÁCH',
            subtitle: '45 TRƯỚC',
            bgColor: 'bg-red-50',
            textColor: 'text-red-600',
            iconBg: 'bg-red-100',
            iconColor: 'text-red-600'
        },
        reserved: {
            label: 'ĐÃ ĐẶT TRƯỚC',
            subtitle: 'LÚC 19:30',
            bgColor: 'bg-orange-50',
            textColor: 'text-orange-600',
            iconBg: 'bg-orange-100',
            iconColor: 'text-orange-600'
        },
        cleaning: {
            label: 'ĐANG DỌN',
            subtitle: '10 TRƯỚC',
            bgColor: 'bg-gray-50',
            textColor: 'text-gray-600',
            iconBg: 'bg-gray-100',
            iconColor: 'text-gray-600'
        }
    };

    const status = statusConfig[table.status] || statusConfig.available; // fallback

    // 2. Xác định nhãn khu vực (ưu tiên hiển thị VIP, fallback các loại khác)
    const getAreaLabel = () => {
        if (table.area === 'Khu vực VIP' || table.isVIP) return null; // sẽ hiển thị badge VIP
        if (table.area === 'Ban Công') return 'QUẦY BAR';
        return 'THƯỜNG';
    };

    const areaLabel = getAreaLabel();

    return (
        // 3. Card chính - bo góc lớn, border nhẹ, hover hiệu ứng
        <div className="bg-white rounded-2xl p-5 border-2 border-gray-100 hover:border-admin-primary-300 hover:shadow-md transition-all duration-200">

            {/* 4. Header: icon bàn + badge trạng thái */}
            <div className="flex items-start justify-between mb-4">
                {/* Icon bàn theo trạng thái */}
                <div className={`w-10 h-10 ${status.iconBg} rounded-lg flex items-center justify-center`}>
                    <div className={`w-6 h-6 ${status.iconColor}`}>
                        <Armchair className="w-full h-full" />
                    </div>

                </div>

                {/* Badge trạng thái góc phải */}
                <div className={`${status.bgColor} px-3 py-1 rounded-lg text-center`}>
                    <div className={`text-xs font-bold ${status.textColor} uppercase tracking-wide leading-tight`}>
                        {status.label}
                    </div>
                    {status.subtitle && (
                        <div className="text-[10px] text-gray-500 mt-0.5 leading-tight">
                            {status.subtitle}
                        </div>
                    )}
                </div>
            </div>

            {/* 5. Tên bàn - nổi bật */}
            <h3 className="text-2xl font-bold text-gray-800 mb-3">{table.name}</h3>

            {/* 6. Thông tin phụ: sức chứa + khu vực / VIP */}
            <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    <span>{(() => {
                        // Ưu tiên maxCapacity thực tế của bàn
                        if (table.maxCapacity) return table.maxCapacity;
                        if (table.capacity && table.capacity !== '2-4') return table.capacity;
                        // Fallback: lấy defaultCapacity từ category
                        const category = tableTypes.find(c => c.id === table.categoryId);
                        if (category && category.defaultCapacity) {
                            return category.defaultCapacity;
                        }
                        return table.capacity || 4;
                    })()} người</span>
                </div>
                <div className="text-gray-400">•</div>
                {table.isVIP ? (
                    <div className="bg-gray-800 text-white px-2 py-0.5 rounded text-xs font-bold">
                        VIP
                    </div>
                ) : (
                    <div className="font-medium text-gray-600">{areaLabel}</div>
                )}
            </div>

            {/* 7. Hai nút hành động - chỉ hiển thị nếu có handler */}
            {(onEdit || onReserve) && (
                <div className="flex gap-2">
                    {/* Nút Chi tiết */}
                    {onEdit && (
                        <button
                            onClick={() => navigate && navigate(`/admin/tables/edit/${table.id}`)}
                            className="flex-1 px-4 py-2.5 bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-700 rounded-xl font-medium transition-all flex items-center justify-center gap-2"
                        >
                            <Users className="w-4 h-4" />
                            <span>Chi tiết</span>
                        </button>
                    )}

                    {/* Nút In mã QR */}
                    {onReserve && (
                        <button
                            onClick={() => onReserve(table)}
                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 hover:from-admin-primary-300 hover:to-admin-primary-500 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 relative group"
                        >
                            <Printer className="w-4 h-4" />
                            <span>In mã</span>
                            {/* Icon QR hiện khi hover */}
                            <QrCode className="w-3 h-3 absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default TableCard;
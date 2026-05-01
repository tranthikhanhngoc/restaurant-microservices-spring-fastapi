import React from 'react';
import { Sofa, UtensilsCrossed, Clock, Sparkles } from 'lucide-react';
import TableCard from './TableCard';

const TableStatusSection = ({ status, tables, onEdit, onReserve }) => {
    // 1. Cấu hình giao diện theo trạng thái (available / occupied / reserved / cleaning)
    const statusConfig = {
        available: {
            label: 'SẴN SÀNG',
            subtitle: 'CẬP NHẬT',          // có thể thay bằng thời gian thật sau
            icon: Sofa,
            iconBg: 'bg-emerald-100',
            iconColor: 'text-emerald-600',
            borderColor: 'border-emerald-200',
            headerBg: 'bg-emerald-50'
        },
        occupied: {
            label: 'ĐANG CÓ KHÁCH',
            subtitle: '',
            icon: UtensilsCrossed,
            iconBg: 'bg-red-100',
            iconColor: 'text-red-600',
            borderColor: 'border-red-200',
            headerBg: 'bg-red-50'
        },
        reserved: {
            label: 'ĐÃ ĐẶT TRƯỚC',
            subtitle: 'LÚC',
            icon: Clock,
            iconBg: 'bg-orange-100',
            iconColor: 'text-orange-600',
            borderColor: 'border-orange-200',
            headerBg: 'bg-orange-50'
        },
        cleaning: {
            label: 'ĐANG DỌN',
            subtitle: '',
            icon: Sparkles,
            iconBg: 'bg-gray-100',
            iconColor: 'text-gray-600',
            borderColor: 'border-gray-200',
            headerBg: 'bg-gray-50'
        }
    };

    const config = statusConfig[status] || statusConfig.available; // fallback
    const Icon = config.icon;

    // 2. Không hiển thị section nếu không có bàn nào
    if (tables.length === 0) {
        return null;
    }

    return (
        // 3. Card section chính - bo góc lớn, border màu theo trạng thái
        <div className={`bg-white rounded-2xl border-2 ${config.borderColor} overflow-hidden`}>

            {/* 4. Header section - nền màu nhạt theo trạng thái */}
            <div className={`${config.headerBg} p-4 flex items-center justify-between border-b ${config.borderColor}`}>
                <div className="flex items-center gap-3">
                    {/* Icon trạng thái trong vòng tròn */}
                    <div className={`w-12 h-12 ${config.iconBg} rounded-xl flex items-center justify-center`}>
                        <Icon className={`w-6 h-6 ${config.iconColor}`} />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-800 text-lg">{config.label}</h3>
                        {config.subtitle && (
                            <p className="text-sm text-gray-500">
                                {config.subtitle} {tables.length} TRƯỚC
                            </p>
                        )}
                    </div>
                </div>
                {/* Số lượng bàn lớn bên phải */}
                <div className="text-right">
                    <span className="text-2xl font-bold text-gray-800">{tables.length}</span>
                    <span className="text-sm text-gray-500 ml-1">bàn</span>
                </div>
            </div>

            {/* 5. Grid danh sách bàn - responsive: 1 → 2 → 3 → 4 cột */}
            <div className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {tables.map((table) => (
                        <TableCard
                            key={table.id}
                            table={table}
                            onEdit={onEdit}
                            onReserve={onReserve}
                            // Có thể truyền thêm navigate nếu cần
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default TableStatusSection;
import React from 'react';
import { Users, UtensilsCrossed } from 'lucide-react';

// TableCard for Receptionist with fuchsia theme (read-only mode)
const TableCard = ({ table }) => {
    // Status configuration with fuchsia as primary color
    const statusConfig = {
        available: {
            label: 'SẴN SÀNG',
            subtitle: 'CẬP NHẬT TRƯỚC',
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

    const status = statusConfig[table.status] || statusConfig.available;

    const getAreaLabel = () => {
        if (table.area === 'Khu vực VIP' || table.isVIP) return null;
        if (table.area === 'Ban Công') return 'QUẦY BAR';
        return 'THƯỜNG';
    };

    const areaLabel = getAreaLabel();

    return (
        <div className="bg-white rounded-2xl p-5 border-2 border-gray-100 hover:border-admin-primary-300 hover:shadow-md transition-all duration-200">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 ${status.iconBg} rounded-lg flex items-center justify-center`}>
                    <div className={`w-6 h-6 ${status.iconColor}`}>
                        <UtensilsCrossed className="w-6 h-6" />
                    </div>
                </div>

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

            {/* Table name */}
            <h3 className="text-2xl font-bold text-gray-800 mb-3">{table.name}</h3>

            {/* Info */}
            <div className="flex items-center gap-2 text-sm text-gray-600">
                <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    <span>{table.capacity} người</span>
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
        </div>
    );
};

export default TableCard;

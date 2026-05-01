import React from 'react';
import { Users, CheckCircle, XCircle, Crown } from 'lucide-react';

const TableStats = ({ stats }) => {
    const statCards = [
        {
            label: 'Tổng số bàn',
            value: stats.totalTables,
            icon: Users,
            color: 'bg-admin-secondary-100',
            iconColor: 'text-admin-secondary-600'
        },
        {
            label: 'Đang sử dụng',
            value: stats.inUse,
            icon: CheckCircle,
            color: 'bg-red-100',
            iconColor: 'text-red-600'
        },
        {
            label: 'Còn trống',
            value: stats.available,
            icon: XCircle,
            color: 'bg-emerald-100',
            iconColor: 'text-emerald-600'
        },
        {
            label: 'Bàn VIP',
            value: stats.vipTables,
            icon: Crown,
            color: 'bg-purple-100',
            iconColor: 'text-purple-600'
        }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {statCards.map((stat, index) => (
                <div
                    key={index}
                    className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-500 text-sm mb-1">{stat.label}</p>
                            <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                        </div>
                        <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                            <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default TableStats;

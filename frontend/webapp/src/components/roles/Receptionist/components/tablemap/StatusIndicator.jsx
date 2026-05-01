import React from 'react';

// StatusIndicator for Receptionist with fuchsia theme
const StatusIndicator = ({ stats }) => {
    const statusItems = [
        {
            label: 'SẴN SÀNG',
            count: stats.available,
            color: 'fuchsia',
            dotColor: 'bg-admin-primary-400'
        },
        {
            label: 'ĐANG DÙNG',
            count: stats.inUse,
            color: 'red',
            dotColor: 'bg-red-400'
        },
        {
            label: 'ĐÃ ĐẶT',
            count: stats.reserved,
            color: 'orange',
            dotColor: 'bg-orange-400'
        }
    ];

    return (
        <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-gradient-to-r from-admin-primary-400 to-admin-primary-600 rounded-full"></div>
                <span className="text-sm font-semibold text-gray-700">Trạng thái bàn:</span>
            </div>
            {statusItems.map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${item.dotColor}`}></div>
                    <span className="text-sm text-gray-600">
                        {item.label}: <span className="font-semibold">{item.count}</span>
                    </span>
                </div>
            ))}
        </div>
    );
};

export default StatusIndicator;

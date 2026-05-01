import React from 'react';

const StatusIndicator = ({ stats }) => {
    // 1. Danh sách các trạng thái bàn cần hiển thị
    // Mỗi trạng thái có: nhãn, số lượng (từ props stats), màu chủ đạo & màu chấm tròn
    const indicators = [
        {
            label: 'SẴN SÀNG',
            count: stats.available,           // số bàn sẵn sàng
            color: 'cyan',
            dotColor: 'bg-admin-primary-400'
        },
        {
            label: 'CÓ KHÁCH',
            count: stats.inUse,               // số bàn đang có khách
            color: 'red',
            dotColor: 'bg-red-500'
        },
        {
            label: 'ĐÃ ĐẶT',
            count: stats.reserved || 0,       // fallback 0 nếu không có key
            color: 'orange',
            dotColor: 'bg-orange-500'
        }
    ];

    return (
        // 2. Container chính - flex ngang, wrap khi màn hình nhỏ, khoảng cách đều
        <div className="flex items-center gap-6 flex-wrap">
            {indicators.map((indicator, index) => (
                // 3. Mỗi item trạng thái: chấm tròn + nhãn + số lượng (nếu > 0)
                <div key={index} className="flex items-center gap-2">
                    {/* Chấm tròn màu đại diện trạng thái */}
                    <span className={`w-2.5 h-2.5 rounded-full ${indicator.dotColor}`}></span>

                    {/* Nhãn trạng thái - uppercase, font-medium */}
                    <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                        {indicator.label}
                    </span>

                    {/* Hiển thị số lượng trong ngoặc nếu > 0 */}
                    {indicator.count > 0 && (
                        <span className="text-sm text-gray-500">({indicator.count})</span>
                    )}
                </div>
            ))}
        </div>
    );
};

export default StatusIndicator;
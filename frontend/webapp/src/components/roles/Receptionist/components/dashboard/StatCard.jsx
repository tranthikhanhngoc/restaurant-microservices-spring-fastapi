import React from 'react';

// Component StatCard - Hiển thị một chỉ số thống kê (stat) dạng card nhỏ
// Dùng trong dashboard để hiển thị các con số quan trọng (doanh thu, đơn hàng, khách hàng, bàn trống, v.v.)
const StatCard = ({ 
    icon: Icon,       // Icon từ lucide-react (ví dụ: DollarSign, Users, ShoppingBag...)
    label,            // Tiêu đề chỉ số (ví dụ: "Doanh thu hôm nay", "Khách hàng mới")
    value,            // Giá trị chính (ví dụ: "12.5M", "156", "42")
    subValue,         // Giá trị phụ (ví dụ: "đ", "người", "đơn")
    trend,            // Xu hướng tăng/giảm (ví dụ: "+18%", "-5%")
    progress,         // Mảng boolean cho thanh tiến trình (ví dụ: [true, true, false, true] → 3/4)
    bgColor = 'bg-admin-primary-50',  // Màu nền tĩnh chứa icon (tránh lỗi compile)
    iconColor = 'text-admin-primary-500' // Màu nền tĩnh chứa icon (tránh lỗi compile)
}) => {
    return (
        // Card chính - trắng, bo góc lớn, shadow nhẹ, hover tăng shadow
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300">
            <div className="flex items-start justify-between">
                {/* Icon + nền */}
                <div className={`w-12 h-12 ${bgColor} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    {Icon && <Icon className={`w-6 h-6 ${iconColor}`} />}
                </div>

                {/* Badge xu hướng (tăng/giảm) */}
                {trend && (
                    <span 
                        className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                            trend.startsWith('+') 
                                ? 'bg-green-50 text-green-700 border border-green-200' 
                                : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                    >
                        {trend}
                    </span>
                )}
            </div>

            {/* Nội dung chính: label + giá trị */}
            <div className="mt-4">
                <p className="text-sm text-gray-500 mb-1 font-medium">{label}</p>
                <div className="flex items-baseline gap-2">
                    <span className="text-2xl md:text-3xl font-bold text-gray-900">
                        {value}
                    </span>
                    {subValue && (
                        <span className="text-sm text-gray-500 font-medium">{subValue}</span>
                    )}
                </div>
            </div>

            {/* Thanh tiến trình dạng chấm (nếu có progress array) */}
            {progress && Array.isArray(progress) && (
                <div className="mt-4 flex gap-1.5">
                    {progress.map((active, idx) => (
                        <div
                            key={idx}
                            className={`h-2.5 flex-1 rounded-full transition-all ${
                                active ? 'bg-admin-primary-500' : 'bg-gray-200'
                            }`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default StatCard;
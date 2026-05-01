import React from 'react';
import { Clock } from 'lucide-react';
import { recentActivities } from '../../data/mockData';

// Component RecentActivities - Hiển thị danh sách hoạt động gần đây (timeline style)
// Thường dùng trong dashboard quản lý nhà hàng để theo dõi sự kiện mới nhất
const RecentActivities = () => {
    return (
        // Card trắng bo góc, shadow nhẹ, viền mỏng - phong cách dashboard
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            {/* Header: icon đồng hồ + tiêu đề */}
            <div className="flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-gray-500" />
                <h3 className="font-semibold text-gray-800">Hoạt động gần đây</h3>
            </div>

            {/* Danh sách hoạt động dạng timeline */}
            <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                    <div 
                        key={activity.id} 
                        className="flex gap-3 group hover:bg-gray-50 rounded-lg p-2 transition-colors -mx-2"
                    >
                        {/* Cột timeline: chấm tròn + đường nối */}
                        <div className="flex flex-col items-center">
                            {/* Chấm màu đại diện cho loại hoạt động */}
                            <div className={`w-2.5 h-2.5 rounded-full ${activity.color} ring-2 ring-white shadow-sm`} />
                            
                            {/* Đường nối giữa các hoạt động (trừ hoạt động cuối) */}
                            {index < recentActivities.length - 1 && (
                                <div className="w-0.5 flex-1 bg-gray-200 mt-1 mb-1" />
                            )}
                        </div>

                        {/* Nội dung hoạt động */}
                        <div className="flex-1 pb-4">
                            {/* Thời gian xảy ra (ví dụ: "5 phút trước", "14:30") */}
                            <span className="text-xs text-gray-500 font-medium">
                                {activity.time}
                            </span>

                            {/* Mô tả hoạt động */}
                            <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">
                                {activity.description}
                            </p>

                            {/* Có thể thêm người thực hiện nếu mockData có */}
                            {activity.actor && (
                                <p className="text-xs text-gray-400 mt-1">
                                    Bởi: {activity.actor}
                                </p>
                            )}
                        </div>
                    </div>
                ))}

                {/* Thông báo khi không có hoạt động */}
                {recentActivities.length === 0 && (
                    <div className="text-center py-8 text-gray-400 text-sm">
                        Chưa có hoạt động nào trong thời gian gần đây
                    </div>
                )}
            </div>
        </div>
    );
};

export default RecentActivities;
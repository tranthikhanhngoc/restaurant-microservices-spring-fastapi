import React from 'react';
import { upcomingGuests } from '../../data/mockData';

// Component UpcomingGuests - Hiển thị danh sách khách sắp đến (Upcoming Guests)
// Thường dùng trong dashboard quản lý nhà hàng để theo dõi đặt bàn sắp tới
const UpcomingGuests = () => {
    return (
        // Card trắng bo góc lớn, shadow nhẹ, viền mỏng - phong cách dashboard
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            {/* Header: tiêu đề + nút "Xem tất cả" */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-800 text-lg">Khách sắp đến</h3>
                <button 
                    className="text-sm text-admin-primary-500 hover:text-admin-primary-700 font-medium transition-colors"
                    title="Xem toàn bộ danh sách khách đặt bàn"
                >
                    Xem tất cả
                </button>
            </div>

            {/* Danh sách khách */}
            <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
                {upcomingGuests.map((guest) => (
                    <div 
                        key={guest.id} 
                        className="flex items-start gap-3 group hover:bg-admin-primary-50/50 rounded-lg p-2 -mx-2 transition-colors"
                    >
                        {/* Avatar khách - vòng tròn màu nền tùy theo khách */}
                        <div className={`w-10 h-10 ${guest.avatarBg || 'bg-gray-100'} rounded-full flex items-center justify-center flex-shrink-0 shadow-sm`}>
                            <span className={`text-sm font-semibold ${guest.avatarText || 'text-gray-600'}`}>
                                {guest.avatar}
                            </span>
                        </div>

                        {/* Thông tin chính */}
                        <div className="flex-1 min-w-0">
                            {/* Tên khách + badge VIP nếu có */}
                            <div className="flex items-center gap-2">
                                <h4 className="font-medium text-gray-900 truncate text-base">
                                    {guest.name}
                                </h4>
                                {guest.isVip && (
                                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-sm">
                                        VIP
                                    </span>
                                )}
                            </div>

                            {/* Loại khách (ví dụ: Đặt bàn, Sự kiện, Khách quen) */}
                            <p className="text-xs text-gray-500 truncate mt-0.5">
                                {guest.type}
                            </p>

                            {/* Thời gian + bàn */}
                            <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                                    {guest.time}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                                    {guest.table}
                                </span>
                            </div>
                        </div>

                        {/* Nút hành động nhanh - Check-in */}
                        <button 
                            className="px-3 py-1.5 text-xs font-medium text-white bg-admin-primary-500 hover:bg-admin-primary-600 rounded-lg transition-colors flex-shrink-0 shadow-sm"
                            title="Check-in khách này"
                        >
                            Check-in
                        </button>
                    </div>
                ))}

                {/* Thông báo khi không có khách sắp đến */}
                {upcomingGuests.length === 0 && (
                    <div className="text-center py-8 text-gray-400 text-sm">
                        Hiện tại chưa có khách nào sắp đến
                    </div>
                )}
            </div>
        </div>
    );
};

export default UpcomingGuests;
import React from 'react';
import { Bell } from 'lucide-react';

const NotificationDropdown = () => {
    const colors = {
        darkGreen: '#075B5E',
    };

    // Empty notifications state
    const notifications = [];

    return (
        <div className="w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-100" style={{ backgroundColor: '#f9fafb' }}>
                <h3 className="font-bold text-sm uppercase tracking-wide" style={{ color: colors.darkGreen }}>
                    Thông báo
                </h3>
            </div>

            {/* Notifications Content */}
            <div className="p-4">
                {notifications.length === 0 ? (
                    <div className="text-center py-8">
                        <Bell size={48} className="mx-auto text-gray-300 mb-3" />
                        <p className="text-gray-500 text-sm">Không có thông báo mới</p>
                        <p className="text-gray-400 text-xs mt-1">Chúng tôi sẽ thông báo khi có cập nhật</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {/* Notification items would go here */}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                <button
                    className="w-full py-2.5 rounded-lg font-medium text-sm transition-all hover:bg-gray-100"
                    style={{ color: colors.darkGreen }}
                >
                    Xem tất cả thông báo
                </button>
            </div>
        </div>
    );
};

export default NotificationDropdown;

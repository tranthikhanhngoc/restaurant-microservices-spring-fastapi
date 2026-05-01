// Mock data for Receptionist Dashboard

export const statsData = {
    tablesInUse: {
        current: 24,
        total: 32,
        percentage: 76,
        change: '+2 so với 1h trước'
    },
    waitingCheckIn: {
        count: 5,
        label: 'Sắp đến',
        estimate: 'Dự kiến trong 30 phút tới'
    },
    newOrders: {
        count: 12,
        progress: [true, true, true, false, false, false]
    },
    estimatedRevenue: {
        amount: 9427.00,
        change: '+12%',
        currency: '$'
    }
};

export const calendarData = {
    month: 'Tháng 10',
    year: 2023,
    workDays: [3, 4, 5, 10, 11, 12, 13, 18, 23, 25],
    specialEvents: [5, 13],
    currentStaff: 'Mai Anh'
};

export const upcomingGuests = [
    {
        id: 1,
        name: 'Nguyễn Hoàng',
        type: 'Khách quen (12 lần)',
        avatar: 'NH',
        avatarBg: 'bg-emerald-100',
        avatarText: 'text-emerald-700',
        time: '18:30 hôm nay',
        table: 'Bàn 04 (Khu VIP)',
        isVip: true
    },
    {
        id: 2,
        name: 'Trần Anh',
        type: 'Đặt bàn qua Website',
        avatar: 'TA',
        avatarBg: 'bg-admin-primary-100',
        avatarText: 'text-admin-primary-700',
        time: '19:00 hôm nay',
        table: 'Bàn 12 (Sảnh)',
        isVip: false
    },
    {
        id: 3,
        name: 'Lê Thảo',
        type: 'Liên hệ trực tiếp',
        avatar: 'LT',
        avatarBg: 'bg-gray-100',
        avatarText: 'text-gray-700',
        time: '19:15 hôm nay',
        table: 'Bàn 08 (Ban công)',
        isVip: false
    }
];

export const areaData = [
    {
        id: 1,
        name: 'Khu vực VIP',
        image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=300&fit=crop',
        tables: 8,
        available: 2,
        isVip: true
    },
    {
        id: 2,
        name: 'Sảnh Chính',
        image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=400&h=300&fit=crop',
        tables: 16,
        available: 5
    },
    {
        id: 3,
        name: 'Ban Công',
        image: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=400&h=300&fit=crop',
        tables: 8,
        available: 1
    }
];

export const recentActivities = [
    {
        id: 1,
        time: '10:45 AM',
        type: 'payment',
        description: 'Bàn 04 vừa hoàn tất thanh toán ($152.00)',
        color: 'bg-admin-primary-500'
    },
    {
        id: 2,
        time: '10:30 AM',
        type: 'checkin',
        description: 'Check-in thành công: Đoàn khách 6 người (Bàn 12)',
        color: 'bg-green-500'
    },
    {
        id: 3,
        time: '09:15 AM',
        type: 'shift',
        description: 'Thay đổi ca trực: Mai Anh (Trực thay Lan Anh)',
        color: 'bg-orange-500'
    }
];

export const internalNotes = [
    {
        id: 1,
        content: 'Kiểm tra lại điều hòa khu vực Ban công lúc 18h.',
        author: 'Quản lý Minh',
        type: 'warning',
        borderColor: 'border-l-orange-400',
        bgColor: 'bg-orange-50'
    },
    {
        id: 2,
        content: 'Ưu tiên bàn 04 cho khách VIP Nguyễn Hoàng, yêu cầu vang đỏ chuẩn bị sẵn.',
        author: 'Bếp trưởng',
        type: 'vip',
        borderColor: 'border-l-admin-primary-400',
        bgColor: 'bg-admin-primary-50'
    }
];

export const userData = {
    name: 'Mai Anh',
    role: 'Lễ tân trưởng',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=face'
};

export const currentArea = {
    name: 'Sảnh chính',
    color: 'bg-green-100',
    textColor: 'text-green-700'
};

export const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: 'LayoutDashboard', path: '/receptionist' },
    { id: 'schedule', label: 'Ca làm', icon: 'Clock', path: '/receptionist#calendar' },
    { id: 'messages', label: 'Tin nhắn', icon: 'MessageSquare', path: '/receptionist/messages'},
    { id: 'notifications', label: 'Thông báo', icon: 'Bell', path: '/receptionist/notifications' },
    { id: 'reservations', label: 'Lịch đặt bàn', icon: 'CalendarDays', path: '/receptionist/reservations' },
    { id: 'tablemap', label: 'Sơ đồ bàn', icon: 'Grid3X3', path: '/receptionist/tablemap' },
    {
        id: 'serving',
        label: 'Phục vụ',
        icon: 'Utensils',
        subItems: [
            { id: 'order-items', label: 'Đơn tại bàn', path: '/receptionist/serving/order-items' },
            { id: 'order-website', label: 'Đơn qua Website', path: '/receptionist/serving/order-website' },
            { id: 'takeaway', label: 'Đơn Takeaway', path: '/receptionist/serving/takeaway' },
            // { id: 'payment-history', label: 'Lịch sử thanh toán', path: '/receptionist/serving/payment-history' }
        ]
    },
    { id: 'reports', label: 'Báo Cáo', icon: 'BarChart3', path: '/receptionist/reports' }

];


// Mock data for Admin Dashboard

export const statsData = {
    totalTables: 12,
    inUse: 3,
    available: 5,
    reserved: 2,
    cleaning: 2,
    vipTables: 4,
    totalAreas: 3,
    totalStaff: 15
};

export const tableData = [
    {
        id: 1,
        name: 'BÀN 01',
        area: 'Khu vực VIP',
        floor: 'Tầng 1',
        capacity: 4,
        status: 'available',
        isVIP: true,
        tableType: 'square',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_01'
    },
    {
        id: 2,
        name: 'BÀN 02',
        area: 'Sảnh Chính',
        floor: 'Tầng 1',
        capacity: 2,
        status: 'occupied',
        isVIP: false,
        tableType: 'round',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_02'
    },
    {
        id: 3,
        name: 'BÀN 03',
        area: 'Sảnh Chính',
        floor: 'Tầng 1',
        capacity: 6,
        status: 'available',
        isVIP: false,
        tableType: 'square',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_03'
    },
    {
        id: 4,
        name: 'BÀN 04',
        area: 'Khu vực VIP',
        floor: 'Tầng 2',
        capacity: 4,
        status: 'occupied',
        isVIP: true,
        tableType: 'round',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_04'
    },
    {
        id: 5,
        name: 'BÀN 05',
        area: 'Ban Công',
        floor: 'Tầng 2',
        capacity: 2,
        status: 'available',
        isVIP: false,
        tableType: 'square',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_05'
    },
    {
        id: 6,
        name: 'BÀN 06',
        area: 'Sảnh Chính',
        floor: 'Tầng 1',
        capacity: 8,
        status: 'occupied',
        isVIP: false,
        tableType: 'round',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_06'
    },
    {
        id: 7,
        name: 'BÀN 07',
        area: 'Ban Công',
        floor: 'Tầng 2',
        capacity: 4,
        status: 'available',
        isVIP: false,
        tableType: 'square',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_07'
    },
    {
        id: 8,
        name: 'BÀN 08',
        area: 'Khu vực VIP',
        floor: 'Phòng VIP',
        capacity: 6,
        status: 'available',
        isVIP: true,
        tableType: 'round',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_08'
    },
    {
        id: 9,
        name: 'BÀN 09',
        area: 'Sân vườn',
        floor: 'Sân vườn',
        capacity: 4,
        status: 'reserved',
        isVIP: false,
        tableType: 'square',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_09'
    },
    {
        id: 10,
        name: 'BÀN 10',
        area: 'Sân vườn',
        floor: 'Sân vườn',
        capacity: 6,
        status: 'cleaning',
        isVIP: false,
        tableType: 'round',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_10'
    },
    {
        id: 11,
        name: 'BÀN 11',
        area: 'Phòng VIP',
        floor: 'Phòng VIP',
        capacity: 8,
        status: 'reserved',
        isVIP: true,
        tableType: 'square',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_11'
    },
    {
        id: 12,
        name: 'BÀN 12',
        area: 'Sảnh Chính',
        floor: 'Tầng 1',
        capacity: 4,
        status: 'cleaning',
        isVIP: false,
        tableType: 'round',
        qrCode: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TABLE_12'
    }
];

export const areaData = [
    {
        id: 1,
        name: 'Khu vực VIP',
        tables: 8,
        color: 'purple',
        backgroundColor: '#1f2937',
        badge: 'stars',
        isVIP: true
    },
    {
        id: 2,
        name: 'Sảnh Chính',
        tables: 16,
        color: 'blue',
        backgroundColor: '#059669',
        badge: null,
        isVIP: false
    },
    {
        id: 3,
        name: 'Ban Công',
        tables: 8,
        color: 'green',
        backgroundColor: '#0d9488',
        badge: null,
        isVIP: false
    }
];

export const floorData = [
    { id: 1, name: 'Tầng 1' },
    { id: 2, name: 'Tầng 2' },
    { id: 3, name: 'Sân vườn' },
    { id: 4, name: 'Phòng VIP' }
];

export const adminUser = {
    name: 'Admin',
    role: 'Quản trị viên',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face'
};

export const tableTypeData = [
    {
        id: 1,
        name: 'Bàn Vuông',
        description: 'Bàn vuông tiêu chuẩn cho 2-4 người',
        icon: 'square',
        defaultCapacity: 4,
        color: '#3b82f6'
    },
    {
        id: 2,
        name: 'Bàn Tròn',
        description: 'Bàn tròn sang trọng cho 4-8 người',
        icon: 'circle',
        defaultCapacity: 6,
        color: '#8b5cf6'
    },
    {
        id: 3,
        name: 'Bàn Dài',
        description: 'Bàn dài cho nhóm lớn 6-12 người',
        icon: 'rectangle-horizontal',
        defaultCapacity: 10,
        color: '#ec4899'
    },
    {
        id: 4,
        name: 'Bàn Bar',
        description: 'Bàn cao phong cách bar cho 1-2 người',
        icon: 'wine',
        defaultCapacity: 2,
        color: '#f59e0b'
    }
];

export const weeklyUsageData = {
    labels: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'],
    datasets: [
        {
            label: 'Đang sử dụng',
            data: [8, 12, 10, 15, 18, 22, 20],
            borderColor: 'rgb(59, 130, 246)',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4
        },
        {
            label: 'Đã đặt trước',
            data: [5, 7, 6, 8, 10, 12, 15],
            borderColor: 'rgb(139, 92, 246)',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            tension: 0.4
        }
    ]
};

export const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: 'LayoutDashboard', path: '/admin' },
    { 
        id: 'finance_group', 
        label: 'Tài chính', 
        icon: 'BarChart3', 
        children: [
            { id: 'reports', label: 'Báo cáo', path: '/admin/reports', icon: 'BarChart3' },
            { id: 'payments', label: 'Lịch sử giao dịch', path: '/admin/reports?tab=payments', icon: 'Receipt' },
            { id: 'wallets', label: 'Quản lý ví', path: '/admin/wallets', icon: 'CreditCard' },
        ]
    },
    {
        id: 'management',
        label: 'Quản lý nhà hàng',
        icon: 'Grid3X3',
        children: [
            { id: 'tables', label: 'Quản lý bàn', icon: 'Grid3X3', path: '/admin/tables' },
            { id: 'areas', label: 'Quản lý khu vực', icon: 'MapPin', path: '/admin/areas' },
            { id: 'staff', label: 'Quản lý nhân viên', icon: 'Users', path: '/admin/staff' },
            { id: 'menu', path: '/admin/menu', icon: 'UtensilsCrossed', label: 'Quản lý thực đơn' },
        ]
    },
    {
        id: 'content',
        label: 'Nội dung & Phản hồi',
        icon: 'Newspaper',
        children: [
            { id: 'slider', path: '/admin/slider', icon: 'Layers', label: 'Quản lý Slider' },
            { id: 'news', path: '/admin/news', icon: 'Newspaper', label: 'Quản lý Tin Tức' },
            { id: 'reviews', path: '/admin/reviews', icon: 'MessageSquareQuote', label: 'Quản lý đánh giá' },
        ]
    },
    { id: 'chatbot', path: '/admin/chatbot', icon: 'Bot', label: 'Chatbot AI' },
    { id: 'notifications', label: 'Thông báo', icon: 'Bell', path: '/admin/notifications' },
];


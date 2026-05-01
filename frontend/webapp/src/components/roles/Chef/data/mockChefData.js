// Mock data cho Chef Dashboard
export const mockChef = {
    name: 'Trần Văn A',
    role: 'Bếp trưởng',
    shift: 'Ca sáng (08:00 – 16:00)',
};

export const mockStats = {
    completed: 18,
    avgTime: 14,
    efficiency: '92%',
};

export const mockPendingOrders = [
    {
        id: 'order-1042',
        tableCode: 'B08',
        tableNumber: '08',
        orderNumber: '1042',
        priority: true,
        isNew: true,
        time: '08:30 (Chờ 15p)',
        guests: 5,
        items: [
            { id: 'i1', name: 'Phở bò tái nam', quantity: 2, note: 'Lưu ý: ít bánh phở', status: 'pending' },
            { id: 'i2', name: 'Gói cuốn tôm thịt', quantity: 1, note: 'Không đậu phộng', status: 'pending' },
        ],
    },
    {
        id: 'order-1045',
        tableCode: 'B15',
        tableNumber: '15',
        orderNumber: '1045',
        priority: false,
        isNew: true,
        time: '08:40 (Chờ 5p)',
        guests: 2,
        items: [
            { id: 'i3', name: 'Cơm tấm sườn bì', quantity: 1, note: '', status: 'pending' },
        ],
    },
];

export const mockCookingOrder = {
    id: 'order-1039',
    tableCode: 'B12',
    orderNumber: '1039',
    receivedAgo: '10 phút trước',
    items: [
        { id: 'c1', name: 'Bò lúc lắc khoai tây', quantity: 1, status: 'cooking' },
        { id: 'c2', name: 'Salad dầu giấm', quantity: 1, status: 'done' },
    ],
};

export const mockHistory = [
    {
        name: 'Cá chẽm sốt chanh dây',
        table: '03',
        qty: 1,
        finishedAt: '14 phút',
        time: '10:45',
    },
    {
        name: 'Súp hải sản năm',
        table: '12',
        qty: 3,
        finishedAt: '08 phút',
        time: '10:30',
    },
    {
        name: 'Salad bơ luôn nướng',
        table: '05',
        qty: 2,
        finishedAt: '05 phút',
        time: '10:15',
    },
];

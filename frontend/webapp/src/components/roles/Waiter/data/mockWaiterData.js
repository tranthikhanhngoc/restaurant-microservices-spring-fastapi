// Mock data cho Waiter Dashboard

export const mockWaiterInfo = {
    name: 'Nguyễn Thị Thu',
    role: 'Phục vụ viên',
    shift: 'Ca sáng (08:00 – 16:00)',
};

export const mockStats = {
    openOrders: 12,
    kitchenCooking: 8,
    readyToServe: 5,
    paymentsPending: 3,
    avgWaitMin: 14,
};

// Trạng thái bàn: 'available' | 'occupied' | 'reserved' | 'payment_waiting'
export const mockTables = [
    { id: 't01', code: 'T-01', guests: 0, status: 'available', zone: 'A' },
    { id: 't02', code: 'T-02', guests: 4, status: 'occupied', zone: 'A', orderStatus: 'COOKING', elapsed: '22:10' },
    { id: 't03', code: 'T-03', guests: 6, status: 'occupied', zone: 'A', orderStatus: 'PENDING', elapsed: '02:15' },
    { id: 't04', code: 'T-04', guests: 2, status: 'payment_waiting', zone: 'A', orderStatus: 'PAYMENT_WAITING', total: 84200, elapsed: '45:30' },
    { id: 't05', code: 'T-05', guests: 0, status: 'reserved', zone: 'A', reservedAt: '12:00' },
    { id: 't06', code: 'T-06', guests: 3, status: 'occupied', zone: 'B', orderStatus: 'SERVING', elapsed: '18:00' },
    { id: 't07', code: 'T-07', guests: 0, status: 'available', zone: 'B' },
    { id: 't08', code: 'T-08', guests: 4, status: 'occupied', zone: 'B', orderStatus: 'COOKING', elapsed: '18:45' },
    { id: 't09', code: 'T-09', guests: 0, status: 'available', zone: 'B' },
    { id: 't10', code: 'T-10', guests: 5, status: 'occupied', zone: 'B', orderStatus: 'PENDING', elapsed: '05:20' },
    { id: 't11', code: 'T-11', guests: 0, status: 'reserved', zone: 'C', reservedAt: '13:30' },
    { id: 't12', code: 'T-12', guests: 2, status: 'payment_waiting', zone: 'C', orderStatus: 'PAYMENT_WAITING', total: 142500, elapsed: '38:22' },
    { id: 't13', code: 'T-13', guests: 4, status: 'occupied', zone: 'C', orderStatus: 'SERVING', elapsed: '12:05' },
    { id: 't14', code: 'T-14', guests: 2, status: 'payment_waiting', zone: 'C', orderStatus: 'PAYMENT_WAITING', total: 142500, elapsed: '38:22' },
    { id: 't15', code: 'T-15', guests: 0, status: 'available', zone: 'C' },
    { id: 't16', code: 'T-16', guests: 3, status: 'occupied', zone: 'C', orderStatus: 'COOKING', elapsed: '08:30' },
];

// Active tables cho Dashboard (chọn một số bàn đang hoạt động)
export const mockActiveTables = [
    {
        id: 'at1',
        tableNumber: '08',
        tableCode: 'T-08',
        guests: 4,
        orderStatus: 'COOKING',
        turnStatus: 'COOKING',
        elapsed: '18:45',
        items: [
            { name: '2x Grilled Salmon', status: 'cooking' },
            { name: '1x Caesar Salad', status: 'ready' },
        ],
        actionRequired: false,
    },
    {
        id: 'at2',
        tableNumber: '14',
        tableCode: 'T-14',
        guests: 2,
        orderStatus: 'PAYMENT_WAITING',
        turnStatus: 'COMPLETED',
        elapsed: '38:22',
        total: 142500,
        items: [
            { name: '1x Signature Burger', status: 'served' },
            { name: '1x Sweet Potato Fries', status: 'served' },
        ],
        actionRequired: true,
        actionType: 'payment',
    },
    {
        id: 'at3',
        tableNumber: '03',
        tableCode: 'T-03',
        guests: 6,
        orderStatus: 'PENDING',
        turnStatus: 'PENDING',
        elapsed: '02:15',
        items: [
            { name: '2x Phở bò tái', status: 'pending' },
            { name: '2x Cơm tấm sườn', status: 'pending' },
        ],
        actionRequired: false,
    },
];

// Pick-up station — món sẵn sàng để mang ra
export const mockPickupItems = [
    {
        id: 'pu1',
        tableNumber: '14',
        tableCode: 'T-14',
        tableLabel: '#102',
        items: ['2x Grilled Salmon', '1x Caesar Salad'],
        readyAgo: '30s',
        priority: true,
    },
    {
        id: 'pu2',
        tableNumber: '08',
        tableCode: 'T-08',
        tableLabel: '#105',
        items: ['1x Signature Burger', '1x Sweet Potato Fries'],
        readyAgo: '1m',
        priority: false,
    },
];

// Bàn chờ thanh toán
export const mockPaymentPending = [
    { id: 'pp1', tableCode: 'T-22', shortCode: 'T-22', total: 143200, status: 'PAYMENT_WAITING' },
    { id: 'pp2', tableCode: 'T-04', shortCode: 'T-04', total: 64300, status: 'PAYMENT_WAITING' },
];

// Active orders for Orders page
export const mockOrders = [
    {
        id: 'ord-001',
        orderNumber: '1042',
        tableCode: 'T-08',
        tableNumber: '08',
        guests: 4,
        status: 'COOKING',
        createdAt: '08:30',
        waitMins: 22,
        items: [
            { id: 'i1', name: 'Grilled Salmon', qty: 2, status: 'cooking', note: '' },
            { id: 'i2', name: 'Caesar Salad', qty: 1, status: 'ready', note: 'Không hành' },
            { id: 'i3', name: 'Nước cam tươi', qty: 2, status: 'served', note: '' },
        ],
        total: 284000,
    },
    {
        id: 'ord-002',
        orderNumber: '1045',
        tableCode: 'T-14',
        tableNumber: '14',
        guests: 2,
        status: 'PAYMENT_WAITING',
        createdAt: '08:00',
        waitMins: 60,
        items: [
            { id: 'i4', name: 'Signature Burger', qty: 1, status: 'served', note: '' },
            { id: 'i5', name: 'Sweet Potato Fries', qty: 1, status: 'served', note: '' },
            { id: 'i6', name: 'Coke Zero', qty: 2, status: 'served', note: '' },
        ],
        total: 142500,
    },
    {
        id: 'ord-003',
        orderNumber: '1048',
        tableCode: 'T-03',
        tableNumber: '03',
        guests: 6,
        status: 'PENDING',
        createdAt: '09:10',
        waitMins: 5,
        items: [
            { id: 'i7', name: 'Phở bò tái', qty: 2, status: 'pending', note: 'Ít bánh, thêm rau' },
            { id: 'i8', name: 'Cơm tấm sườn', qty: 2, status: 'pending', note: '' },
            { id: 'i9', name: 'Bò lúc lắc', qty: 1, status: 'pending', note: 'Tái' },
        ],
        total: 376000,
    },
    {
        id: 'ord-004',
        orderNumber: '1050',
        tableCode: 'T-06',
        tableNumber: '06',
        guests: 3,
        status: 'SERVING',
        createdAt: '08:45',
        waitMins: 38,
        items: [
            { id: 'i10', name: 'Sườn nướng Hàn Quốc', qty: 2, status: 'served', note: '' },
            { id: 'i11', name: 'Trà đào', qty: 3, status: 'served', note: '' },
        ],
        total: 198000,
    },
];

// Notifications / Alerts
export const mockNotifications = [
    {
        id: 'n1',
        type: 'warning',
        title: 'Bàn T-03 – Chờ lâu',
        message: 'Đơn #1048 đã chờ hơn 20 phút chưa được xác nhận.',
        time: '2 phút trước',
        read: false,
    },
    {
        id: 'n2',
        type: 'info',
        title: 'Bếp: Đơn sẵn sàng',
        message: 'Bàn T-08 – Grilled Salmon (x2) đã sẵn sàng để phục vụ.',
        time: '5 phút trước',
        read: false,
    },
    {
        id: 'n3',
        type: 'success',
        title: 'Bàn T-06 đã thanh toán',
        message: 'Bàn T-06 thanh toán thành công – 198.000₫.',
        time: '10 phút trước',
        read: true,
    },
    {
        id: 'n4',
        type: 'warning',
        title: 'Bàn T-12 – Chờ thanh toán',
        message: 'Khách yêu cầu thanh toán tại T-12.',
        time: '12 phút trước',
        read: true,
    },
    {
        id: 'n5',
        type: 'info',
        title: 'Bếp: Đơn sẵn sàng',
        message: 'Bàn T-13 – Caesar Salad đã sẵn sàng.',
        time: '15 phút trước',
        read: true,
    },
    {
        id: 'n6',
        type: 'success',
        title: 'Đặt bàn mới',
        message: 'Đặt bàn mới lúc 12:00 cho 4 khách tại T-05.',
        time: '20 phút trước',
        read: true,
    },
];

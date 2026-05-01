// Mock data for Order Items


export const tableOrders = [{
        tableNumber: 'T02',
        area: 'Tầng trệt',
        customerName: 'Hải Nguyên',
        staff: 'H',
        isPaid: false,
        orderRounds: [{
                roundNumber: 1,
                orderId: 'ORD-001',
                orderTime: '18:30',
                status: 'served', // ordered, received, cooking, served
                items: [
                    { name: 'Lẩu thái hải sản', quantity: 1, price: 450000 },
                    { name: 'Sò nướng lụi', quantity: 2, price: 90000 }
                ],
                total: 630000
            },
            {
                roundNumber: 2,
                orderId: 'ORD-002',
                orderTime: '19:15',
                status: 'cooking',
                items: [
                    { name: 'Trà chanh sả', quantity: 2, price: 30000 },
                    { name: 'Bia Tiger', quantity: 4, price: 25000 }
                ],
                total: 160000
            }
        ],
        totalAmount: 790000
    },
    {
        tableNumber: 'V01',
        area: 'VIP Room',
        customerName: 'Thảo Lê',
        staff: 'T',
        isPaid: false,
        orderRounds: [{
            roundNumber: 1,
            orderId: 'ORD-003',
            orderTime: '18:15',
            status: 'served',
            items: [
                { name: 'Bò Wagyu nướng', quantity: 1, price: 1250000 },
                { name: 'Khổ qua nhồi thịt', quantity: 1, price: 120000 },
                { name: 'Rượu vang đỏ', quantity: 1, price: 850000 }
            ],
            total: 2220000
        }],
        totalAmount: 2220000
    },
    {
        tableNumber: 'T05',
        area: 'Tầng trệt',
        customerName: 'Minh Tuấn',
        staff: 'M',
        isPaid: true,
        orderRounds: [{
                roundNumber: 1,
                orderId: 'ORD-004',
                orderTime: '17:45',
                status: 'served',
                items: [
                    { name: 'Combo Sashimi', quantity: 1, price: 890000 },
                    { name: 'Rượu Soju', quantity: 3, price: 70000 }
                ],
                total: 1100000
            },
            {
                roundNumber: 2,
                orderId: 'ORD-005',
                orderTime: '18:20',
                status: 'served',
                items: [
                    { name: 'Tráng miệng hoa quả', quantity: 1, price: 120000 }
                ],
                total: 120000
            }
        ],
        totalAmount: 1220000
    },
    {
        tableNumber: 'T08',
        area: 'Tầng lửng',
        customerName: 'An Vũ',
        staff: 'A',
        isPaid: true,
        orderRounds: [{
            roundNumber: 1,
            orderId: 'ORD-006',
            orderTime: '17:30',
            status: 'served',
            items: [
                { name: 'Gà nướng lụi', quantity: 1, price: 320000 },
                { name: 'Pepsi', quantity: 3, price: 15000 }
            ],
            total: 365000
        }],
        totalAmount: 365000
    },
    {
        tableNumber: 'T12',
        area: 'Sảnh chính',
        customerName: 'Lan Anh',
        staff: 'L',
        isPaid: false,
        orderRounds: [{
                roundNumber: 1,
                orderId: 'ORD-007',
                orderTime: '19:00',
                status: 'received',
                items: [
                    { name: 'Phở bò đặc biệt', quantity: 2, price: 85000 },
                    { name: 'Gỏi cuốn', quantity: 1, price: 45000 }
                ],
                total: 215000
            },
            {
                roundNumber: 2,
                orderId: 'ORD-008',
                orderTime: '19:30',
                status: 'ordered',
                items: [
                    { name: 'Cà phê sữa đá', quantity: 2, price: 25000 }
                ],
                total: 50000
            }
        ],
        totalAmount: 265000
    },
    {
        tableNumber: 'T15',
        area: 'Ban công',
        customerName: 'Quốc Bảo',
        staff: 'Q',
        isPaid: false,
        orderRounds: [{
            roundNumber: 1,
            orderId: 'ORD-009',
            orderTime: '18:45',
            status: 'cooking',
            items: [
                { name: 'Pizza hải sản', quantity: 1, price: 280000 },
                { name: 'Salad Caesar', quantity: 1, price: 95000 },
                { name: 'Coca Cola', quantity: 2, price: 20000 }
            ],
            total: 415000
        }],
        totalAmount: 415000
    }
];

// Mock data for Online Orders (website orders)
export const onlineOrders = [{
        id: 'CF-2024-882',
        customerName: 'Nguyễn Văn A',
        phone: '0901234567',
        email: 'nguyenvana@example.com',
        address: '123 Lê Lợi Street, Bến Thành Ward, District 1, Ho Chi Minh City',
        placedDate: 'June 24, 2024',
        placedTime: '12:45 PM',
        status: 'delivering',
        paymentStatus: 'PAID ONLINE',
        items: [
            { name: 'Classic Beef Burger', description: 'Extra Cheese, No Onion', quantity: 2, price: 85000, total: 170000 },
            { name: 'Coca Cola', description: 'Medium size', quantity: 1, price: 20000, total: 20000 }
        ],
        subtotal: 190000,
        shippingFee: 15000,
        total: 205000,
        driver: 'Minh Tuấn',
        driverPhone: '0987654321',
        estimatedTime: '1.3km away',
        timeline: [
            { status: 'Accepted', time: '12:45 PM', completed: true },
            { status: 'Packing', time: '12:50 PM', completed: true },
            { status: 'Delivering', time: 'Estimated 1:15 PM', completed: false },
            { status: 'Completed', time: '', completed: false }
        ]
    },
    {
        id: 'CF-2024-881',
        customerName: 'Trần Thị B',
        phone: '0912345678',
        email: 'tranthib@example.com',
        address: '456 Nguyễn Huệ, Q1, TP.HCM',
        placedDate: 'June 24, 2024',
        placedTime: '12:30 PM',
        status: 'packing',
        paymentStatus: 'COD',
        items: [
            { name: 'Phở Bò Đặc Biệt', description: '', quantity: 2, price: 65000, total: 130000 },
            { name: 'Chả giò', quantity: 1, price: 35000, total: 35000 }
        ],
        subtotal: 165000,
        shippingFee: 12000,
        total: 177000,
        driver: null,
        driverPhone: null,
        estimatedTime: 'Đang chuẩn bị',
        timeline: [
            { status: 'Accepted', time: '12:30 PM', completed: true },
            { status: 'Packing', time: '12:35 PM', completed: true },
            { status: 'Delivering', time: '', completed: false },
            { status: 'Completed', time: '', completed: false }
        ]
    },
    {
        id: 'CF-2024-880',
        customerName: 'Lê Văn C',
        phone: '0923456789',
        email: 'levanc@example.com',
        address: '789 Võ Văn Tần, Q3, TP.HCM',
        placedDate: 'June 24, 2024',
        placedTime: '11:45 AM',
        status: 'completed',
        paymentStatus: 'PAID ONLINE',
        items: [
            { name: 'Cơm Sườn Bì Chả', quantity: 3, price: 55000, total: 165000 }
        ],
        subtotal: 165000,
        shippingFee: 10000,
        total: 175000,
        driver: 'Hoàng Nam',
        driverPhone: '0976543210',
        estimatedTime: 'Đã giao',
        timeline: [
            { status: 'Accepted', time: '11:45 AM', completed: true },
            { status: 'Packing', time: '11:50 AM', completed: true },
            { status: 'Delivering', time: '12:00 PM', completed: true },
            { status: 'Completed', time: '12:25 PM', completed: true }
        ]
    }
];

// Mock data for Payment History
export const paymentHistory = [{
        id: 'DH-2034',
        invoiceCode: '#CF-2024-882',
        tableArea: 'Bàn T02 / Tầng trệt',
        time: '18:30',
        timeLabel: 'Today',
        total: 1250000,
        paymentMethod: 'Chuyển khoản',
        status: 'paid',
        staff: 'Hải Nguyên',
        staffAvatar: 'H',
        customerNote: 'Khách yêu cầu hóa đơn công ty'
    },
    {
        id: 'DH-2033',
        invoiceCode: '#CF-2024-881',
        tableArea: 'Bàn V01 / VIP Room',
        time: '18:15',
        timeLabel: 'Today',
        total: 3400000,
        paymentMethod: 'Thẻ Visa',
        status: 'paid',
        staff: 'Thảo Lê',
        staffAvatar: 'T'
    },
    {
        id: 'DH-2032',
        invoiceCode: '#CF-2024-880',
        tableArea: 'Bàn T05 / Tầng trệt',
        time: '17:45',
        timeLabel: 'Today',
        total: 450000,
        paymentMethod: 'Tiền mặt',
        status: 'paid',
        staff: 'Minh Tuấn',
        staffAvatar: 'M'
    },
    {
        id: 'DH-2031',
        invoiceCode: '#CF-2024-879',
        tableArea: 'Bàn T08 / Tầng lửng',
        time: '17:30',
        timeLabel: 'Today',
        total: 890000,
        paymentMethod: 'Chuyển khoản',
        status: 'paid',
        staff: 'Hải Nguyên',
        staffAvatar: 'H'
    },
    {
        id: 'DH-2030',
        invoiceCode: '#CF-2024-878',
        tableArea: 'Mang về / Takeaway',
        time: '17:10',
        timeLabel: 'Today',
        total: 120000,
        paymentMethod: 'Tiền mặt',
        status: 'paid',
        staff: 'An Vũ',
        staffAvatar: 'A'
    }
];

// Payment statistics
export const paymentStats = {
    todayRevenue: 12850000,
    todayChange: '+12.5%',
    todayOrders: 56,
    ordersChange: '+8.2%',
    avgTransaction: 229464,
    paymentMethods: [
        { method: 'Chuyển khoản', percentage: 45, count: 25, color: '#ec4899' },
        { method: 'Tiền mặt', percentage: 35, count: 20, color: '#10b981' },
        { method: 'Thẻ', percentage: 20, count: 11, color: '#6366f1' }
    ]
};

// Order statistics
export const orderStats = {
    totalOrders: 56,
    pending: 12,
    preparing: 18,
    served: 15,
    completed: 11
};

// Get unique areas from table orders
export const getUniqueAreas = (orders) => {
    const areas = [...new Set(orders.map(order => order.area))];
    return areas.sort();
};

// Get total number of order rounds across all tables
export const getTotalOrderRounds = (orders) => {
    return orders.reduce((sum, table) => sum + table.orderRounds.length, 0);
};
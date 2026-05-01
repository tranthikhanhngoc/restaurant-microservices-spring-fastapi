// Mock data for Website Orders with 6-status workflow and GPS integration
// Status flow: ordered → received → processing → processed → delivering → delivered

export const websiteOrders = [
    // {
    //     id: 'CF-2024-882',
    //     customerName: 'Nguyễn Văn A',
    //     phone: '0901234567',
    //     email: 'nguyenvana@example.com',
    //     address: '123 Lê Lợi Street, Bến Thành Ward, District 1, Ho Chi Minh City',
    //     gps: { lat: 10.7727, lng: 106.6980 }, // Customer location
    //     placedDate: 'June 24, 2024',
    //     placedTime: '5m ago',
    //     status: 'ordered', // ordered, received, processing, processed, delivering, delivered
    //     paymentStatus: 'COD',
    //     items: [
    //         { name: 'Classic Beef Burger', description: 'Extra Cheese, No Onion', quantity: 2, price: 85000, total: 170000 },
    //         { name: 'Coca Cola', description: 'Medium size', quantity: 1, price: 20000, total: 20000 }
    //     ],
    //     subtotal: 190000,
    //     shippingFee: 15000,
    //     total: 205000,
    //     driver: null,
    //     driverPhone: null,
    //     driverGps: null,
    //     estimatedTime: 'Chờ xác nhận',
    //     customerNote: 'Please deliver to the back door. The front gate is locked. Call me when arriving.',
    //     timeline: [
    //         { status: 'Ordered', time: '12:45 PM', completed: true },
    //         { status: 'Received', time: '', completed: false },
    //         { status: 'Processing', time: '', completed: false },
    //         { status: 'Processed', time: '', completed: false },
    //         { status: 'Delivering', time: '', completed: false },
    //         { status: 'Delivered', time: '', completed: false }
    //     ]
    // },
    // {
    //     id: 'CF-2024-891',
    //     customerName: 'Trần Thị B',
    //     phone: '0912345678',
    //     email: 'tranthib@example.com',
    //     address: '456 Nguyễn Huệ, Q1, TP.HCM',
    //     gps: { lat: 10.7753, lng: 106.7012 },
    //     placedDate: 'June 24, 2024',
    //     placedTime: '10m ago',
    //     status: 'received',
    //     paymentStatus: 'PAID ONLINE',
    //     items: [
    //         { name: 'Phở Bò Đặc Biệt', description: '', quantity: 2, price: 65000, total: 130000 },
    //         { name: 'Chả giò', quantity: 1, price: 35000, total: 35000 }
    //     ],
    //     subtotal: 165000,
    //     shippingFee: 12000,
    //     total: 177000,
    //     driver: null,
    //     driverPhone: null,
    //     driverGps: null,
    //     estimatedTime: 'Đang chuẩn bị',
    //     customerNote: null,
    //     timeline: [
    //         { status: 'Ordered', time: '12:30 PM', completed: true },
    //         { status: 'Received', time: '12:31 PM', completed: true },
    //         { status: 'Processing', time: '', completed: false },
    //         { status: 'Processed', time: '', completed: false },
    //         { status: 'Delivering', time: '', completed: false },
    //         { status: 'Delivered', time: '', completed: false }
    //     ]
    // },
    // {
    //     id: 'CF-2024-880',
    //     customerName: 'Lê Văn C',
    //     phone: '0923456789',
    //     email: 'levanc@example.com',
    //     address: '789 Võ Văn Tần, Q3, TP.HCM',
    //     gps: { lat: 10.7780, lng: 106.6920 },
    //     placedDate: 'June 24, 2024',
    //     placedTime: '26m ago',
    //     status: 'processing',
    //     paymentStatus: 'PAID ONLINE',
    //     items: [
    //         { name: 'Cơm Sườn Bì Chả', quantity: 3, price: 55000, total: 165000 }
    //     ],
    //     subtotal: 165000,
    //     shippingFee: 10000,
    //     total: 175000,
    //     driver: null,
    //     driverPhone: null,
    //     driverGps: null,
    //     estimatedTime: 'Đang nấu',
    //     customerNote: null,
    //     timeline: [
    //         { status: 'Ordered', time: '11:45 AM', completed: true },
    //         { status: 'Received', time: '11:46 AM', completed: true },
    //         { status: 'Processing', time: '11:50 AM', completed: true },
    //         { status: 'Processed', time: '', completed: false },
    //         { status: 'Delivering', time: '', completed: false },
    //         { status: 'Delivered', time: '', completed: false }
    //     ]
    // },
    // {
    //     id: 'CF-2024-879',
    //     customerName: 'Phạm Minh D',
    //     phone: '0934567890',
    //     email: 'phamminhd@example.com',
    //     address: '321 Pasteur, Q1, TP.HCM',
    //     gps: { lat: 10.7810, lng: 106.6970 },
    //     placedDate: 'June 24, 2024',
    //     placedTime: '35m ago',
    //     status: 'processed',
    //     paymentStatus: 'COD',
    //     items: [
    //         { name: 'Bánh mì thịt nướng', quantity: 4, price: 25000, total: 100000 },
    //         { name: 'Cà phê sữa đá', quantity: 2, price: 20000, total: 40000 }
    //     ],
    //     subtotal: 140000,
    //     shippingFee: 8000,
    //     total: 148000,
    //     driver: null,
    //     driverPhone: null,
    //     driverGps: null,
    //     estimatedTime: 'Sẵn sàng giao',
    //     customerNote: null,
    //     timeline: [
    //         { status: 'Ordered', time: '11:30 AM', completed: true },
    //         { status: 'Received', time: '11:31 AM', completed: true },
    //         { status: 'Processing', time: '11:35 AM', completed: true },
    //         { status: 'Processed', time: '11:50 AM', completed: true },
    //         { status: 'Delivering', time: '', completed: false },
    //         { status: 'Delivered', time: '', completed: false }
    //     ]
    // },
    // {
    //     id: 'CF-2024-878',
    //     customerName: 'Hoàng Thị E',
    //     phone: '0945678901',
    //     email: 'hoangthie@example.com',
    //     address: '555 Điện Biên Phủ, Q3, TP.HCM',
    //     gps: { lat: 10.7850, lng: 106.6890 },
    //     placedDate: 'June 24, 2024',
    //     placedTime: '45m ago',
    //     status: 'delivering',
    //     paymentStatus: 'PAID ONLINE',
    //     items: [
    //         { name: 'Pizza hải sản', quantity: 1, price: 280000, total: 280000 },
    //         { name: 'Salad Caesar', quantity: 1, price: 95000, total: 95000 }
    //     ],
    //     subtotal: 375000,
    //     shippingFee: 18000,
    //     total: 393000,
    //     driver: 'Minh Tuấn',
    //     driverPhone: '0987654321',
    //     driverGps: { lat: 10.7820, lng: 106.6930 }, // Driver current position
    //     estimatedTime: '1.3km away',
    //     customerNote: null,
    //     timeline: [
    //         { status: 'Ordered', time: '11:15 AM', completed: true },
    //         { status: 'Received', time: '11:16 AM', completed: true },
    //         { status: 'Processing', time: '11:20 AM', completed: true },
    //         { status: 'Processed', time: '11:40 AM', completed: true },
    //         { status: 'Delivering', time: '11:45 AM', completed: true },
    //         { status: 'Delivered', time: 'Estimated 12:10 PM', completed: false }
    //     ]
    // },
    // {
    //     id: 'CF-2024-877',
    //     customerName: 'Vũ Quốc F',
    //     phone: '0956789012',
    //     email: 'vuquocf@example.com',
    //     address: '888 Hai Bà Trưng, Q1, TP.HCM',
    //     gps: { lat: 10.7740, lng: 106.7050 },
    //     placedDate: 'June 24, 2024',
    //     placedTime: '1h ago',
    //     status: 'delivered',
    //     paymentStatus: 'COD',
    //     items: [
    //         { name: 'Bún bò Huế', quantity: 2, price: 70000, total: 140000 },
    //         { name: 'Nem nướng', quantity: 1, price: 45000, total: 45000 }
    //     ],
    //     subtotal: 185000,
    //     shippingFee: 12000,
    //     total: 197000,
    //     driver: 'Hoàng Nam',
    //     driverPhone: '0976543210',
    //     driverGps: null,
    //     estimatedTime: 'Đã giao',
    //     customerNote: null,
    //     timeline: [
    //         { status: 'Ordered', time: '10:45 AM', completed: true },
    //         { status: 'Received', time: '10:46 AM', completed: true },
    //         { status: 'Processing', time: '10:50 AM', completed: true },
    //         { status: 'Processed', time: '11:05 AM', completed: true },
    //         { status: 'Delivering', time: '11:10 AM', completed: true },
    //         { status: 'Delivered', time: '11:35 AM', completed: true }
    //     ]
    // }
];

// Restaurant location (for map center and distance calculations)
// Trường Đại học Cần Thơ
export const restaurantLocation = {
    lat: 10.0285,
    lng: 105.7718,
    name: 'Nhà hàng / Trường Đại học Cần Thơ',
    address: 'Trung tâm Học liệu, Trường Đại học Cần Thơ'
};

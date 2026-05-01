// ─── Mock data cho Shipper role ────────────────────────────────────────────────

export const mockShipperStats = {
    revenue: 850000,
    totalOrders: 24,
    shippingFee: 350000,
    totalIncome: 1250000,
};

export const mockPendingOrders = [
    {
        id: 'CF-1024',
        orderNumber: '#CF-1024',
        customer: 'Cửa hàng Certified Flavor',
        pickupAddress: 'Certified Flavor – CN Quận 1\n12A Lô Lý, Bôi Nghị, Q1',
        deliveryAddress: 'Toà nhà Bitexco\n2 Hải Triều Bôi Nghị, Q1',
        distance: '3.7km',
        estTime: '~25 phút',
        fee: 245000,
        status: 'pending',
        priority: true,
        items: ['Phở bò tái', '2× Cơm tấm sườn', 'Trà sữa'],
    },
    {
        id: 'CF-1026',
        orderNumber: '#CF-1026',
        customer: 'Khách hàng online',
        pickupAddress: 'Certified Flavor – CN Quận 3\n45 Trần Phú, Q3',
        deliveryAddress: 'Vincom Center Quận 1\n72 Lê Thánh Tôn, Q1',
        distance: '2.1km',
        estTime: '~15 phút',
        fee: 180000,
        status: 'pending',
        priority: false,
        items: ['Bánh mì pate', 'Nước cam'],
    },
];

export const mockDeliveryOrder = {
    id: 'CF-1023',
    orderNumber: '#CF-1023',
    customer: 'Nguyễn Minh Tuấn',
    pickupAddress: 'GamFood Flavor – CN Quận 0\n45 Street Blvd, Q0',
    deliveryAddress: 'Landmark 81\n720A Nam Kỳ Khởi Nghĩa, F. 22, Bình Thạnh',
    distance: '6.3km',
    estTime: '~35 phút',
    fee: 320000,
    status: 'delivering',
    phone: '0901 234 567',
    note: 'Giao tận tay, gọi trước 5 phút',
};

export const mockHistory = [
    { id: 'CF-1020', customer: 'Lê Van B', address: 'Quận 1', fee: 150000, time: '14:30', duration: '22 phút', status: 'completed' },
    { id: 'CF-1019', customer: 'Trần Thị C', address: 'Bình Thạnh', fee: 200000, time: '13:15', duration: '28 phút', status: 'completed' },
    { id: 'CF-1018', customer: 'Phạm D', address: 'Quận 3', fee: 175000, time: '12:50', duration: '18 phút', status: 'completed' },
    { id: 'CF-1017', customer: 'Hoàng E', address: 'Gò Vấp', fee: 280000, time: '11:40', duration: '35 phút', status: 'completed' },
    { id: 'CF-1016', customer: 'Vũ F', address: 'Tân Bình', fee: 195000, time: '10:20', duration: '24 phút', status: 'failed' },
];

export const trendData = [
    { day: 'Mon', value: 3 },
    { day: 'Tue', value: 5 },
    { day: 'Wed', value: 4 },
    { day: 'Thu', value: 7 },
    { day: 'Fri', value: 6 },
    { day: 'Sat', value: 8 },
    { day: 'Sun', value: 4 },
];

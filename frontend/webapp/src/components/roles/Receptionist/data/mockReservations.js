// Mock reservation data for the receptionist reservation calendar
export const mockReservations = [
    {
        id: 'RES001',
        customerName: 'Nguyễn Văn An',
        phone: '0901234567',
        email: 'nguyenvanan@email.com',
        date: '2026-02-06',
        time: '12:00',
        partySize: 4,
        tableNumber: 'A1',
        areaName: 'Khu vực VIP',
        status: 'confirmed', // pending, confirmed, seated, completed, cancelled
        specialRequests: 'Cần ghế trẻ em',
        createdAt: '2026-02-05T10:30:00',
        notes: ''
    },
    {
        id: 'RES002',
        customerName: 'Trần Thị Bình',
        phone: '0912345678',
        email: 'tranthib@email.com',
        date: '2026-02-06',
        time: '13:30',
        partySize: 2,
        tableNumber: 'B3',
        areaName: 'Sân vườn',
        status: 'pending',
        specialRequests: 'Bàn gần cửa sổ',
        createdAt: '2026-02-06T09:15:00',
        notes: 'Khách hàng VIP'
    },
    {
        id: 'RES003',
        customerName: 'Lê Minh Cường',
        phone: '0923456789',
        email: 'leminhcuong@email.com',
        date: '2026-02-06',
        time: '18:00',
        partySize: 6,
        tableNumber: 'V2',
        areaName: 'Khu vực VIP',
        status: 'confirmed',
        specialRequests: 'Sinh nhật, cần bánh kem',
        createdAt: '2026-02-04T14:20:00',
        notes: 'Đã chuẩn bị bánh kem'
    },
    {
        id: 'RES004',
        customerName: 'Phạm Thu Hà',
        phone: '0934567890',
        email: 'phamthuha@email.com',
        date: '2026-02-06',
        time: '19:30',
        partySize: 3,
        tableNumber: 'C5',
        areaName: 'Trong nhà',
        status: 'seated',
        specialRequests: '',
        createdAt: '2026-02-06T11:00:00',
        notes: 'Đã đến và ngồi'
    },
    {
        id: 'RES005',
        customerName: 'Hoàng Văn Đức',
        phone: '0945678901',
        email: 'hoangvanduc@email.com',
        date: '2026-02-06',
        time: '20:00',
        partySize: 8,
        tableNumber: 'V1',
        areaName: 'Khu vực VIP',
        status: 'confirmed',
        specialRequests: 'Tiệc công ty, cần máy chiếu',
        createdAt: '2026-02-03T16:45:00',
        notes: 'Đã xác nhận máy chiếu'
    },
    {
        id: 'RES006',
        customerName: 'Võ Thị Em',
        phone: '0956789012',
        email: 'vothiem@email.com',
        date: '2026-02-07',
        time: '12:30',
        partySize: 2,
        tableNumber: 'B1',
        areaName: 'Sân vườn',
        status: 'confirmed',
        specialRequests: 'Ăn chay',
        createdAt: '2026-02-06T08:30:00',
        notes: ''
    },
    {
        id: 'RES007',
        customerName: 'Đặng Minh Giang',
        phone: '0967890123',
        email: 'dangminhgiang@email.com',
        date: '2026-02-07',
        time: '18:30',
        partySize: 4,
        tableNumber: 'A3',
        areaName: 'Khu vực VIP',
        status: 'pending',
        specialRequests: '',
        createdAt: '2026-02-06T13:20:00',
        notes: ''
    },
    {
        id: 'RES008',
        customerName: 'Bùi Văn Hùng',
        phone: '0978901234',
        email: 'buivanhung@email.com',
        date: '2026-02-05',
        time: '19:00',
        partySize: 5,
        tableNumber: 'C2',
        areaName: 'Trong nhà',
        status: 'completed',
        specialRequests: '',
        createdAt: '2026-02-04T10:00:00',
        notes: 'Hoàn thành, khách hài lòng'
    },
    {
        id: 'RES009',
        customerName: 'Ngô Thị Lan',
        phone: '0989012345',
        email: 'ngothilan@email.com',
        date: '2026-02-08',
        time: '13:00',
        partySize: 3,
        tableNumber: 'B2',
        areaName: 'Sân vườn',
        status: 'confirmed',
        specialRequests: 'Không hành, không tỏi',
        createdAt: '2026-02-06T07:45:00',
        notes: ''
    },
    {
        id: 'RES010',
        customerName: 'Trương Văn Khoa',
        phone: '0990123456',
        email: 'truongvankhoa@email.com',
        date: '2026-02-06',
        time: '14:00',
        partySize: 2,
        tableNumber: 'A2',
        areaName: 'Khu vực VIP',
        status: 'cancelled',
        specialRequests: '',
        createdAt: '2026-02-05T15:30:00',
        notes: 'Khách hủy vào sáng nay'
    }
];

// Helper functions
export const getReservationsByDate = (date) => {
    return mockReservations.filter(res => res.date === date);
};

export const getReservationsByStatus = (status) => {
    return mockReservations.filter(res => res.status === status);
};

export const getTodayReservations = () => {
    const today = new Date().toISOString().split('T')[0];
    return getReservationsByDate(today);
};

export const getReservationStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const todayReservations = getReservationsByDate(today);

    return {
        total: mockReservations.length,
        today: todayReservations.length,
        pending: mockReservations.filter(r => r.status === 'pending').length,
        confirmed: mockReservations.filter(r => r.status === 'confirmed').length,
        seated: mockReservations.filter(r => r.status === 'seated').length,
        completed: mockReservations.filter(r => r.status === 'completed').length,
        cancelled: mockReservations.filter(r => r.status === 'cancelled').length
    };
};

import axios from 'axios';

// --- CẤU HÌNH AXIOS RIÊNG CHO TABLE SERVICE ---
const tableAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/tables`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 0,
});

// --- CẤU HÌNH AXIOS CHO RESERVATION SERVICE (Dùng cho Aggregator) ---
const reservationAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/reservations`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});

// --- SHARED INTERCEPTORS LOGIC ---
const setupInterceptors = (axiosInstance) => {
    // Request Interceptor
    axiosInstance.interceptors.request.use(
        (config) => {
            const token = localStorage.getItem('token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            try {
                const userStr = localStorage.getItem('user');
                if (userStr) {
                    const user = JSON.parse(userStr);
                    config.headers['X-User-Id'] = user.userId || user.id || '';
                    config.headers['X-User-Role'] = (user.role || 'CUSTOMER').toUpperCase();
                }
            } catch (e) { /* ignore */ }
            return config;
        },
        (error) => Promise.reject(error)
    );

    // Response Interceptor
    axiosInstance.interceptors.response.use(
        (response) => response,
        (error) => {
            if (error.response?.status === 401) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            }
            return Promise.reject(error);
        }
    );
};

// Áp dụng interceptors cho các instance
setupInterceptors(tableAxios);
setupInterceptors(reservationAxios);

// --- API KHU VỰC (AREAS) ---
export const areasAPI = {
    // Lấy tất cả khu vực
    getAll: async (includeInactive = false) => {
        const response = await tableAxios.get(`/areas?includeInactive=${includeInactive}`);
        return response.data;
    },

    // Lấy chi tiết một khu vực theo ID
    getById: async (id) => {
        const response = await tableAxios.get(`/areas/${id}`);
        return response.data;
    },

    // Lấy thống kê / phân tích khu vực (dùng cho dashboard)
    getAnalytics: async () => {
        const response = await tableAxios.get('/areas/analytics');
        return response.data;
    },

    // Tạo khu vực mới (hỗ trợ upload ảnh nếu dùng FormData)
    create: async (areaData) => {
        const headers = areaData instanceof FormData
            ? { 'Content-Type': 'multipart/form-data' }
            : {};
        const response = await tableAxios.post('/areas', areaData, { headers });
        return response.data;
    },

    // Cập nhật khu vực (cũng hỗ trợ upload ảnh mới)
    update: async (id, areaData) => {
        const headers = areaData instanceof FormData
            ? { 'Content-Type': 'multipart/form-data' }
            : {};
        const response = await tableAxios.put(`/areas/${id}`, areaData, { headers });
        return response.data;
    },

    // Khóa khu vực theo ID (soft delete)
    delete: async (id) => {
        await tableAxios.delete(`/areas/${id}`);
    },

    // Mở khóa khu vực
    unlock: async (id) => {
        await tableAxios.patch(`/areas/${id}/unlock`);
    }
};

// --- API BÀN ĂN (TABLES) ---
export const tablesAPI = {
    // Lấy tất cả bàn
    getAll: async () => {
        const response = await tableAxios.get('');
        return response.data;
    },

    // Lấy tất cả bàn với trạng thái tổng hợp (Computed Status)
    // Gọi sang reservation-service (Aggregator)
    getAggregatedStatus: async () => {
        const response = await reservationAxios.get('/tables/aggregated-status');
        return response.data;
    },

    // Lấy chi tiết một bàn theo ID
    getById: async (id) => {
        const response = await tableAxios.get(`/${id}`);
        return response.data;
    },

    // Lấy danh sách bàn theo khu vực
    getByArea: async (areaId) => {
        const response = await tableAxios.get(`/area/${areaId}`);
        return response.data;
    },

    // Lấy bàn theo trạng thái (available, occupied, reserved...)
    getByStatus: async (status) => {
        const response = await tableAxios.get(`/status/${status}`);
        return response.data;
    },

    // Lấy thông tin bàn qua mã QR (dùng cho khách quét QR)
    getByQrCode: async (qrCodeToken) => {
        const response = await tableAxios.get(`/qr/${qrCodeToken}`);
        return response.data;
    },

    // Tạo bàn mới
    create: async (tableData) => {
        const response = await tableAxios.post('', tableData);
        return response.data;
    },

    // Cập nhật thông tin bàn
    update: async (id, tableData) => {
        const response = await tableAxios.put(`/${id}`, tableData);
        return response.data;
    },

    // Cập nhật trạng thái bàn (available → occupied → reserved...)
    updateStatus: async (id, status) => {
        const response = await tableAxios.patch(`/${id}/status`, { status });
        return response.data;
    },

    // Xóa bàn
    delete: async (id) => {
        await tableAxios.delete(`/${id}`);
    },

    // Khởi tạo lưới bàn cho một khu vực (dùng khi tạo khu vực mới hoặc reset layout)
    initializeGrid: async (areaId, gridData) => {
        const response = await tableAxios.post(`/area/${areaId}/initialize`, gridData);
        return response.data;
    },

    // Lấy thống kê tổng quan về bàn (dùng cho dashboard)
    getAnalytics: async () => {
        const response = await tableAxios.get('/analytics/summary');
        return response.data;
    },

    // Tạo lại QR code token cho bàn
    regenerateQr: async (id) => {
        const response = await tableAxios.patch(`/${id}/regenerate-qr`);
        return response.data;
    },

    /**
     * Kết nối bàn qua QR code
     * Gọi khi khách quét QR tại bàn từ /scan-table
     * Flow: xác thực token → OCCUPIED → Kafka → order-service tạo DINE_IN Order
     * @param {string} tableId - ID bàn (phần đầu của QR: tableId|token)
     * @param {string} qrCodeToken - Token (phần sau của QR: tableId|token)
     * @returns {{ tableId, tableName, areaName, message }}
     */
    connectTable: async (tableId, qrCodeToken, customerId = null, customerName = null) => {
        const response = await tableAxios.post(`/${tableId}/connect`, { 
            qrCodeToken,
            customerId,
            customerName
        });
        return response.data;
    }
};

// --- API LOẠI BÀN (CATEGORIES - TABLE TYPES) ---
export const categoriesAPI = {
    // Lấy tất cả loại bàn (vuông, tròn, VIP, dài...)
    getAll: async () => {
        const response = await tableAxios.get('/categories');
        return response.data;
    },

    // Lấy chi tiết một loại bàn
    getById: async (id) => {
        const response = await tableAxios.get(`/categories/${id}`);
        return response.data;
    },

    // Tạo loại bàn mới
    create: async (categoryData) => {
        const response = await tableAxios.post('/categories', categoryData);
        return response.data;
    },

    // Cập nhật loại bàn
    update: async (id, categoryData) => {
        const response = await tableAxios.put(`/categories/${id}`, categoryData);
        return response.data;
    },

    // Xóa loại bàn
    delete: async (id) => {
        await tableAxios.delete(`/categories/${id}`);
    }
};

// --- HÀM CHUYỂN ĐỔI DỮ LIỆU TỪ BACKEND → FRONTEND FORMAT ---
// Dùng để đồng bộ cấu trúc dữ liệu giữa backend và giao diện

// Chuyển đổi dữ liệu khu vực từ backend sang format frontend
export const transformArea = (backendArea) => ({
    id: backendArea.id,
    name: backendArea.name,
    description: backendArea.description || '',
    tables: backendArea.tableCount || 0,
    icon: backendArea.name?.charAt(0)?.toUpperCase() || 'A',
    color: backendArea.color || 'orange',
    usage: backendArea.usagePercentage || 0, // % sử dụng (tính từ backend nếu có)
    sortOrder: backendArea.sortOrder || 0,
    imageUrl: backendArea.imageUrl || null,
    isActive: backendArea.isActive !== undefined ? backendArea.isActive : (backendArea.active !== undefined ? backendArea.active : true)
});

// Chuyển đổi dữ liệu bàn từ backend sang format frontend
export const transformTable = (backendTable, areas = []) => {
    const area = areas.find(a => a.id === backendTable.areaId);
    return {
        id: backendTable.id,
        name: backendTable.name,
        area: area?.name || 'Chưa phân khu',
        areaId: backendTable.areaId,
        areaName: area?.name || 'Chưa phân khu',
        floor: area?.name || 'Chưa phân khu', // Tạm dùng tên khu vực làm tầng
        capacity: backendTable.capacity || 4,
        minCapacity: 1,
        maxCapacity: backendTable.capacity || 4,
        status: backendTable.status ? (backendTable.status === 'DIRTY' ? 'available' : backendTable.status.toLowerCase()) : 'available',
        isVIP: backendTable.isVip || backendTable.categoryId != null,
        tableType: backendTable.tableType?.toLowerCase() || 'square',
        qrCodeToken: backendTable.qrCodeToken || '',  // Raw token for QR generation
        qrCode: backendTable.qrCodeToken
            ? `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`${backendTable.id}|${backendTable.qrCodeToken}`)}`
            : null,
        categoryId: backendTable.categoryId
    };
};

// Chuyển đổi loại bàn (category) từ backend sang format frontend
export const transformCategory = (backendCategory) => ({
    id: backendCategory.id,
    name: backendCategory.name,
    description: backendCategory.description || '',
    icon: backendCategory.icon || 'square',
    defaultCapacity: backendCategory.defaultCapacity || 4,
    color: backendCategory.color || '#3b82f6',
    surchargeType: backendCategory.surchargeType || 'none',
    surchargeValue: backendCategory.surchargeValue || 0
});

// --- EXPORT TẤT CẢ DỄ DÙNG ---
// Cách dùng: import tableAPI from '...'; tableAPI.areas.getAll()
export default {
    areas: areasAPI,
    tables: tablesAPI,
    categories: categoriesAPI,
    transformArea,
    transformTable,
    transformCategory
};
import axios from 'axios';

// --- CẤU HÌNH AXIOS INSTANCE ---
const hrAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/hr-shifts`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000, 
});

// --- REQUEST INTERCEPTOR (Tự động thêm token từ localStorage nếu có) ---
hrAxios.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token && !config.headers.Authorization) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// --- RESPONSE INTERCEPTOR ---
hrAxios.interceptors.response.use(
    (response) => response, 
    (error) => {
        const status = error.response?.status;
        if (status === 401) console.error("Lỗi 401: Unauthorized");
        return Promise.reject(error);
    }
);

/**
 * Helper lấy Header Auth
 */
const getAuthHeaders = (token) => {
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

// --- 1. ĐỊNH NGHĨA API NHÂN VIÊN ---
export const employeesAPI = {
    getAll: async (token = null) => {
        const response = await hrAxios.get('/employees', getAuthHeaders(token));
        return response.data;
    },

    // Lấy profile nhân viên từ MongoDB theo authUserId (thay vì lặp qua toàn bộ danh sách)
    getProfileByAuthId: async (authUserId, token = null) => {
        const response = await hrAxios.get(`/employees/profile/${authUserId}`, getAuthHeaders(token));
        return response.data;
    },

    create: async (employeeData, token = null) => {
        const response = await hrAxios.post('/employees/create-with-clerk', employeeData, getAuthHeaders(token));
        return response.data; 
    },

    bulkCreate: async (dataList, token = null) => {
        const response = await hrAxios.post('/employees/bulk-create', dataList, getAuthHeaders(token));
        return response.data;
    },

    delete: async (id, token = null) => {
        const response = await hrAxios.delete(`/employees/${id}`, getAuthHeaders(token));
        return response.data;
    },

};

// --- 2. ĐỊNH NGHĨA API LỊCH TRÌNH ---
export const schedulesAPI = {
    getByMonth: async (month, year, employeeId = null) => {
        const params = { month, year };
        if (employeeId) params.employeeId = employeeId;
        const response = await hrAxios.get('/schedules', { 
            params
        });
        return response.data; 
    },
    create: async (scheduleData) => {
        const response = await hrAxios.post('/schedules', scheduleData);
        return response.data;
    },
    delete: async (id) => {
        const response = await hrAxios.delete(`/schedules/${id}`);
        return response.data;
    },
    checkIn: async (id) => {
        const response = await hrAxios.patch(`/schedules/${id}/checkin`, {});
        return response.data;
    },
    checkInPublic: async (id) => {
        // Gọi thẳng endpoint không cần JWT
        const response = await hrAxios.patch(`/schedules/${id}/checkin-public`, {});
        return response.data;
    },
    requestLeave: async (id, reason) => {
        const response = await hrAxios.post(`/schedules/${id}/request-cancel`, { reason });
        return response.data;
    },
    approveLeave: async (id) => {
        const response = await hrAxios.post(`/schedules/${id}/approve-cancel`, {});
        return response.data;
    }
};

// --- EXPORT CHÍNH ---
export const hrAPI = {
    employees: employeesAPI,
    schedules: schedulesAPI,
    // ...
};

export default hrAPI;
import axios from 'axios';

const reviewAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/reviews`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
});

// Interceptor: Gắn Token + X-User-Id
reviewAxios.interceptors.request.use(
    async (config) => {
        // Chỉ lấy token từ localStorage nếu config.headers.Authorization CHƯA được đặt trước (ví dụ từ phương thức create)
        if (!config.headers.Authorization) {
            const token = localStorage.getItem('token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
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

export const reviewAPI = {
    getAll: async () => {
        const response = await reviewAxios.get('/all');
        return response.data;
    },

    getByMenuItemId: async (menuItemId) => {
        const response = await reviewAxios.get(`/${menuItemId}`);
        return response.data;
    },

    getStats: async (menuItemId) => {
        const response = await reviewAxios.get(`/${menuItemId}/stats`);
        return response.data;
    },

    create: async (reviewData, token) => {
        // Hỗ trợ truyền auth token (từ Clerk)
        const config = {};
        if (token) {
            config.headers = { Authorization: `Bearer ${token}` };
        }
        const response = await reviewAxios.post('', reviewData, config);
        return response.data;
    },

    update: async (id, reviewData, token) => {
        const config = {};
        if (token) {
            config.headers = { Authorization: `Bearer ${token}` };
        }
        const response = await reviewAxios.put(`/${id}`, reviewData, config);
        return response.data;
    },

    reply: async (id, adminReply, token) => {
        const config = {};
        if (token) {
            config.headers = { Authorization: `Bearer ${token}` };
        }
        const response = await reviewAxios.put(`/${id}/reply`, { adminReply }, config);
        return response.data;
    },

    delete: async (id, token) => {
        const config = {};
        if (token) {
            config.headers = { Authorization: `Bearer ${token}` };
        }
        const response = await reviewAxios.delete(`/${id}`, config);
        return response.data;
    },

    uploadImage: async (file, token) => {
        const formData = new FormData();
        formData.append('file', file);
        const config = {
            headers: { 'Content-Type': 'multipart/form-data' },
        };
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        const response = await reviewAxios.post('/upload', formData, config);
        return response.data;
    },
};

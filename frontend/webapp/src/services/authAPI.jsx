import axios from 'axios';

// --- NHÓM 1: KHỞI TẠO & CẤU HÌNH ---
const authAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/auth`,
    headers: { 'Content-Type': 'application/json' },
});

// --- NHÓM 2: XỬ LÝ TỰ ĐỘNG (INTERCEPTORS) ---

// Tự động gắn Token vào mọi yêu cầu gửi đi
authAxios.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// Xử lý tập trung khi Token hết hạn (Lỗi 401)
authAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

// --- NHÓM 3: CÁC HÀM GỌI API CHÍNH ---
export const authAPI = {
    // Đăng ký tài khoản mới & lưu Token
    register: async (userData) => {
        const response = await authAxios.post('/register', userData);
        if (response.data?.data?.token) {
            localStorage.setItem('token', response.data.data.token);
            localStorage.setItem('user', JSON.stringify(response.data.data));
        }
        return response.data;
    },

    // Đăng nhập & lưu thông tin vào máy khách
    login: async (credentials) => {
        const response = await authAxios.post('/login', credentials);
        if (response.data?.data?.token) {
            localStorage.setItem('token', response.data.data.token);
            localStorage.setItem('user', JSON.stringify(response.data.data));
        }
        return response.data;
    },

    // Đăng xuất (Xóa bộ nhớ cục bộ)
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    },

    // --- NHÓM 4: CÁC HÀM TIỆN ÍCH (UTILITIES) ---

    // Kiểm tra và lấy thông tin User hiện tại
    checkAuth: () => {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        if (!token || !userStr) return null;
        try { return JSON.parse(userStr); } catch { return null; }
    },

    // Lấy dữ liệu User đang lưu trong máy
    getCurrentUser: () => {
        const userStr = localStorage.getItem('user');
        if (!userStr) return null;
        try { return JSON.parse(userStr); } catch { return null; }
    },

    // Kiểm tra xem đã đăng nhập chưa (true/false)
    isAuthenticated: () => {
        return !!localStorage.getItem('token');
    },
};

export default authAPI;
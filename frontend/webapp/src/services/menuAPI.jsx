import axios from 'axios';

// Cấu hình Axios cơ bản
const menuAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/menus`,
    headers: { 
        'Content-Type': 'application/json' 
    },
    timeout: 10000,
});

// Interceptor: Gắn Token + X-User-Id
menuAxios.interceptors.request.use(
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

export const menuAPI = {
    // 1. Lấy tất cả món (có thể lọc theo category)
    getAll: async (category = '') => {
        // Lấy thời gian hiện tại
        const timestamp = new Date().getTime(); 
        
        // Truyền thêm _t vào params. Server Java sẽ bỏ qua nó, nhưng trình duyệt sẽ hiểu là request mới.
        const response = await menuAxios.get('', { 
            params: { 
                category, 
                _t: timestamp // <--- DÒNG QUAN TRỌNG
            } 
        });
        return response.data;
    },

    // 2. Lấy chi tiết 1 món theo ID
    getById: async (id) => {
        const response = await menuAxios.get(`/${id}`);
        return response.data;
    },

    // 3. Tìm kiếm món ăn
    search: async (query) => {
        const response = await menuAxios.get('/search', { params: { q: query } });
        return response.data;
    },

    // 4. Thêm món mới
    create: async (itemData) => {
        const response = await menuAxios.post('', itemData);
        return response.data;
    },

    // 5. Cập nhật món
    update: async (id, itemData) => {
        const response = await menuAxios.put(`/${id}`, itemData);
        return response.data;
    },

    // 6. Xóa món
    delete: async (id) => {
        const response = await menuAxios.delete(`/${id}`);
        return response.data;
    },

    // --- MỚI THÊM: UPLOAD ẢNH ---
    uploadImage: async (file) => {
        const formData = new FormData();
        formData.append('file', file); 

        const token = localStorage.getItem('token');
        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/menus/upload`, formData, { headers });
        
        let url = response.data;
        // Đôi khi server trả về chuỗi có dấu nháy "" bọc ngoài
        if (typeof url === 'string' && url.startsWith('"') && url.endsWith('"')) {
            url = url.slice(1, -1);
        }
        return url; 
    }
};
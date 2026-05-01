import axios from 'axios';

// --- CHATBOT SERVICE API ---
const chatbotAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/chatbot`,
    timeout: 45000,
});

// Gắn Bearer token tự động nếu có
chatbotAxios.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// Xử lý lỗi auth (401) → xóa token
chatbotAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

const chatbotAPI = {
    /**
     * Lấy danh sách các file đã nạp vào kiến thức chatbot.
     */
    getIngestedFiles: async () => {
        const res = await chatbotAxios.get('/files');
        return res.data; // { files: [{ file_name, chunks_count, updated_at }] }
    },

    /**
     * Gửi câu hỏi đến chatbot AI.
     * Yêu cầu: đã đăng nhập (X-User-Id header được inject bởi Gateway).
     * @param {string} question - Câu hỏi của người dùng
     * @param {string|null} userId - Clerk user ID (để lưu lịch sử)
     * @param {string|null} historyContext - Ngữ cảnh lịch sử đơn hàng cá nhân
     */
    ask: async (question, userId = null, historyContext = null) => {
        const res = await chatbotAxios.post('/ask', { 
            question, 
            user_id: userId,
            history_context: historyContext
        });
        return res.data; // { answer, sources, used_fallback, menu_items }
    },

    /**
     * Lấy lịch sử hội thoại AI của 1 user.
     * @param {string} userId - Clerk user ID
     * @returns {{ user_id, conversation_id, messages: [{question, answer, createdAt}] }}
     */
    getHistory: async (userId) => {
        const res = await chatbotAxios.get('/history', { params: { user_id: userId } });
        return res.data;
    },

    /**
     * Admin upload file .docx để nạp kiến thức vào vector store.
     * Yêu cầu: role ADMIN (Gateway inject X-User-Role=ADMIN).
     * @param {File} file - File .docx
     * @returns {{ message: string, file_name: string, chunks_count: number }}
     */
    ingest: async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const res = await chatbotAxios.post('/ingest', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 120000, // 2 phút – ingest lớn có thể lâu hơn
        });
        return res.data; // { message, file_name, chunks_count }
    },

    /**
     * Admin: Đồng bộ menu từ menu-service → embed → MongoDB Atlas.
     * Yêu cầu: role ADMIN (Gateway inject X-User-Role=ADMIN).
     * @returns {{ message: string, items_synced: number }}
     */
    syncMenu: async () => {
        const res = await chatbotAxios.post('/sync-menu', null, {
            timeout: 120000, // 2 phút – embedding nhiều món có thể lâu
        });
        return res.data;
    },

    /**
     * Kiểm tra chatbot-service còn sống không.
     * @returns {{ status: string, service: string, port: number }}
     */
    health: async () => {
        const res = await chatbotAxios.get('/health');
        return res.data;
    },
};

export default chatbotAPI;
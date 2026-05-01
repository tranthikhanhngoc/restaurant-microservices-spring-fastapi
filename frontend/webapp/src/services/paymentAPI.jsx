import axios from 'axios';

// --- CẤU HÌNH AXIOS RIÊNG CHO PAYMENT SERVICE ---
const paymentAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/payments`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});

// --- REQUEST INTERCEPTOR ---
// Gắn Bearer token + X-User-Id / X-User-Role vào mọi request
// (Gateway không còn inject headers, frontend tự gửi trực tiếp)
paymentAxios.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        // Inject X-User-Id và X-User-Role từ localStorage
        try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                const extractedId = user.userId || user.id || user._id || 'unknown';
                config.headers['X-User-Id'] = extractedId;
                config.headers['X-User-Role'] = (user.role || 'CUSTOMER').toUpperCase();
                config.headers['X-User-Email'] = user.email || '';
            }
        } catch (e) { /* ignore */ }
        return config;
    },
    (error) => Promise.reject(error)
);

// --- RESPONSE INTERCEPTOR ---
// Xử lý lỗi auth (token hết hạn → xóa token)
paymentAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

const paymentAPI = {
    // Tạo thanh toán mới
    createPayment: async (data) => {
        try {
            const response = await paymentAxios.post('', {
                orderId: data.orderId,
                userId: data.userId,
                amount: data.amount,
                orderAmount: data.orderAmount,
                shippingFee: data.shippingFee,
                walletAmountUsed: data.walletAmountUsed,
                method: data.method,
                customerName: data.customerName || 'Khách vãng lai',
                description: data.description || `Thanh toán đơn hàng ${data.orderId}`,
            });
            return response.data;
        } catch (error) {
            console.error("Error creating payment:", error.response?.data || error);
            throw error;
        }
    },

    // Lấy thông tin thanh toán theo orderId
    getPaymentByOrderId: async (orderId) => {
        const response = await paymentAxios.get(`/order/${orderId}`);
        return response.data;
    },

    // Lấy thông tin thanh toán theo ID giao dịch
    getPaymentById: async (id) => {
        const response = await paymentAxios.get(`/${id}`);
        return response.data;
    },

    // Lấy tất cả giao dịch (admin)
    getAllPayments: async () => {
        const response = await paymentAxios.get('');
        return response.data;
    },

    // Gọi backend xác nhận kết quả thanh toán VNPay (callback)
    vnpayCallback: async ({ vnpTxnRef, vnpResponseCode, vnpTransactionNo }) => {
        const params = new URLSearchParams();
        params.append('vnp_TxnRef', vnpTxnRef);
        params.append('vnp_ResponseCode', vnpResponseCode);
        if (vnpTransactionNo) {
            params.append('vnp_TransactionNo', vnpTransactionNo);
        }
        const response = await paymentAxios.get(`/vnpay/callback?${params.toString()}`);
        return response.data;
    },

    // --- WALLET API ---
    getWallet: async (userId) => {
        const response = await paymentAxios.get(`/wallet/${userId}`);
        return response.data;
    },
    getWalletHistory: async (userId) => {
        const response = await paymentAxios.get(`/wallet/${userId}/history`);
        return response.data;
    },
    topupWallet: async (data) => {
        const response = await paymentAxios.post('/wallet/topup', data);
        return response.data;
    },

    // --- ADMIN APIs ---

    /**
     * Retry Kafka event cho order đã thanh toán nhưng order vẫn UNPAID.
     * Yêu cầu: role ADMIN.
     * POST /api/payments/retry-event/{orderId}
     */
    retryPaymentEvent: async (orderId) => {
        const response = await paymentAxios.post(`/retry-event/${orderId}`);
        return response.data;
    },

    /**
     * Xác nhận tiền mặt (COD) - Yêu cầu role ADMIN hoặc STAFF.
     * POST /api/payments/cod/confirm/{orderId}
     */
    confirmCod: async (orderId) => {
        const response = await paymentAxios.post(`/cod/confirm/${orderId}`);
        return response.data;
    },

    /**
     * Force cập nhật payment thành SUCCESS - Yêu cầu role ADMIN.
     * POST /api/payments/force-paid/{orderId}
     */
    forceMarkPaid: async (orderId) => {
        const response = await paymentAxios.post(`/force-paid/${orderId}`);
        return response.data;
    },

    /**
     * Lấy tất cả ví người dùng (Admin)
     * GET /api/payments/wallet/all
     */
    getAllWallets: async () => {
        const response = await paymentAxios.get('/wallet/all');
        return response.data;
    },
};

export default paymentAPI;
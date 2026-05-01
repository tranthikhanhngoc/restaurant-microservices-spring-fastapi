import axios from 'axios';

// --- CẤU HÌNH AXIOS RIÊNG CHO ORDER SERVICE ---
const orderAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/orders`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});

// --- REQUEST INTERCEPTOR ---
// Gắn Bearer token + X-User-Id / X-User-Role vào mọi request
orderAxios.interceptors.request.use(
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
                config.headers['X-User-Email'] = user.email || '';
            }
        } catch (e) { /* ignore */ }
        return config;
    },
    (error) => Promise.reject(error)
);

// --- RESPONSE INTERCEPTOR ---
orderAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

// --- CẤU HÌNH AXIOS RIÊNG CHO REPORT (Tách khỏi path /api/orders để tránh lỗi Gateway 503) ---
const reportAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/reports`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});

reportAxios.interceptors.request.use(orderAxios.interceptors.request.handlers[0].fulfilled, orderAxios.interceptors.request.handlers[0].rejected);
reportAxios.interceptors.response.use(orderAxios.interceptors.response.handlers[0].fulfilled, orderAxios.interceptors.response.handlers[0].rejected);


// ===================== CART API =====================
export const cartAPI = {
    // Lấy giỏ hàng cá nhân
    getCart: async (userId) => {
        const response = await orderAxios.get('/cart', { params: { userId } });
        return response.data;
    },

    // Thêm món vào giỏ
    addToCart: async (userId, item) => {
        const response = await orderAxios.post('/cart/items', {
            menuItemId: item.menuItemId,
            quantity: item.quantity || 1,
        }, { params: { userId } });
        return response.data;
    },

    // Cập nhật số lượng
    updateCartItem: async (userId, menuItemId, quantity) => {
        const response = await orderAxios.put(`/cart/items/${menuItemId}`, {
            menuItemId,    // backend @NotBlank yêu cầu field này trong body
            quantity
        }, { params: { userId } });
        return response.data;
    },

    // Xóa món khỏi giỏ
    removeFromCart: async (userId, menuItemId) => {
        const response = await orderAxios.delete(`/cart/items/${menuItemId}`, {
            params: { userId }
        });
        return response.data;
    },

    // Xóa toàn bộ giỏ
    clearCart: async (userId) => {
        const response = await orderAxios.delete('/cart', { params: { userId } });
        return response.data;
    },
};

// ===================== ORDER API =====================
export const orderAPI = {
    // Commit đơn hàng từ giỏ hàng
    commitOrder: async (data) => {
        const response = await orderAxios.post('', {
            orderType: data.orderType,       // DELIVERY | TAKEAWAY | DINE_IN
            tableId: data.tableId || null,
            customerId: data.customerId,
            customerName: data.customerName,
            serverId: data.serverId || null,
            serverName: data.serverName || null,
            deliveryInfo: data.deliveryInfo || null,
            note: data.note || '',
            discountCode: data.discountCode || null,
            currentLatitude: data.currentLatitude || null,
            currentLongitude: data.currentLongitude || null,
            selectedMenuItemIds: data.selectedMenuItemIds || null,
            walletAmountUsed: data.walletAmountUsed,
        });
        return response.data;
    },

    // Lấy chi tiết đơn
    getOrderById: async (orderId) => {
        const response = await orderAxios.get(`/${orderId}`);
        return response.data;
    },

    // Lấy đơn theo mã đơn
    getOrderByCode: async (orderCode) => {
        const response = await orderAxios.get(`/code/${orderCode}`);
        return response.data;
    },

    // Lịch sử đơn của khách
    getOrdersByCustomer: async (customerId) => {
        const response = await orderAxios.get(`/customer/${customerId}`);
        return response.data;
    },

    // Lấy đơn Dine-in đang hoạt động của khách (nếu có)
    getActiveDineInForCustomer: async (customerId) => {
        const response = await orderAxios.get(`/customer/${customerId}/active-dine-in`);
        return response.data;
    },

    getFavoriteItems: async (customerId) => {
        const response = await orderAxios.get(`/customer/${customerId}/favorite-items`);
        return response.data;
    },

    // Lấy đơn theo trạng thái tổng
    getOrdersByStatus: async (status) => {
        const response = await orderAxios.get(`/status/${status}`);
        return response.data;
    },

    // Đơn Dine-in đang mở (OPENING) — cho Waiter & Receptionist
    getDineInActiveOrders: async () => {
        const response = await orderAxios.get('/status/OPENING');
        return response.data;
    },

    // Đơn đang chờ thanh toán — cho Receptionist
    getPaymentWaitingOrders: async () => {
        const response = await orderAxios.get('/status/PAYMENT_WAITING');
        return response.data;
    },

    // Đơn đã thanh toán (chưa đóng) — cho Receptionist
    getPaidOrders: async () => {
        const response = await orderAxios.get('/status/PAID');
        return response.data;
    },

    // Cập nhật Tips và VAT cho đơn tại bàn
    applyCheckoutFees: async (orderId, payload) => {
        const response = await orderAxios.put(`/${orderId}/apply-checkout-fees`, payload);
        return response.data;
    },

    // Đánh dấu đã thanh toán
    markAsPaid: async (orderId, paymentId, paymentMethodStr) => {
        const response = await orderAxios.put(`/${orderId}/pay`, null, {
            params: { paymentId, paymentMethodStr }
        });
        return response.data;
    },

    // Đơn Kitchen Display — Bếp thấy (rounds CONFIRMED + COOKING)
    getKitchenOrders: async () => {
        const response = await orderAxios.get('/kitchen');
        return response.data;
    },

    // Đơn online chờ lễ tân xác nhận (PENDING_RECEPTION)
    getPendingReceptionOrders: async () => {
        const response = await orderAxios.get('/pending-reception');
        return response.data;
    },

    // Lấy tất cả đơn theo loại (DELIVERY / DINE_IN / TAKEAWAY)
    getOrdersByType: async (orderType) => {
        const response = await orderAxios.get(`/type/${orderType}`);
        return response.data;
    },

    // Tất cả đơn giao hàng online (DELIVERY) — cho trang Order Website
    getDeliveryOrders: async () => {
        const response = await orderAxios.get('/type/DELIVERY');
        return response.data;
    },

    // Cập nhật trạng thái đơn delivery
    updateDeliveryStatus: async (orderId, status) => {
        const response = await orderAxios.put(`/${orderId}/status`, { status });
        return response.data;
    },

    // ===================== STAFF WORKFLOW =====================

    /**
     * Lễ tân xác nhận đơn online
     * PENDING_RECEPTION → CONFIRMED_BY_RECEPTION
     */
    confirmByReception: async (orderId, receptionistId) => {
        const response = await orderAxios.put(`/${orderId}/confirm-reception`, null, {
            params: { receptionistId }
        });
        return response.data;
    },

    /**
     * Phục vụ xác nhận lượt gọi món
     * PENDING → CONFIRMED  (Bếp mới thấy đơn sau bước này)
     */
    confirmRoundByServer: async (orderId, roundId, serverId, serverName = '') => {
        const response = await orderAxios.put(`/${orderId}/rounds/${roundId}/confirm-server`, null, {
            params: { serverId, serverName }
        });
        return response.data;
    },

    /**
     * Cập nhật trạng thái lượt gọi món
     * Bếp: CONFIRMED → COOKING → READY
     * Phục vụ: READY → SERVING → COMPLETED
     */
    updateRoundStatus: async (orderId, roundId, status, staffId = null, staffName = '') => {
        const response = await orderAxios.put(`/${orderId}/rounds/${roundId}/status`, null, {
            params: { status, staffId, staffName }
        });
        return response.data;
    },

    /**
     * Cập nhật trạng thái tổng đơn hàng
     * VD: OPENING → PAYMENT_WAITING → PAID → CLOSED
     */
    updateOrderStatus: async (orderId, status) => {
        const response = await orderAxios.put(`/${orderId}/status`, { status });
        return response.data;
    },

    /**
     * Phục vụ yêu cầu thanh toán tại bàn
     * OPENING → PAYMENT_WAITING
     */
    requestPayment: async (orderId) => {
        const response = await orderAxios.put(`/${orderId}/status`, { status: 'PAYMENT_WAITING' });
        return response.data;
    },

    /**
     * Lễ tân xác nhận đã thanh toán (QR hoặc tiền mặt)
     * PAYMENT_WAITING → PAID (qua payment service)
     */
    confirmPayment: async (orderId, paymentId) => {
        const response = await orderAxios.put(`/${orderId}/pay`, null, {
            params: { paymentId }
        });
        return response.data;
    },

    /**
     * Đóng bàn sau khi in hóa đơn
     * PAID → CLOSED
     */
    closeOrder: async (orderId) => {
        const response = await orderAxios.put(`/${orderId}/status`, { status: 'CLOSED' });
        return response.data;
    },

    // Hủy đơn
    cancelOrder: async (orderId, reason = 'Khách hàng hủy đơn', staffId = null) => {
        const response = await orderAxios.delete(`/${orderId}`, {
            params: { reason, staffId }
        });
        return response.data;
    },

    // Xác nhận hoàn tiền (cho Lễ Tân/Quản lý)
    refundOrder: async (orderId, note = 'Đã hoàn tiền') => {
        const response = await orderAxios.put(`/${orderId}/refund`, null, {
            params: { note }
        });
        return response.data;
    },

    /**
     * Khách hàng xác nhận đã nhận hàng (DELIVERED → COMPLETED)
     * PUT /api/orders/{orderId}/confirm-delivered
     */
    confirmDelivered: async (orderId) => {
        const response = await orderAxios.put(`/${orderId}/confirm-delivered`);
        return response.data;
    },

    // Thêm lượt gọi món vào đơn Dine-in đang mở
    addOrderRound: async (orderId, customerId, note = '', selectedMenuItemIds = null, serverId = null, serverName = null) => {
        const response = await orderAxios.post(`/${orderId}/add-round`, {
            customerId,
            note,
            selectedMenuItemIds,
            serverId,
            serverName
        });
        return response.data;
    },

    /**
     * Bếp từ chối một món cụ thể trong lượt
     * Cascade: round→CANCELLED nếu hết món; order→CANCELLED nếu hết round active
     */
    cancelRoundItem: async (orderId, roundId, menuItemId, reason = '', staffId = null) => {
        const response = await orderAxios.put(
            `/${orderId}/rounds/${roundId}/items/cancel`,
            null,
            { params: { menuItemId, reason, staffId } }
        );
        return response.data;
    },

    /**
     * Lễ tân phân công shipper → SHIPPING
     * PUT /api/orders/{orderId}/assign-shipper?shipperId=&shipperName=
     */
    assignShipper: async (orderId, shipperId, shipperName = '') => {
        const response = await orderAxios.put(`/${orderId}/assign-shipper`, null, {
            params: { shipperId, shipperName }
        });
        return response.data;
    },

    // ===================== TAKEAWAY - LỄ TÂN TẠO ĐƠN TẠI QUẦY =====================

    /**
     * Lễ tân tạo đơn Takeaway trực tiếp (POS-style)
     * POST /api/orders/takeaway/staff
     */
    createTakeawayOrder: async ({ staffId, staffName, customerId, customerName, customerPhone, items, note }) => {
        const response = await orderAxios.post('/takeaway/staff', {
            staffId,
            staffName: staffName || staffId,
            customerId: customerId || null,
            customerName: customerName || null,
            customerPhone: customerPhone || null,
            items,   // [{ menuItemId, quantity }]
            note: note || '',
        });
        return response.data;
    },

    // Lấy tất cả đơn TAKEAWAY
    getTakeawayOrders: async () => {
        const response = await orderAxios.get('/type/TAKEAWAY');
        return response.data;
    },

    // ===================== INVOICE API =====================


    /**
     * Khách nhấn "In hóa đơn":
     * Tạo invoice mới HOẶC tăng printCount nếu đã có.
     * Đơn phải ở trạng thái DELIVERED / COMPLETED / CLOSED / PAID.
     * POST /api/orders/{orderId}/invoice
     */
    generateInvoice: async (orderId) => {
        const response = await orderAxios.post(`/${orderId}/invoice`);
        return response.data;
    },

    /**
     * Lấy hóa đơn đã tạo (không tăng printCount)
     * GET /api/orders/{orderId}/invoice
     */
    getInvoice: async (orderId) => {
        const response = await orderAxios.get(`/${orderId}/invoice`);
        return response.data;
    },

    /**
     * Danh sách hóa đơn của khách
     * GET /api/orders/customer/{customerId}/invoices
     */
    getCustomerInvoices: async (customerId) => {
        const response = await orderAxios.get(`/customer/${customerId}/invoices`);
        return response.data;
    },

    // Lấy tất cả đơn hàng (Admin/Reporting)
    getAllOrders: async (params = {}) => {
        const response = await orderAxios.get('', { params });
        return response.data;
    },
};

// ===================== REPORT API =====================
export const reportAPI = {
    getAdminReport: async (startDate, endDate, groupBy = 'DAY') => {
        let url = `/admin?groupBy=${groupBy}`;
        if (startDate && endDate) {
            url += `&startDate=${startDate}&endDate=${endDate}`;
        }
        const response = await reportAxios.get(url);
        return response.data.data;
    },

    getWaiterReport: async (staffId, startDate, endDate) => {
        let url = `/waiter/${staffId}`;
        if (startDate && endDate) {
            url += `?startDate=${startDate}&endDate=${endDate}`;
        }
        const response = await reportAxios.get(url);
        return response.data.data;
    },

    getChefReport: async (staffId, startDate, endDate) => {
        let url = `/kitchen/${staffId}`;
        if (startDate && endDate) {
            url += `?startDate=${startDate}&endDate=${endDate}`;
        }
        const response = await reportAxios.get(url);
        return response.data.data;
    },

    getReceptionistReport: async (staffId, startDate, endDate) => {
        let url = `/receptionist/${staffId}`;
        if (startDate && endDate) {
            url += `?startDate=${startDate}&endDate=${endDate}`;
        }
        const response = await reportAxios.get(url);
        return response.data.data;
    },

    getShipperReport: async (staffId, startDate, endDate) => {
        let url = `/shipper/${staffId}`;
        if (startDate && endDate) {
            url += `?startDate=${startDate}&endDate=${endDate}`;
        }
        const response = await reportAxios.get(url);
        return response.data.data;
    }
};

export default { cart: cartAPI, order: orderAPI, report: reportAPI };

import axios from 'axios';

const reservationAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/reservations`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 20000,
});

reservationAxios.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
}, (error) => Promise.reject(error));

reservationAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            // Optional: Redirect to login or dispatch logout event
        }
        return Promise.reject(error);
    }
);

export const reservationsAPI = {
    getAll: async () => {
        const response = await reservationAxios.get('');
        return response.data;
    },
    getById: async (id) => {
        const response = await reservationAxios.get(`/${id}`);
        return response.data;
    },
    getByDate: async (date) => {
        const response = await reservationAxios.get(`/date/${date}`);
        return response.data;
    },
    getByStatus: async (status) => {
        const response = await reservationAxios.get(`/status/${status}`);
        return response.data;
    },
    getByCustomer: async (customerId) => {
        const response = await reservationAxios.get(`/customer/${customerId}`);
        return response.data;
    },
    getAvailableTables: async (date, time) => {
        const response = await reservationAxios.get('/available-tables', {
            params: { date, time }
        });
        return response.data;
    },
    create: async (data) => {
        const response = await reservationAxios.post('', data);
        return response.data;
    },
    update: async (id, data) => {
        const response = await reservationAxios.put(`/${id}`, data);
        return response.data;
    },
    confirm: async (id, staffId = null) => {
        const response = await reservationAxios.patch(`/${id}/confirm`, null, {
            params: { staffId }
        });
        return response.data;
    },
    cancel: async (id, reason, staffId = null) => {
        const response = await reservationAxios.patch(`/${id}/cancel`, { reason }, {
            params: { staffId }
        });
        return response.data;
    },
    updateStatus: async (id, status, staffId = null) => {
        const response = await reservationAxios.patch(`/${id}/status`, null, {
            params: { status, staffId }
        });
        return response.data;
    },
    complete: async (id) => {
        const response = await reservationAxios.patch(`/${id}/complete`);
        return response.data;
    },
    markNoShow: async (id) => {
        const response = await reservationAxios.patch(`/${id}/no-show`);
        return response.data;
    },
    delete: async (id) => {
        // If delete endpoint exists
        // const response = await reservationAxios.delete(`/${id}`);
        // return response.data;
    }
};

export default { reservations: reservationsAPI };

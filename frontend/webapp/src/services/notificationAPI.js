import axios from 'axios';

const notificationAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/notifications`,
    headers: { 'Content-Type': 'application/json' },
});

export const notificationAPI = {
    // Get notifications by userId or role
    getNotifications: async (params) => {
        const response = await notificationAxios.get('', { params });
        return response.data;
    },

    // Get unread count
    getUnreadCount: async (params) => {
        const response = await notificationAxios.get('/unread-count', { params });
        return response.data;
    },

    // Mark as read
    markAsRead: async (id) => {
        const response = await notificationAxios.put(`/${id}/read`);
        return response.data;
    },

    // Mark all as read using the new backend endpoint
    markAllAsRead: async (params) => {
        const response = await notificationAxios.put('/read-all', null, { params });
        return response.data;
    }
};

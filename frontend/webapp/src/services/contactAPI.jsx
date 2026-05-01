import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const axiosInstance = axios.create({
    baseURL: `${API_BASE_URL}/api/notifications/contact`,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

const contactAPI = {
    sendInquiry: async (data) => {
        const response = await axiosInstance.post('/send', data);
        return response.data;
    },
};

export default contactAPI;

import axios from 'axios';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';

// --- CẤU HÌNH AXIOS RIÊNG CHO CHATSOCKET SERVICE ---
const chatAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/chatsocket`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});

// --- REQUEST INTERCEPTOR ---
chatAxios.interceptors.request.use(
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

// --- RESPONSE INTERCEPTOR ---
// Xử lý lỗi chung (ví dụ: token hết hạn → xóa token)
chatAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

// --- API TIN NHẮN (MESSAGES) ---
export const messagesAPI = {
    // Lấy tin nhắn trong một conversation
    getByConversation: async (conversationId) => {
        const response = await chatAxios.get(`/conversations/${conversationId}/messages`);
        return response.data;
    },

    // Đánh dấu đã đọc
    markAsRead: async (conversationId, userId) => {
        const response = await chatAxios.put(`/conversations/${conversationId}/read`, null, {
            params: { userId }
        });
        return response.data;
    },

    // Kiểm tra trạng thái dịch vụ
    healthCheck: async () => {
        const response = await chatAxios.get('/health');
        return response.data;
    }
};

// --- API CUỘC TRÒ CHUYỆN (CONVERSATIONS) ---
export const conversationsAPI = {
    // Lấy tất cả conversations (cho receptionist)
    getAll: async () => {
        const response = await chatAxios.get('/conversations');
        return response.data;
    },

    // Lấy conversation theo ID
    getById: async (conversationId) => {
        const response = await chatAxios.get(`/conversations/${conversationId}`);
        return response.data;
    },

    // Lấy conversation của customer
    getByCustomerId: async (customerId) => {
        const response = await chatAxios.get(`/conversations/customer/${customerId}`);
        return response.data;
    },

    // Đóng conversation
    close: async (conversationId) => {
        const response = await chatAxios.put(`/conversations/${conversationId}/close`);
        return response.data;
    }
};

// --- API USERS CACHE ---
export const usersAPI = {
    // Lưu/cập nhật user cache
    save: async (userCache) => {
        const response = await chatAxios.post('/users', userCache);
        return response.data;
    },

    // Lấy user cache theo ID
    getById: async (userId) => {
        const response = await chatAxios.get(`/users/${userId}`);
        return response.data;
    }
};

// --- WEBSOCKET CONNECTION MANAGER ---
// Quản lý kết nối WebSocket với STOMP protocol
export const webSocketManager = {
    client: null,
    connected: false,
    subscriptions: [],

    // Kết nối đến WebSocket server
    // userId: truyền vào STOMP headers để server biết ai đang kết nối
    connect: (onConnected, onError, userId = null) => {
        // Đảm bảo ngắt kết nối cũ nếu có
        if (webSocketManager.client) {
            webSocketManager.disconnect();
        }

        const socket = new SockJS(import.meta.env.VITE_WS_URL);
        webSocketManager.client = Stomp.over(socket);

        // Tắt debug log của STOMP (bỏ comment dòng dưới nếu cần debug)
        // webSocketManager.client.debug = null;

        // Gửi userId trong STOMP connect headers (server dùng để nhận biết user)
        const stompHeaders = userId ? { 'X-User-Id': userId } : {};

        webSocketManager.client.connect(
            stompHeaders,
            () => {
                console.log('WebSocket connected');
                webSocketManager.connected = true;
                if (onConnected) onConnected();
            },
            (error) => {
                console.error('WebSocket connection error:', error);
                webSocketManager.connected = false;
                if (onError) onError(error);
            }
        );

        return webSocketManager.client;
    },

    // Ngắt kết nối WebSocket
    // Ngắt kết nối WebSocket
    disconnect: () => {
        if (webSocketManager.client) {
            // Hủy tất cả subscriptions
            webSocketManager.subscriptions.forEach(sub => {
                try { sub.unsubscribe(); } catch (e) { /* ignore */ }
            });
            webSocketManager.subscriptions = [];

            try {
                if (webSocketManager.client.connected) {
                    webSocketManager.client.disconnect(() => {
                        console.log('WebSocket disconnected');
                    });
                } else {
                    // Nếu đang connecting hoặc chưa connected, force close socket
                    if (webSocketManager.client.ws) {
                        webSocketManager.client.ws.close();
                    }
                }
            } catch (error) {
                console.error('Error disconnecting WebSocket:', error);
            }

            webSocketManager.client = null;
            webSocketManager.connected = false;
        }
    },

    // Subscribe vào một topic
    subscribe: (topic, callback) => {
        if (!webSocketManager.client || !webSocketManager.connected) {
            console.error('WebSocket not connected');
            return null;
        }

        const subscription = webSocketManager.client.subscribe(topic, (message) => {
            const payload = JSON.parse(message.body);
            callback(payload);
        });

        webSocketManager.subscriptions.push(subscription);
        return subscription;
    },

    // Gửi tin nhắn qua WebSocket
    send: (destination, payload) => {
        if (!webSocketManager.client || !webSocketManager.connected) {
            console.error('WebSocket not connected');
            return false;
        }

        webSocketManager.client.send(destination, {}, JSON.stringify(payload));
        return true;
    },

    // Kiểm tra trạng thái kết nối
    isConnected: () => webSocketManager.connected
};

// --- HELPER FUNCTIONS CHO CHAT ---
export const chatHelpers = {
    // Thông báo user đã tham gia - gửi UserCache format
    joinChat: (userId, fullName, role = 'CUSTOMER') => {
        return webSocketManager.send('/app/chat.addUser', {
            id: userId,
            fullName,
            role
        });
    },

    // Gửi tin nhắn chat - đúng format Message backend
    sendMessage: (conversationId, senderId, senderRole, content) => {
        return webSocketManager.send(`/app/chat.sendMessage/${conversationId}`, {
            senderId,
            senderRole,
            content,
            messageType: 'TEXT'
        });
    },

    // Subscribe nhận conversation assignment
    subscribeToUserConversation: (userId, callback) => {
        return webSocketManager.subscribe(`/topic/user/${userId}/conversation`, callback);
    },

    // Subscribe nhận tin nhắn trong conversation
    subscribeToConversation: (conversationId, callback) => {
        return webSocketManager.subscribe(`/topic/conversation/${conversationId}`, callback);
    }
};

// --- HÀM CHUYỂN ĐỔI DỮ LIỆU TỪ BACKEND → FRONTEND FORMAT ---
// Dùng để đồng bộ cấu trúc dữ liệu giữa backend và giao diện

// Chuyển đổi tin nhắn từ backend sang format frontend
// sender: 'staff' nếu là RECEPTIONIST/STAFF, 'customer' nếu là phía khách
// Tùy chọn timezone Việt Nam cho toLocaleTimeString
const VN_TIME_OPTS = { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' };

export const transformMessage = (backendMessage, currentUserId) => {
    const role = (backendMessage.senderRole || '').toUpperCase();
    const isStaff = role === 'RECEPTIONIST' || role === 'STAFF';
    const createdAt = backendMessage.createdAt ? new Date(backendMessage.createdAt) : null;
    return {
        id: backendMessage.id || Date.now(),
        sender: isStaff ? 'staff' : 'customer',
        senderId: backendMessage.senderId,
        senderRole: backendMessage.senderRole || '',
        senderName: backendMessage.senderName || backendMessage.fullName || null,
        text: backendMessage.content,
        time: createdAt
            ? createdAt.toLocaleTimeString('vi-VN', VN_TIME_OPTS)
            : new Date().toLocaleTimeString('vi-VN', VN_TIME_OPTS),
        date: createdAt ? formatDate(createdAt) : 'HÔM NAY',
        messageType: backendMessage.messageType || 'TEXT',
        isRead: backendMessage.isRead || false
    };
};

// Chuyển đổi conversation từ backend sang format frontend
// Map status backend → label tiếng Việt
export const getStatusLabel = (status) => {
    const map = {
        'OPEN': 'Đang hoạt động',
        'ACTIVE': 'Đang hoạt động',
        'CLOSED': 'Đã đóng',
        'RESOLVED': 'Đã giải quyết',
        'PENDING': 'Đang chờ',
    };
    return map[(status || '').toUpperCase()] || status || 'Không rõ';
};

export const transformConversation = (backendConv) => {
    // Ưu tiên lấy tên khách: customerName → roomName → 'Khách'
    const displayName = backendConv.customerName
        || backendConv.roomName
        || 'Khách';
    // Preview: lấy content của lastMessage
    const lastMsgContent = backendConv.lastMessage?.content
        || backendConv.lastMessage?.text
        || '';
    const rawStatus = (backendConv.status || 'OPEN').toUpperCase();
    const isActive = rawStatus === 'OPEN' || rawStatus === 'ACTIVE';
    const lastMsgAt = backendConv.lastMessage?.createdAt
        ? new Date(backendConv.lastMessage.createdAt)
        : null;
    return {
        id: backendConv.id,
        customerId: backendConv.customerId,
        customerName: displayName,
        roomName: backendConv.roomName || 'Hỗ trợ khách hàng',
        avatar: generateAvatarUrl(displayName),
        preview: lastMsgContent,
        time: lastMsgAt ? lastMsgAt.toLocaleTimeString('vi-VN', VN_TIME_OPTS) : '',
        status: rawStatus,
        statusLabel: getStatusLabel(rawStatus),
        isActive,
        isOnline: backendConv.isOnline || false,
        unread: backendConv.unreadCount || 0,
        updatedAt: backendConv.updatedAt
    };
};

// --- UTILITY FUNCTIONS ---

// Format ngày tháng
const formatDate = (date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return 'HÔM NAY';
    } else if (date.toDateString() === yesterday.toDateString()) {
        return 'HÔM QUA';
    } else {
        return date.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
};

// Tạo URL avatar từ tên
const generateAvatarUrl = (name) => {
    const colors = ['6366f1', 'ec4899', '10b981', 'f59e0b', '3b82f6', '8b5cf6'];
    const colorIndex = name.charCodeAt(0) % colors.length;
    const formattedName = encodeURIComponent(name.replace(/\s+/g, '+'));
    return `https://ui-avatars.com/api/?name=${formattedName}&background=${colors[colorIndex]}&color=fff`;
};

// --- EXPORT TẤT CẢ DỄ DÙNG ---
// Cách dùng: import chatAPI from '...'; chatAPI.messages.getByConversation(id)
export default {
    messages: messagesAPI,
    conversations: conversationsAPI,
    users: usersAPI,
    websocket: webSocketManager,
    helpers: chatHelpers,
    transformMessage,
    transformConversation
};

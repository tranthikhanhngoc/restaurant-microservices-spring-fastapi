import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import axios from 'axios';

// ============================================================
// SHARED MAP CONSTANTS — dùng chung cho mọi trang có bản đồ
// ============================================================

/** Tọa độ nhà hàng (fixed toàn hệ thống) — Trung tâm Học liệu ĐH Cần Thơ, Khu II, đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ */
export const RESTAURANT_LAT = 10.0296;
export const RESTAURANT_LNG = 105.7683;
export const RESTAURANT_NAME = 'Nhà hàng — Trung tâm Học liệu ĐH Cần Thơ';

/**
 * Tạo một custom DivIcon hình tròn có màu tuỳ chỉnh cho Leaflet.
 * @param {string} color   - Màu nền (hex hoặc tên màu CSS)
 * @param {string} [emoji] - Emoji hiển thị bên trong (tuỳ chọn)
 * @returns {object}       - L.divIcon object
 */
export const makeMapIcon = (L, color, emoji = '📍') => {
    return L.divIcon({
        className: '',
        html: `<div style="
            width:36px;height:36px;
            background:${color};
            border:3px solid white;
            border-radius:50%;
            box-shadow:0 3px 12px rgba(0,0,0,0.4);
            display:flex;align-items:center;justify-content:center;
            font-size:16px;
            transition: transform 0.3s ease;
        ">${emoji}</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36],
    });
};

/** Preset icon nhà hàng — màu Fuchsia */
export const ICON_RESTAURANT_COLOR = '#a21caf';
/** Preset icon shipper/tài xế — màu Amber/Cam */
export const ICON_DRIVER_COLOR = '#f97316';
/** Preset icon khách hàng/điểm giao — màu Xanh dương */
export const ICON_CUSTOMER_COLOR = '#3b82f6';

// --- CẤU HÌNH AXIOS RIÊNG CHO SHIPPING SERVICE ---
// Tự động gắn Bearer token vào mọi request → Gateway inject X-User-Id/X-User-Role
const shippingAxios = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/shipping`,
    headers: { 'Content-Type': 'application/json' },
    timeout: 12000,
});

// --- REQUEST INTERCEPTOR ---
shippingAxios.interceptors.request.use(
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
shippingAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

// --- REST API CHO SHIPPING SERVICE ---
export const shippingRestAPI = {
    /** Lấy danh sách đơn chờ shipper nhận (status=IDLE) */
    getPendingShipments: () => shippingAxios.get('/pending'),

    /** Lấy đơn theo shipper ID */
    getByDriver: (driverId) => shippingAxios.get(`/driver/${driverId}`),

    /** Lấy đơn theo Order ID */
    getByOrderId: (orderId) => shippingAxios.get(`/order/${orderId}`),

    /** Lấy đơn đang active theo shipper ID (ASSIGNING/PICKING_UP/DELIVERING) */
    getActiveByDriver: (driverId) => shippingAxios.get(`/driver/${driverId}/active`),

    /** Lấy toàn bộ đơn đã hoàn thành của shipper */
    getHistoryByDriver: (driverId) => shippingAxios.get(`/driver/${driverId}/history`),

    /** Shipper nhận đơn */
    assignShipper: (shipmentId, data) => shippingAxios.post(`/${shipmentId}/assign`, data),

    /** Cập nhật trạng thái vận đơn */
    updateStatus: (shipmentId, data) => shippingAxios.put(`/${shipmentId}/status`, data),

    /** Lấy chi tiết vận đơn */
    getById: (shipmentId) => shippingAxios.get(`/${shipmentId}`),
};

// --- CẤU HÌNH WEBSOCKET CHO SHIPPING-SERVICE ---
// WebSocket path: Gateway whitelist /ws/ → không cần token ở đây
// Nhưng shipperId/driverId phải được truyền qua payload STOMP (sendLocation)
const WS_URL = `${import.meta.env.VITE_API_BASE_URL}/api/shipping/ws-tracking`;

// --- WEBSOCKET MANAGER CHO GPS TRACKING ---
// Quản lý kết nối WebSocket để theo dõi vị trí GPS thời gian thực
export const gpsWebSocketManager = {
    client: null,
    connected: false,
    isConnecting: false,
    subscriptions: [],
    watchId: null,  // ID cho Geolocation watcher

    /**
     * Kết nối đến WebSocket server của Shipping Service
     */
    connect: (onConnected, onError) => {
        // NẾU ĐÃ KẾT NỐI, GỌI CALLBACK NGAY LẬP TỨC
        if (gpsWebSocketManager.client && gpsWebSocketManager.connected) {
            if (onConnected) onConnected();
            return gpsWebSocketManager.client;
        }

        // NẾU ĐANG TRONG QUÁ TRÌNH KẾT NỐI, THÌ ĐỢI MỘT CHÚT RỒI THỬ LẠI (HOẶC IGNORE TÙY LOGIC)
        // Ở đây đơn giản là dùng setTimeout nhỏ để poll nếu React render 2 lần cực nhanh
        if (gpsWebSocketManager.isConnecting) {
            const checkInterval = setInterval(() => {
                if (gpsWebSocketManager.connected) {
                    clearInterval(checkInterval);
                    if (onConnected) onConnected();
                } else if (!gpsWebSocketManager.isConnecting) {
                    // Nếu quá trình kết nối trước đó thất bại
                    clearInterval(checkInterval);
                    if (onError) onError(new Error("Connection failed from a previous attempt"));
                }
            }, 100);
            
            // Timeout chờ quá lâu (10s)
            setTimeout(() => { clearInterval(checkInterval); }, 5000);
            return;
        }

        gpsWebSocketManager.isConnecting = true;
        const socket = new SockJS(WS_URL);
        gpsWebSocketManager.client = Stomp.over(socket);

        // Tắt debug log (bỏ comment dòng dưới nếu cần debug)
        gpsWebSocketManager.client.debug = null;

        gpsWebSocketManager.client.connect(
            {},
            () => {
                console.log('🛰️ GPS WebSocket connected');
                gpsWebSocketManager.connected = true;
                gpsWebSocketManager.isConnecting = false;
                if (onConnected) onConnected();
            },
            (error) => {
                console.error('❌ GPS WebSocket connection error:', error);
                gpsWebSocketManager.connected = false;
                gpsWebSocketManager.isConnecting = false;
                if (onError) onError(error);
            }
        );

        return gpsWebSocketManager.client;
    },

    /**
     * Ngắt kết nối WebSocket và dừng theo dõi GPS
     */
    disconnect: () => {
        // Dừng theo dõi vị trí GPS
        if (gpsWebSocketManager.watchId !== null) {
            navigator.geolocation.clearWatch(gpsWebSocketManager.watchId);
            gpsWebSocketManager.watchId = null;
            console.log('📍 Đã dừng theo dõi GPS');
        }

        // Hủy tất cả subscriptions
        if (gpsWebSocketManager.client && gpsWebSocketManager.client.connected) {
            gpsWebSocketManager.subscriptions.forEach(sub => {
                try { sub.unsubscribe(); } catch (e) { /* ignore */ }
            });
            gpsWebSocketManager.subscriptions = [];

            gpsWebSocketManager.client.disconnect(() => {
                console.log('🔌 GPS WebSocket disconnected');
            });
        }
        gpsWebSocketManager.connected = false;
        gpsWebSocketManager.isConnecting = false;
    },

    /**
     * Subscribe nhận vị trí GPS của một đơn hàng
     * @param {string} orderId - ID đơn hàng cần theo dõi
     * @param {Function} callback - Hàm xử lý khi nhận được vị trí mới
     */
    subscribeToOrder: (orderId, callback) => {
        if (!gpsWebSocketManager.client || !gpsWebSocketManager.connected) {
            console.error(' WebSocket chưa kết nối');
            return null;
        }

        const subscription = gpsWebSocketManager.client.subscribe(
            `/topic/order/${orderId}`,
            (message) => {
                const location = JSON.parse(message.body);
                console.log(` Nhận vị trí đơn hàng ${orderId}:`, location);
                callback(location);
            }
        );

        gpsWebSocketManager.subscriptions.push(subscription);
        return subscription;
    },

    /**
     * Gửi vị trí GPS lên server (dành cho tài xế)
     * @param {string} orderId - ID đơn hàng đang giao
     * @param {number} lat - Vĩ độ
     * @param {number} lng - Kinh độ
     * @param {string} driverId - ID tài xế (tùy chọn)
     * @param {string} driverName - Tên tài xế (tùy chọn)
     */
    sendLocation: (orderId, lat, lng, driverId = null, driverName = null) => {
        if (!gpsWebSocketManager.client || !gpsWebSocketManager.connected) {
            console.error(' WebSocket chưa kết nối');
            return false;
        }

        const payload = {
            lat,
            lng,
            timestamp: Date.now(),
            driverId,
            driverName
        };

        gpsWebSocketManager.client.send(
            `/app/update-location/${orderId}`,
            {},
            JSON.stringify(payload)
        );

        console.log(` Đã gửi vị trí đơn hàng ${orderId}:`, payload);
        return true;
    },

    /**
     * Kiểm tra trạng thái kết nối WebSocket
     */
    isConnected: () => gpsWebSocketManager.connected
};

// --- DRIVER GPS TRACKER ---
// Các hàm hỗ trợ cho phía tài xế
export const driverGpsHelpers = {
    /**
     * Bắt đầu theo dõi và gửi vị trí GPS tự động
     * Sử dụng Geolocation API để lấy tọa độ khi tài xế di chuyển
     * 
     * @param {string} orderId - ID đơn hàng đang giao
     * @param {string} driverId - ID tài xế
     * @param {string} driverName - Tên tài xế
     * @param {Function} onLocationUpdate - Callback khi vị trí cập nhật
     * @param {Function} onError - Callback khi có lỗi
     * @param {Object} options - Tùy chọn Geolocation
     */
    startTracking: (orderId, driverId, driverName, onLocationUpdate, onError, options = {}) => {
        // Kiểm tra trình duyệt có hỗ trợ Geolocation không
        if (!navigator.geolocation) {
            const error = new Error('Trình duyệt không hỗ trợ Geolocation');
            console.error('Lỗi', error.message);
            if (onError) onError(error);
            return false;
        }

        // Cấu hình Geolocation mặc định
        const geoOptions = {
            enableHighAccuracy: true,   // Sử dụng GPS chính xác cao
            timeout: 10000,             // Timeout 10 giây
            maximumAge: 5000,           // Cache tọa độ tối đa 5 giây
            ...options
        };

        // Kết nối Websocket trước rồi mới WatchPosition
        gpsWebSocketManager.connect(
            () => {
                console.log(' Đã kết nối WebSocket cho Shipper, chuẩn bị phát tọa độ');
                // Theo dõi vị trí liên tục
                gpsWebSocketManager.watchId = navigator.geolocation.watchPosition(
                    (position) => {
                        const { latitude, longitude, accuracy } = position.coords;

                        console.log(` Vị trí mới: lat=${latitude}, lng=${longitude}, accuracy=${accuracy}m`);

                        // Gửi vị trí lên server qua STOMP
                        gpsWebSocketManager.sendLocation(orderId, latitude, longitude, driverId, driverName);

                        // Callback cho component update UI map point
                        if (onLocationUpdate) {
                            onLocationUpdate({ lat: latitude, lng: longitude, accuracy });
                        }
                    },
                    (error) => {
                        console.error(' Lỗi Geolocation:', error.message);
                        if (onError) onError(error);
                    },
                    geoOptions
                );
                console.log(' Bắt đầu theo dõi vị trí GPS cho đơn hàng:', orderId);
            },
            (err) => {
                console.error(' Không thể khởi tạo GPS Socket:', err);
                if (onError) onError(err);
            }
        );

        return true;
    },

    /**
     * Dừng theo dõi vị trí GPS
     */
    stopTracking: () => {
        if (gpsWebSocketManager.watchId !== null) {
            navigator.geolocation.clearWatch(gpsWebSocketManager.watchId);
            gpsWebSocketManager.watchId = null;
            console.log(' Đã dừng theo dõi GPS');
        }
        // Luôn gọi ngắt kết nối WebSocket
        gpsWebSocketManager.disconnect();
        return true;
    },

    /**
     * Lấy vị trí hiện tại một lần (không theo dõi liên tục)
     */
    getCurrentLocation: () => {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Trình duyệt không hỗ trợ Geolocation'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    resolve({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    });
                },
                (error) => reject(error),
                { enableHighAccuracy: true, timeout: 10000 }
            );
        });
    }
};

// --- CUSTOMER GPS HELPERS ---
// Các hàm hỗ trợ cho phía khách hàng
export const customerGpsHelpers = {
    trackOrder: (orderId, onLocationReceived, onConnected, onError) => {
        gpsWebSocketManager.connect(
            () => {
                console.log(' Đã kết nối, bắt đầu theo dõi đơn hàng:', orderId);
                gpsWebSocketManager.subscribeToOrder(orderId, onLocationReceived);
                if (onConnected) onConnected();
            },
            (error) => {
                console.error(' Không thể kết nối:', error);
                if (onError) onError(error);
            }
        );
    },

    /**
     * Dừng theo dõi đơn hàng
     */
    stopTracking: () => {
        gpsWebSocketManager.disconnect();
    }
};

export default {
    gps: gpsWebSocketManager,
    driver: driverGpsHelpers,
    customer: customerGpsHelpers
};

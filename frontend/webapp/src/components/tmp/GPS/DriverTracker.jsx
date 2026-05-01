import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import shippingAPI from '../../../services/shippingAPI';

// --- FIX ICON MẶC ĐỊNH CỦA LEAFLET ---
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// --- ICON CHO TÀI XẾ (VỊ TRÍ HIỆN TẠI) ---
const currentLocationIcon = new L.Icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/3097/3097180.png',
    iconSize: [45, 45],
    iconAnchor: [22, 45],
    popupAnchor: [0, -45]
});

// --- ICON CHO ĐIỂM GIAO HÀNG ---
const destinationIcon = new L.Icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png',
    iconSize: [35, 35],
    iconAnchor: [17, 35],
    popupAnchor: [0, -35]
});

// --- COMPONENT TỰ ĐỘNG CENTER MAP ---
const MapCenterer = ({ position }) => {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.setView([position.lat, position.lng], map.getZoom());
        }
    }, [position, map]);

    return null;
};

/**
 * Component cho tài xế giao hàng
 * Hiển thị vị trí hiện tại và gửi GPS lên server
 * 
 * @param {string} orderId - ID đơn hàng đang giao
 * @param {string} driverId - ID tài xế
 * @param {string} driverName - Tên tài xế
 * @param {Object} destination - Điểm giao hàng { lat, lng, address }
 * @param {Function} onStatusChange - Callback khi trạng thái thay đổi
 */
const DriverTracker = ({
    orderId,
    driverId,
    driverName = 'Tài xế',
    destination = null,
    onStatusChange = null
}) => {
    // State vị trí hiện tại của tài xế
    const [currentPosition, setCurrentPosition] = useState(null);

    // State độ chính xác GPS
    const [accuracy, setAccuracy] = useState(null);

    // State trạng thái tracking
    const [isTracking, setIsTracking] = useState(false);

    // State trạng thái kết nối WebSocket
    const [wsConnected, setWsConnected] = useState(false);

    // State thông báo lỗi
    const [error, setError] = useState(null);

    // Ref tránh double connect trong StrictMode
    const isInitialized = useRef(false);

    // Vị trí mặc định (Cần Thơ)
    const defaultCenter = { lat: 10.035, lng: 105.778 };

    /**
     * Bắt đầu giao hàng - kết nối WebSocket và theo dõi GPS
     */
    const startDelivery = () => {
        setError(null);

        // Kết nối WebSocket trước
        shippingAPI.gps.connect(
            () => {
                console.log('✅ WebSocket đã kết nối');
                setWsConnected(true);

                // Sau khi kết nối, bắt đầu theo dõi GPS
                const started = shippingAPI.driver.startTracking(
                    orderId,
                    driverId,
                    driverName,
                    // Callback khi vị trí update
                    (location) => {
                        setCurrentPosition({ lat: location.lat, lng: location.lng });
                        setAccuracy(location.accuracy);
                    },
                    // Callback khi có lỗi GPS
                    (err) => {
                        setError(`Lỗi GPS: ${err.message}`);
                        console.error('❌ Lỗi GPS:', err);
                    }
                );

                if (started) {
                    setIsTracking(true);
                    if (onStatusChange) onStatusChange('tracking');
                    console.log('🚗 Bắt đầu giao hàng đơn:', orderId);
                }
            },
            (err) => {
                setError('Không thể kết nối server. Vui lòng thử lại.');
                console.error('❌ Lỗi kết nối WebSocket:', err);
            }
        );
    };

    /**
     * Kết thúc giao hàng - ngắt kết nối và dừng GPS
     */
    const stopDelivery = () => {
        shippingAPI.driver.stopTracking();
        shippingAPI.gps.disconnect();
        setIsTracking(false);
        setWsConnected(false);
        if (onStatusChange) onStatusChange('stopped');
        console.log('🛑 Kết thúc giao hàng');
    };

    /**
     * Lấy vị trí hiện tại một lần (không tracking)
     */
    const refreshLocation = async () => {
        try {
            const location = await shippingAPI.driver.getCurrentLocation();
            setCurrentPosition({ lat: location.lat, lng: location.lng });
            setAccuracy(location.accuracy);

            // Gửi vị trí lên server nếu đang tracking
            if (wsConnected) {
                shippingAPI.gps.sendLocation(orderId, location.lat, location.lng, driverId, driverName);
            }
        } catch (err) {
            setError(`Không thể lấy vị trí: ${err.message}`);
        }
    };

    // Cleanup khi component unmount
    useEffect(() => {
        return () => {
            if (isTracking) {
                shippingAPI.driver.stopTracking();
                shippingAPI.gps.disconnect();
            }
        };
    }, [isTracking]);

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            {/* Panel điều khiển */}
            <div style={{
                padding: '16px',
                backgroundColor: '#1f2937',
                color: 'white',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
            }}>
                <div>
                    <h3 style={{ margin: 0, fontSize: '18px' }}>
                        🚗 Giao hàng đơn #{orderId}
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: '14px', opacity: 0.8 }}>
                        {isTracking ? '📡 Đang phát vị trí GPS' : '⏸️ Chưa bắt đầu'}
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    {!isTracking ? (
                        <button
                            onClick={startDelivery}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 600,
                                fontSize: '14px'
                            }}
                        >
                            ▶️ Bắt đầu giao hàng
                        </button>
                    ) : (
                        <>
                            <button
                                onClick={refreshLocation}
                                style={{
                                    padding: '10px 16px',
                                    backgroundColor: '#3b82f6',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: 500,
                                    fontSize: '14px'
                                }}
                            >
                                🔄 Làm mới
                            </button>
                            <button
                                onClick={stopDelivery}
                                style={{
                                    padding: '10px 16px',
                                    backgroundColor: '#ef4444',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: 500,
                                    fontSize: '14px'
                                }}
                            >
                                ⏹️ Kết thúc
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Thông báo lỗi */}
            {error && (
                <div style={{
                    padding: '12px 16px',
                    backgroundColor: '#fef2f2',
                    color: '#dc2626',
                    borderLeft: '4px solid #dc2626'
                }}>
                    ⚠️ {error}
                </div>
            )}

            {/* Thông tin vị trí */}
            {currentPosition && (
                <div style={{
                    padding: '12px 16px',
                    backgroundColor: '#f0fdf4',
                    color: '#166534',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '14px'
                }}>
                    <span>📍 Lat: {currentPosition.lat.toFixed(6)}</span>
                    <span>📍 Lng: {currentPosition.lng.toFixed(6)}</span>
                    {accuracy && <span>🎯 Độ chính xác: {Math.round(accuracy)}m</span>}
                </div>
            )}

            {/* Bản đồ */}
            <div style={{ flex: 1, minHeight: '400px' }}>
                <MapContainer
                    center={[
                        currentPosition?.lat || defaultCenter.lat,
                        currentPosition?.lng || defaultCenter.lng
                    ]}
                    zoom={16}
                    style={{ width: '100%', height: '100%' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* Auto center khi vị trí thay đổi */}
                    {currentPosition && <MapCenterer position={currentPosition} />}

                    {/* Marker vị trí hiện tại */}
                    {currentPosition && (
                        <>
                            {/* Vòng tròn thể hiện độ chính xác */}
                            <Circle
                                center={[currentPosition.lat, currentPosition.lng]}
                                radius={accuracy || 10}
                                pathOptions={{
                                    color: '#3b82f6',
                                    fillColor: '#3b82f6',
                                    fillOpacity: 0.2
                                }}
                            />

                            {/* Marker vị trí */}
                            <Marker
                                position={[currentPosition.lat, currentPosition.lng]}
                                icon={currentLocationIcon}
                            >
                                <Popup>
                                    <div style={{ textAlign: 'center' }}>
                                        <strong>📍 Vị trí của bạn</strong>
                                        <br />
                                        <small>Độ chính xác: {Math.round(accuracy || 0)}m</small>
                                    </div>
                                </Popup>
                            </Marker>
                        </>
                    )}

                    {/* Marker điểm giao hàng */}
                    {destination && (
                        <Marker
                            position={[destination.lat, destination.lng]}
                            icon={destinationIcon}
                        >
                            <Popup>
                                <div style={{ textAlign: 'center' }}>
                                    <strong>🏠 Điểm giao hàng</strong>
                                    <br />
                                    <small>{destination.address || 'Địa chỉ giao hàng'}</small>
                                </div>
                            </Popup>
                        </Marker>
                    )}
                </MapContainer>
            </div>

            {/* Footer trạng thái */}
            <div style={{
                padding: '12px 16px',
                backgroundColor: wsConnected ? '#10b981' : '#6b7280',
                color: 'white',
                textAlign: 'center',
                fontSize: '14px'
            }}>
                {wsConnected ? '🟢 Đang kết nối server' : '⚪ Chưa kết nối'}
            </div>
        </div>
    );
};

export default DriverTracker;

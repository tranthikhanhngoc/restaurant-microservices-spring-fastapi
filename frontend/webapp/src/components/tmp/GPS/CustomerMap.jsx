import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
    RESTAURANT_LAT, RESTAURANT_LNG, RESTAURANT_NAME,
    makeMapIcon, ICON_RESTAURANT_COLOR, ICON_DRIVER_COLOR, ICON_CUSTOMER_COLOR,
    customerGpsHelpers,
} from '../../../services/shippingAPI';

// Fix Leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Map auto-follow tài xế
const MapMover = ({ position }) => {
    const map = useMap();
    useEffect(() => {
        if (position) map.flyTo([position.lat, position.lng], map.getZoom(), { animate: true, duration: 1 });
    }, [position, map]);
    return null;
};

/**
 * Component bản đồ hiển thị vị trí tài xế thời gian thực (dành cho khách hàng).
 * Dùng chung bộ HTML Circle Marker.
 *
 * @param {string}   orderId                  - ID đơn hàng cần theo dõi
 * @param {Object}   destination              - Coords của khách { lat, lng, address }
 * @param {boolean}  autoFollow               - Có tự động di chuyển map theo tài xế không
 * @param {Function} onDriverLocationChange   - Callback khi vị trí tài xế thay đổi
 * @param {boolean}  showRestaurant           - Có hiện marker nhà hàng không (default true)
 */
const CustomerMap = ({
    orderId,
    destination = null,
    autoFollow = true,
    onDriverLocationChange = null,
    showRestaurant = true,
}) => {
    const [driverPosition, setDriverPosition] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState('connecting');
    const [driverInfo, setDriverInfo] = useState(null);
    const isConnecting = useRef(false);

    // Lazy-init icons
    const [icons, setIcons] = useState(null);
    useEffect(() => {
        setIcons({
            driver: makeMapIcon(L, ICON_DRIVER_COLOR, '🛵'),
            restaurant: makeMapIcon(L, ICON_RESTAURANT_COLOR, '🍽️'),
            destination: makeMapIcon(L, ICON_CUSTOMER_COLOR, '📍'),
        });
    }, []);

    const defaultCenter = { lat: RESTAURANT_LAT, lng: RESTAURANT_LNG };

    useEffect(() => {
        if (isConnecting.current) return;
        isConnecting.current = true;

        customerGpsHelpers.trackOrder(
            orderId,
            (location) => {
                setDriverPosition({ lat: location.lat, lng: location.lng });
                if (location.driverId || location.driverName) {
                    setDriverInfo({ id: location.driverId, name: location.driverName });
                }
                if (onDriverLocationChange) onDriverLocationChange(location);
            },
            () => setConnectionStatus('connected'),
            () => setConnectionStatus('error')
        );

        return () => {
            customerGpsHelpers.stopTracking();
            isConnecting.current = false;
        };
    }, [orderId]);

    // Màu badge kết nối
    const statusColor = connectionStatus === 'connected' ? '#10b981'
        : connectionStatus === 'error' ? '#ef4444' : '#f59e0b';

    return (
        <div className="relative w-full h-full" style={{ minHeight: 280 }}>
            {/* Badge trạng thái kết nối */}
            <div style={{
                position: 'absolute', top: 10, left: 10, zIndex: 1000,
                padding: '6px 14px', borderRadius: 20,
                backgroundColor: statusColor, color: 'white',
                fontSize: 13, fontWeight: 600,
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}>
                {connectionStatus === 'connected' && '🟢 Đang theo dõi'}
                {connectionStatus === 'connecting' && '🟡 Đang kết nối...'}
                {connectionStatus === 'error' && '🔴 Lỗi kết nối'}
            </div>

            {/* Badge thông tin tài xế */}
            {driverInfo && (
                <div style={{
                    position: 'absolute', top: 10, right: 10, zIndex: 1000,
                    padding: '6px 14px', borderRadius: 12,
                    backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    fontSize: 13,
                }}>
                    🛵 <strong>{driverInfo.name || 'Tài xế'}</strong>
                </div>
            )}

            {icons && (
                <MapContainer
                    center={driverPosition
                        ? [driverPosition.lat, driverPosition.lng]
                        : [defaultCenter.lat, defaultCenter.lng]}
                    zoom={14}
                    style={{ width: '100%', height: '100%', minHeight: 280 }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* Auto-follow tài xế */}
                    {autoFollow && driverPosition && <MapMover position={driverPosition} />}

                    {/* Marker nhà hàng */}
                    {showRestaurant && (
                        <Marker position={[RESTAURANT_LAT, RESTAURANT_LNG]} icon={icons.restaurant}>
                            <Popup>
                                <div className="font-semibold text-fuchsia-700">🍽️ {RESTAURANT_NAME}</div>
                                <div className="text-xs text-gray-500">Điểm xuất phát đơn hàng</div>
                            </Popup>
                        </Marker>
                    )}

                    {/* Marker tài xế (live) */}
                    {driverPosition && (
                        <Marker position={[driverPosition.lat, driverPosition.lng]} icon={icons.driver}>
                            <Popup>
                                <div className="font-semibold text-orange-700">🛵 {driverInfo?.name || 'Tài xế'}</div>
                                <div className="text-xs text-gray-500">Đang giao đơn #{orderId?.slice(-8)}</div>
                            </Popup>
                        </Marker>
                    )}

                    {/* Marker điểm giao hàng (khách) */}
                    {destination && (
                        <Marker position={[destination.lat, destination.lng]} icon={icons.destination}>
                            <Popup>
                                <div className="font-semibold text-blue-700">📍 Điểm giao hàng</div>
                                <div className="text-xs max-w-[180px] break-words">
                                    {destination.address || 'Địa chỉ giao hàng'}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {/* Polyline: Nhà hàng → Tài xế → Khách */}
                    {driverPosition && (
                        <Polyline
                            positions={[[RESTAURANT_LAT, RESTAURANT_LNG], [driverPosition.lat, driverPosition.lng]]}
                            color={ICON_DRIVER_COLOR}
                            dashArray="6 6" weight={2.5} opacity={0.7}
                        />
                    )}
                    {driverPosition && destination && (
                        <Polyline
                            positions={[[driverPosition.lat, driverPosition.lng], [destination.lat, destination.lng]]}
                            color={ICON_CUSTOMER_COLOR}
                            dashArray="6 6" weight={2.5} opacity={0.6}
                        />
                    )}
                    {/* Polyline tĩnh nhà hàng → khách khi chưa biết vị trí tài xế */}
                    {!driverPosition && destination && (
                        <Polyline
                            positions={[[RESTAURANT_LAT, RESTAURANT_LNG], [destination.lat, destination.lng]]}
                            color="#9ca3af" dashArray="4 8" weight={2} opacity={0.5}
                        />
                    )}
                </MapContainer>
            )}

            {/* Thông báo chờ vị trí */}
            {!driverPosition && connectionStatus === 'connected' && (
                <div style={{
                    position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
                    zIndex: 1000, padding: '10px 20px', borderRadius: 25,
                    backgroundColor: 'rgba(0,0,0,0.65)', color: 'white', fontSize: 13,
                }}>
                    ⏳ Đang chờ vị trí từ tài xế...
                </div>
            )}
        </div>
    );
};

export default CustomerMap;

import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useUser } from '@clerk/clerk-react';
import {
    driverGpsHelpers, customerGpsHelpers,
    RESTAURANT_LAT, RESTAURANT_LNG, RESTAURANT_NAME,
    makeMapIcon, ICON_RESTAURANT_COLOR, ICON_DRIVER_COLOR, ICON_CUSTOMER_COLOR,
} from '../../../../services/shippingAPI';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Geocode địa chỉ → tọa độ bằng Nominatim
const geocodeAddress = async (address) => {
    if (!address) return null;
    try {
        const query = encodeURIComponent(address + ', Vietnam');
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`);
        const data = await res.json();
        if (data && data.length > 0) {
            return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        }
    } catch (e) {
        console.warn('Geocoding failed:', e);
    }
    return null;
};

// Pan map đến vị trí mới khi lat/lng thay đổi
const PanTo = ({ lat, lng, zoom }) => {
    const map = useMap();
    const prevRef = useRef(null);
    useEffect(() => {
        if (!lat || !lng) return;
        const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
        if (prevRef.current === key) return;
        prevRef.current = key;
        map.flyTo([lat, lng], zoom ?? map.getZoom(), { animate: true, duration: 1.2 });
    }, [lat, lng, zoom, map]);
    return null;
};

/**
 * ShipperMap — Universal GPS tracking map
 */
const ShipperMap = ({ role = 'shipper', orderId, deliveryAddress, deliveryGps, deliveryOrder, driverGps }) => {
    const { user } = useUser();

    const storeLocation = { lat: RESTAURANT_LAT, lng: RESTAURANT_LNG };

    const actualOrderId  = orderId           || deliveryOrder?.orderId;
    const actualAddress  = deliveryAddress   || deliveryOrder?.deliveryAddress;
    const actualGps      = deliveryGps       || deliveryOrder?.customerLocation;
    const hasOrderToTrack = !!actualOrderId;

    // Khởi tạo vị trí tày xế: ưu tiên vị trí cuối từ backend (driverGps), nếu không có thì điểm xuất phát là nhà hàng
    const [shipperLocation, setShipperLocation] = useState(driverGps ?? storeLocation);
    const [isTracking, setIsTracking]     = useState(false);
    const [customerLocation, setCustomerLocation] = useState(null);

    // Icons — khởi tạo sau khi mount
    const [icons, setIcons] = useState(null);
    useEffect(() => {
        setIcons({
            shipper:  makeMapIcon(L, ICON_DRIVER_COLOR,     '🛵'),
            store:    makeMapIcon(L, ICON_RESTAURANT_COLOR, '🍽️'),
            customer: makeMapIcon(L, ICON_CUSTOMER_COLOR,   '📍'),
        });
    }, []);

    // Phân giải GPS/địa chỉ khách hàng
    useEffect(() => {
        if (actualGps?.lat && actualGps?.lng) {
            setCustomerLocation({ lat: Number(actualGps.lat), lng: Number(actualGps.lng) });
        } else if (actualAddress && hasOrderToTrack) {
            geocodeAddress(actualAddress).then(coord => {
                if (coord) setCustomerLocation(coord);
            });
        } else {
            setCustomerLocation(null);
        }
    }, [actualGps, actualAddress, hasOrderToTrack]);

    // WebSocket GPS logic
    useEffect(() => {
        if (role === 'shipper') {
            // ── SHIPPER: phát GPS ──────────────────────────────────────────────
            if (hasOrderToTrack) {
                const started = driverGpsHelpers.startTracking(
                    actualOrderId, user?.id, user?.fullName,
                    (loc) => {
                        setShipperLocation({ lat: loc.lat, lng: loc.lng });
                        setIsTracking(true);
                    },
                    () => { setIsTracking(false); }
                );
                if (!started) {
                    setIsTracking(false);
                    navigator.geolocation?.getCurrentPosition(
                        pos => {
                            setShipperLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                        },
                        err => console.warn('Fallback GPS lỗi:', err),
                        { enableHighAccuracy: true, timeout: 8000 }
                    );
                }
            } else {
                // Chờ đơn: chỉ lấy vị trí hiện tại, không phát WS
                driverGpsHelpers.stopTracking();
                setIsTracking(false);
                navigator.geolocation?.getCurrentPosition(
                    pos => {
                        setShipperLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                    }
                );
            }
            return () => { driverGpsHelpers.stopTracking(); };

        } else {
            // ── CUSTOMER / RECEPTIONIST: nhận GPS ─────────────────────────────
            if (hasOrderToTrack) {
                customerGpsHelpers.trackOrder(
                    actualOrderId,
                    (locPayload) => {
                        setShipperLocation({ lat: locPayload.lat, lng: locPayload.lng });
                        setIsTracking(true);
                    },
                    () => { 
                        console.log('✅ GPS WebSocket connected, orderId:', actualOrderId); 
                        setIsTracking(true); 
                    },
                    () => { setIsTracking(false); }
                );
            } else {
                setIsTracking(false);
            }
            return () => { customerGpsHelpers.stopTracking(); };
        }
    }, [role, actualOrderId, user?.id, user?.fullName, hasOrderToTrack]);

    // Center ban đầu của map ưu tiên khách hàng
    const mapCenter = customerLocation ?? storeLocation;

    return (
        <div className="w-full h-full min-h-[300px] lg:min-h-[400px] rounded-xl overflow-hidden shadow-inner border border-gray-100 relative z-0">

            {/* ── Status Badge ── */}
            <div className="absolute top-4 left-4 z-[999] bg-white/90 backdrop-blur-sm px-4 py-2 rounded-xl shadow-md border border-gray-100 flex items-center gap-3">
                {hasOrderToTrack && (
                    <div className="relative flex h-3 w-3">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isTracking ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        <span className={`relative inline-flex rounded-full h-3 w-3 ${isTracking ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    </div>
                )}
                <div>
                    <p className="text-xs font-bold text-gray-800 uppercase tracking-wide">
                        {hasOrderToTrack
                            ? (isTracking ? 'LIVE TRACKING' : 'Đang kết nối...')
                            : (role === 'shipper' ? 'Chờ đơn giao' : 'Chưa giao hàng')}
                    </p>
                    <p className="text-[10px] text-gray-500 font-medium whitespace-nowrap">
                        {role === 'shipper' ? '📡 Broadcasting GPS' : '🔭 Receiving GPS'}
                    </p>
                </div>
            </div>

            {/* ── Map ── */}
            {icons && (
                <MapContainer
                    center={[mapCenter.lat, mapCenter.lng]}
                    zoom={15}
                    scrollWheelZoom={true}
                    style={{ height: '100%', width: '100%', zIndex: 1 }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* Pan tự động khi shipper di chuyển */}
                    {isTracking && shipperLocation && (
                        <PanTo lat={shipperLocation.lat} lng={shipperLocation.lng} />
                    )}

                    {/* ── Marker Nhà hàng: luôn hiển thị ── */}
                    <Marker position={[storeLocation.lat, storeLocation.lng]} icon={icons.store}>
                        <Popup>
                            <div className="font-semibold text-fuchsia-700">🍽️ {RESTAURANT_NAME}</div>
                            <div className="text-xs text-gray-600 mt-1">Điểm xuất phát đơn hàng</div>
                        </Popup>
                    </Marker>

                    {/* ── Marker Shipper ── */}
                    {shipperLocation && (
                        <Marker position={[shipperLocation.lat, shipperLocation.lng]} icon={icons.shipper}>
                            <Popup autoClose={false} closeButton={false}>
                                <div className="font-semibold text-orange-700">🛵 Tài xế giao hàng</div>
                                <div className="text-xs text-gray-500">
                                    {isTracking
                                        ? (role === 'shipper' ? 'Đang phát GPS realtime' : 'GPS realtime từ shipper')
                                        : 'Vị trí hiện tại'}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {/* ── Khi có đơn: Marker khách + Polylines ── */}
                    {hasOrderToTrack && customerLocation && (
                        <>
                            {/* Marker điểm giao hàng */}
                            <Marker position={[customerLocation.lat, customerLocation.lng]} icon={icons.customer}>
                                <Popup autoClose={false} closeButton={false}>
                                    <div className="font-semibold text-blue-700">📍 Điểm giao hàng</div>
                                    <div className="text-xs max-w-[200px] break-words">{actualAddress}</div>
                                </Popup>
                            </Marker>

                            {/* Đường nối Shipper → Điểm giao hàng */}
                            {shipperLocation && (
                                <Polyline
                                    positions={[
                                        [shipperLocation.lat, shipperLocation.lng],
                                        [customerLocation.lat, customerLocation.lng],
                                    ]}
                                    color="#3b82f6"
                                    dashArray="6, 10"
                                    weight={3}
                                    opacity={0.8}
                                />
                            )}
                        </>
                    )}
                </MapContainer>
            )}
        </div>
    );
};

export default ShipperMap;

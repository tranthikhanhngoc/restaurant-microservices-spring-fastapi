import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { MapPin, Navigation, ExternalLink } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon issue with bundlers (Vite/Webpack)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom red marker for the restaurant
const restaurantIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const LocationMap = () => {
    const { isDark } = useTheme();
    const [userLocation, setUserLocation] = useState(null);
    const [locationError, setLocationError] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const restaurantLocation = {
        lat: 10.0300,
        lng: 105.7700,
        address: 'Trung tâm Học liệu, Trường Đại học Cần Thơ',
        name: 'Certified Flavor'
    };

    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
                    setIsLoading(false);
                },
                () => {
                    setLocationError('Không thể lấy vị trí của bạn');
                    setIsLoading(false);
                },
                { enableHighAccuracy: true, timeout: 10000 }
            );
        } else {
            setLocationError('Trình duyệt của bạn không hỗ trợ định vị');
            setIsLoading(false);
        }
    }, []);

    const getDirectionsUrl = () => {
        if (userLocation) {
            return `https://www.google.com/maps/dir/${userLocation.lat},${userLocation.lng}/${restaurantLocation.lat},${restaurantLocation.lng}`;
        }
        return `https://www.google.com/maps/search/?api=1&query=${restaurantLocation.lat},${restaurantLocation.lng}`;
    };

    // Tile layer: use dark tiles for dark mode
    const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const tileAttribution = isDark
        ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
        : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    return (
        <section className={`py-20 px-6 lg:px-10 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

                    {/* Bản đồ Leaflet */}
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="relative"
                    >
                        <div className="relative rounded-2xl overflow-hidden shadow-xl border border-gray-200 dark:border-gray-700">
                            {/* Corner accents */}
                            <div className="absolute -top-3 -left-3 w-20 h-20 border-t-4 border-l-4 border-red-500 rounded-tl-2xl z-[1000]" />
                            <div className="absolute -bottom-3 -right-3 w-20 h-20 border-b-4 border-r-4 border-red-500 rounded-br-2xl z-[1000]" />

                            <div className="aspect-[4/3]">
                                <MapContainer
                                    center={[restaurantLocation.lat, restaurantLocation.lng]}
                                    zoom={16}
                                    scrollWheelZoom={false}
                                    style={{ height: '100%', width: '100%' }}
                                    zoomControl={true}
                                >
                                    <TileLayer
                                        attribution={tileAttribution}
                                        url={tileUrl}
                                    />
                                    <Marker
                                        position={[restaurantLocation.lat, restaurantLocation.lng]}
                                        icon={restaurantIcon}
                                    >
                                        <Popup>
                                            <div className="text-center">
                                                <strong className="text-red-600">{restaurantLocation.name}</strong>
                                                <br />
                                                <span className="text-xs text-gray-500">{restaurantLocation.address}</span>
                                            </div>
                                        </Popup>
                                    </Marker>
                                </MapContainer>
                            </div>
                        </div>

                        {userLocation && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 shadow-lg z-[1000]"
                            >
                                <Navigation size={12} />
                                Đã phát hiện vị trí của bạn
                            </motion.div>
                        )}
                    </motion.div>

                    {/* Thông tin */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    >
                        <div className="inline-flex items-center gap-3 mb-4">
                            <span className="w-8 h-px bg-orange-400" />
                            <span className="text-orange-400 text-xs font-bold uppercase tracking-[0.25em]">
                                Vị Trí Của Chúng Tôi
                            </span>
                            <span className="w-8 h-px bg-orange-400" />
                        </div>
                        <h2 className={`text-3xl md:text-4xl font-serif font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            Tìm đến{' '}
                            <span className="italic text-orange-400">Certified Flavor</span>
                        </h2>

                        <p className={`mt-6 leading-relaxed text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Tọa lạc ngay trung tâm sôi động của Xuân Khánh, Ninh Kiều, nhà hàng mang đến trải nghiệm ẩm thực ấm cúng, nơi nghệ thuật nấu nướng hòa quyện cùng sự hiếu khách chân thành.
                        </p>

                        {/* Card địa chỉ */}
                        <div className={`mt-8 p-5 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} shadow-sm`}>
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center flex-shrink-0">
                                    <MapPin className="text-red-500" size={20} />
                                </div>
                                <div>
                                    <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {restaurantLocation.name}
                                    </h4>
                                    <p className={`mt-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        {restaurantLocation.address}
                                    </p>
                                    {isLoading && (
                                        <p className="mt-2 text-xs text-gray-400">Đang xác định vị trí...</p>
                                    )}
                                    {userLocation && (
                                        <p className="mt-2 text-xs text-green-500 font-bold">✓ Có thể chỉ đường từ vị trí hiện tại</p>
                                    )}
                                    {locationError && (
                                        <p className="mt-2 text-xs text-red-400">{locationError}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Nút chỉ đường */}
                        <motion.a
                            href={getDirectionsUrl()}
                            target="_blank"
                            rel="noopener noreferrer"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            className="mt-8 inline-flex items-center gap-2 px-7 py-3.5 bg-gray-900 dark:bg-white dark:text-gray-900 text-white font-black text-xs uppercase tracking-widest rounded-full hover:bg-red-500 dark:hover:bg-red-500 dark:hover:text-white transition-colors"
                        >
                            <Navigation size={16} />
                            Chỉ đường đến đây
                            <ExternalLink size={12} />
                        </motion.a>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default LocationMap;
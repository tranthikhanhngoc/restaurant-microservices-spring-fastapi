import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { orderAPI } from '../services/orderAPI';
import paymentAPI from '../services/paymentAPI';
import { ArrowRight, ShieldCheck, Check, MapPin, Search, Loader2, AlertCircle } from 'lucide-react';
import { toast } from '../utils/toast';
import Swal from 'sweetalert2';
import { MapContainer, TileLayer, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
    RESTAURANT_LAT, RESTAURANT_LNG, RESTAURANT_NAME,
    makeMapIcon, ICON_RESTAURANT_COLOR, ICON_CUSTOMER_COLOR,
} from '../services/shippingAPI';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// Fix Leaflet default icon (dùng CDN tránh lỗi import ảnh)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Component update bản đồ khi đổi tọa độ
const MapUpdater = ({ coords }) => {
    const map = useMap();
    useEffect(() => {
        if (coords) map.flyTo(coords, 16);
    }, [coords, map]);
    return null;
};

// Component lắng nghe click trên bản đồ
const MapClickHandler = ({ onMapClick }) => {
    useMapEvents({
        click: (e) => {
            onMapClick([e.latlng.lat, e.latlng.lng]);
        },
    });
    return null;
};

// Map checkout có icon nhà hàng Fuchsia, icon khách Blue + Polyline tĩnh
const MapWithCustomIcons = ({ mapCoords, onMapClick }) => {
    const restaurantPos = [RESTAURANT_LAT, RESTAURANT_LNG];
    const [icons, setIcons] = useState(null);

    useEffect(() => {
        setIcons({
            restaurant: makeMapIcon(L, ICON_RESTAURANT_COLOR, '🍽️'),
            customer: makeMapIcon(L, ICON_CUSTOMER_COLOR, '📍'),
        });
    }, []);

    const hasCustomerPin = mapCoords[0] !== 10.762622 || mapCoords[1] !== 106.660172;

    return (
        <div className="h-72 rounded-xl overflow-hidden border border-gray-200 shadow-inner relative z-0">
            <MapContainer center={mapCoords} zoom={13} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />

                {/* Marker nhà hàng — màu Fuchsia */}
                {icons && (
                    <Marker position={restaurantPos} icon={icons.restaurant}>
                        <div>{RESTAURANT_NAME}</div>
                    </Marker>
                )}

                {/* Marker vị trí khách — màu Blue */}
                {icons && (
                    <Marker position={mapCoords} icon={icons.customer} />
                )}

                {/* Polyline tĩnh nhà hàng → khách */}
                {hasCustomerPin && (
                    <Polyline
                        positions={[restaurantPos, mapCoords]}
                        color="#a21caf"
                        dashArray="6 8"
                        weight={2.5}
                        opacity={0.6}
                    />
                )}

                <MapUpdater coords={mapCoords} />
                <MapClickHandler onMapClick={onMapClick} />
            </MapContainer>
        </div>
    );
};


const CheckoutPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { items, subtotal, totalItems, clearCart, getUserId, getUserName, loading: cartLoading, loadCart } = useCart();
    
    const { selectedItems = [] } = location.state || {};
    
    // Dùng selectedItems nếu có, nếu không thì dùng toàn bộ items
    const checkoutItems = selectedItems.length > 0 ? selectedItems : items;
    const checkoutSubtotal = checkoutItems.reduce((sum, item) => sum + (item.subtotal || item.unitPrice * item.quantity), 0);
    const checkoutTotalItems = checkoutItems.reduce((sum, item) => sum + item.quantity, 0);

    const [orderType, setOrderType] = useState('TAKEAWAY');
    const [note, setNote] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [deliveryInfo, setDeliveryInfo] = useState({
        recipientName: '',
        recipientPhone: '',
        street: '',
        ward: '',
        district: '',
        city: 'TP. Hồ Chí Minh',
        note: '',
    });

    // Map States
    const [mapCoords, setMapCoords] = useState([10.762622, 106.660172]); // Mặc định HCM
    const [searchResults, setSearchResults] = useState([]);
    const [searchingMap, setSearchingMap] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchDebounceRef = React.useRef(null);

    const formatPrice = (price) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);


    const numericSubtotal = typeof checkoutSubtotal === 'number' ? checkoutSubtotal : parseFloat(checkoutSubtotal) || 0;
    const deliveryFee = orderType === 'DELIVERY' ? 25000 : 0;
    const serviceFee = Math.round(numericSubtotal * 0.05);
    const taxes = Math.round(numericSubtotal * 0.10);
    const total = numericSubtotal + serviceFee + taxes + deliveryFee;

    // Redirect nếu giỏ trống
    useEffect(() => {
        if (!cartLoading && checkoutItems.length === 0) {
            navigate('/menu');
        }
    }, [checkoutItems, cartLoading, navigate]);

    // Pre-fill delivery info
    useEffect(() => {
        const userName = getUserName();
        if (userName && !deliveryInfo.recipientName) {
            setDeliveryInfo(prev => ({ ...prev, recipientName: userName }));
        }
    }, []);

    // --- Google Maps Geocoding + Autocomplete (debounce 600ms) ---
    const searchAddress = async (query) => {
        if (!query || query.trim().length < 4) { setSearchResults([]); return; }
        setSearchingMap(true);
        try {
            if (GOOGLE_MAPS_KEY) {
                const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query + ', Việt Nam')}&key=${GOOGLE_MAPS_KEY}&language=vi&region=vn`;
                const res = await fetch(url);
                const data = await res.json();
                if (data.status === 'OK' && data.results.length > 0) {
                    setSearchResults(data.results.slice(0, 5).map(r => ({
                        display_name: r.formatted_address,
                        lat: r.geometry.location.lat,
                        lon: r.geometry.location.lng,
                        address_components: r.address_components,
                    })));
                    setShowSuggestions(true);
                } else {
                    setSearchResults([]);
                    setShowSuggestions(false);
                }
            } else {
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Vietnam')}&limit=5`);
                const data = await res.json();
                setSearchResults(data.map(d => ({ display_name: d.display_name, lat: d.lat, lon: d.lon })));
                setShowSuggestions(data.length > 0);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSearchingMap(false);
        }
    };

    // Handler khi user gõ vào ô địa chỉ — debounce 600ms
    const handleStreetChange = (e) => {
        const val = e.target.value;
        setDeliveryInfo(prev => ({ ...prev, street: val }));
        setShowSuggestions(false);
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => searchAddress(val), 600);
    };

    // Handler kết quả không còn dùng nữa (giữ lại phương thức handleSearchAddress vớ0i nút bấm)
    const handleSearchAddress = async (e) => {
        e.preventDefault();
        searchAddress(deliveryInfo.street);
        setShowSuggestions(true);
    };

    // Trích xuất thông tin địa chỉ từ Google address_components
    const parseGoogleAddressComponents = (components = []) => {
        let ward = '', district = '', city = '';
        components.forEach(c => {
            if (c.types.includes('sublocality_level_1') || c.types.includes('sublocality')) ward = c.long_name;
            if (c.types.includes('administrative_area_level_2')) district = c.long_name;
            if (c.types.includes('administrative_area_level_1')) city = c.long_name;
        });
        return { ward, district, city };
    };

    const handleSelectLocation = (place) => {
        setMapCoords([parseFloat(place.lat), parseFloat(place.lon)]);
        const parsed = parseGoogleAddressComponents(place.address_components || []);
        setDeliveryInfo(prev => ({
            ...prev,
            street: place.display_name,
            ...(parsed.ward && { ward: parsed.ward }),
            ...(parsed.district && { district: parsed.district }),
            ...(parsed.city && { city: parsed.city }),
        }));
        setSearchResults([]);
        setShowSuggestions(false);
    };

    // Người dùng click lên bản đồ → Reverse Geocode để lấy địa chỉ
    const handleMapClick = async (coords) => {
        setMapCoords(coords);
        try {
            let addressText = '';
            let parsed = {};
            if (GOOGLE_MAPS_KEY) {
                const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${coords[0]},${coords[1]}&key=${GOOGLE_MAPS_KEY}&language=vi`;
                const res = await fetch(url);
                const data = await res.json();
                if (data.status === 'OK' && data.results[0]) {
                    addressText = data.results[0].formatted_address;
                    parsed = parseGoogleAddressComponents(data.results[0].address_components);
                }
            } else {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords[0]}&lon=${coords[1]}`);
                const data = await res.json();
                addressText = data.display_name || '';
            }
            if (addressText) {
                setDeliveryInfo(prev => ({
                    ...prev,
                    street: addressText,
                    ...(parsed.ward && { ward: parsed.ward }),
                    ...(parsed.district && { district: parsed.district }),
                    ...(parsed.city && { city: parsed.city }),
                }));
                toast.success('Đã ghim vị trí và cập nhật địa chỉ!');
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleSubmit = async () => {
        if (submitting) return;

        if (orderType === 'DELIVERY') {
            if (!deliveryInfo.recipientName || !deliveryInfo.recipientPhone || !deliveryInfo.street || !deliveryInfo.district) {
                toast.warning('Vui lòng điền đầy đủ thông tin giao hàng!');
                return;
            }
        }

        // ── Dialog xác nhận đặt hàng (giống trang profile) ──
        const orderTypeLabel = orderType === 'DELIVERY' ? 'Giao hàng' : 'Mang đi';
        const result = await Swal.fire({
            title: 'Xác nhận đặt hàng',
            html: `
                <div class="text-sm text-gray-600 space-y-2">
                    <div class="flex justify-between py-1 border-b border-gray-100">
                        <span>Hình thức:</span>
                        <strong>${orderTypeLabel}</strong>
                    </div>
                    <div class="flex justify-between py-1 border-b border-gray-100">
                        <span>Số món:</span>
                        <strong>${checkoutTotalItems} phần</strong>
                    </div>
                    <div class="flex justify-between py-1">
                        <span>Tổng thanh toán:</span>
                        <strong class="text-orange-600 text-base">${formatPrice(total)}</strong>
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#f97316',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Đặt hàng',
            cancelButtonText: 'Kiểm tra lại',
            reverseButtons: true,
        });

        if (!result.isConfirmed) return;

        try {
            setSubmitting(true);
            const userId = getUserId();
            const userName = getUserName();

            const response = await orderAPI.commitOrder({
                orderType: orderType,
                customerId: userId,
                customerName: userName,
                note: note,
                deliveryInfo: orderType === 'DELIVERY' ? {
                    recipientName: deliveryInfo.recipientName,
                    phoneNumber: deliveryInfo.recipientPhone,
                    address: `${deliveryInfo.street}, ${deliveryInfo.ward ? deliveryInfo.ward + ', ' : ''}${deliveryInfo.district}, ${deliveryInfo.city}`,
                    note: deliveryInfo.note,
                } : null,
                selectedMenuItemIds: selectedItems.length > 0 ? selectedItems.map(i => i.menuItemId) : null
            });

            const order = response?.data || response;
            const orderId = order?.id || order?.orderId;

            await loadCart();

            if (orderId) {
                try {
                    await paymentAPI.createPayment({
                        orderId: orderId,
                        amount: total,
                        orderAmount: numericSubtotal + serviceFee + taxes,
                        shippingFee: deliveryFee,
                        method: 'COD',
                        customerName: userName || 'Khách hàng',
                        description: `Thanh toán COD đơn hàng ${orderId}`,
                    });
                } catch (payErr) {
                    console.warn('Tạo payment record COD thất bại (không ảnh hưởng đơn hàng):', payErr);
                }

                // Toast thành công trước khi chuyển trang
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Đặt hàng thành công! 🎉',
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true,
                });

                navigate(`/order/success/${orderId}`);
            } else {
                navigate('/menu');
            }
        } catch (error) {
            console.error('Lỗi đặt hàng:', error);
            const msg = error.response?.data?.message || error.response?.data?.error || 'Lỗi khi đặt hàng. Vui lòng thử lại!';
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: msg,
                showConfirmButton: false,
                timer: 3500,
                timerProgressBar: true,
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (cartLoading || checkoutItems.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-orange-500 border-t-transparent rounded-full"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-orange-50/30 to-gray-100 pt-8 pb-20">
            <div className="container mx-auto px-4 max-w-5xl">
                {/* Header */}
                <div className="text-center mb-10">
                    <h1 className="text-4xl font-serif font-bold text-gray-900">Xác nhận đơn hàng</h1>
                    <p className="text-gray-500 mt-2">Kiểm tra lại giỏ hàng và chọn hình thức nhận hàng</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* LEFT: Order Details */}
                    <div className="lg:col-span-2 space-y-6">

                        {/* Order Type */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-black">1</span>
                                Hình thức nhận hàng
                            </h2>
                            <div className="grid grid-cols-2 gap-4">
                                {[
                                    { value: 'TAKEAWAY', label: 'Mang đi', icon: '🛍️', desc: 'Đến lấy tại quán' },
                                    { value: 'DELIVERY', label: 'Giao hàng', icon: '🚚', desc: 'Giao đến tận nơi' },
                                ].map((type) => (
                                    <button
                                        key={type.value}
                                        onClick={() => setOrderType(type.value)}
                                        className={`p-5 rounded-xl border-2 text-left transition-all duration-300 hover:shadow-md ${orderType === type.value
                                            ? 'border-orange-500 bg-orange-50 shadow-md'
                                            : 'border-gray-200 hover:border-orange-200 bg-white'
                                            }`}
                                    >
                                        <span className="text-3xl mb-2 block">{type.icon}</span>
                                        <h3 className={`font-bold text-base ${orderType === type.value ? 'text-orange-600' : 'text-gray-800'}`}>{type.label}</h3>
                                        <p className="text-xs text-gray-500 mt-1">{type.desc}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Delivery Form */}
                        {orderType === 'DELIVERY' && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 animate-fadeIn">
                                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-black">2</span>
                                    Thông tin giao hàng
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Người nhận <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            value={deliveryInfo.recipientName}
                                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, recipientName: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                                            placeholder="Nguyễn Văn A"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Số điện thoại <span className="text-red-500">*</span></label>
                                        <input
                                            type="tel"
                                            value={deliveryInfo.recipientPhone}
                                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, recipientPhone: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                                            placeholder="0909 xxx xxx"
                                        />
                                    </div>
                                    <div className="md:col-span-2 relative">
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Địa chỉ chi tiết <span className="text-red-500">*</span>
                                            {searchingMap && <span className="ml-2 text-xs text-orange-400 font-normal animate-pulse">Đang tìm...</span>}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={deliveryInfo.street}
                                                onChange={handleStreetChange}
                                                onFocus={() => searchResults.length > 0 && setShowSuggestions(true)}
                                                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                                className="w-full px-4 py-3 pr-10 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                                                placeholder={GOOGLE_MAPS_KEY ? "Gõ địa chỉ để tìm tự động (vd: 17 Nguyễn Văn Cừ, Cần Thơ)" : "Nhập số nhà, tên đường..."}
                                                autoComplete="off"
                                            />
                                            {searchingMap ? (
                                                <Loader2 className="absolute right-3 top-3.5 w-4 h-4 text-orange-400 animate-spin" />
                                            ) : (
                                                <Search className="absolute right-3 top-3.5 w-4 h-4 text-gray-300" />
                                            )}
                                        </div>

                                        {/* Autocomplete Dropdown */}
                                        {showSuggestions && searchResults.length > 0 && (
                                            <div className="absolute z-20 w-full mt-1 bg-white rounded-xl shadow-2xl border border-gray-100 max-h-64 overflow-y-auto">
                                                <div className="px-3 py-2 text-xs text-gray-400 border-b border-gray-50 flex items-center gap-1">
                                                    <Search className="w-3 h-3" /> {searchResults.length} kết quả từ Google Maps
                                                </div>
                                                {searchResults.map((place, i) => (
                                                    <div
                                                        key={i}
                                                        onMouseDown={() => handleSelectLocation(place)}
                                                        className="p-3 border-b border-gray-50 hover:bg-orange-50 cursor-pointer text-sm flex items-start gap-2 last:border-0"
                                                    >
                                                        <MapPin className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                                                        <span className="text-gray-700 leading-snug">{place.display_name}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Phường/Xã</label>
                                        <input
                                            type="text"
                                            value={deliveryInfo.ward}
                                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, ward: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                                            placeholder="Phường 1"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Quận/Huyện <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            value={deliveryInfo.district}
                                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, district: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                                            placeholder="Quận 1"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Thành phố</label>
                                        <input
                                            type="text"
                                            value={deliveryInfo.city}
                                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, city: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm bg-gray-50"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Ghi chú giao hàng</label>
                                        <input
                                            type="text"
                                            value={deliveryInfo.note}
                                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, note: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all text-sm"
                                            placeholder="Gọi trước khi giao, để cổng..."
                                        />
                                    </div>
                                </div>

                                {/* Map Section */}
                                <div className="mt-6 pt-6 border-t border-gray-100">
                                    <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-orange-500" /> Bản đồ vị trí giao hàng
                                        <span className="ml-auto text-xs text-gray-400 font-normal">Click để ghim vị trí</span>
                                    </h3>

                                    {/* Map với Custom Icon và Polyline */}
                                    <MapWithCustomIcons mapCoords={mapCoords} onMapClick={handleMapClick} />

                                    <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                                        <MapPin className="w-3 h-3" />
                                        Click trực tiếp lên bản đồ để ghim và tự động điền địa chỉ.
                                    </p>
                                </div>

                            </div>
                        )}

                        {/* Order Items */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-black">
                                    {orderType === 'DELIVERY' ? '3' : '2'}
                                </span>
                                Món đã chọn ({checkoutTotalItems} phần)
                            </h2>
                            <div className="divide-y divide-gray-100">
                                {checkoutItems.map((item) => (
                                    <div key={item.menuItemId} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                                        {item.image ? (
                                            <img src={item.image} alt={item.name} className="w-16 h-16 rounded-xl object-cover shadow-sm" />
                                        ) : (
                                            <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-2xl">🍽️</div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold text-gray-800 text-sm">{item.name}</h3>
                                            {item.note && <p className="text-xs text-gray-400 mt-0.5">{item.note}</p>}
                                            <p className="text-xs text-gray-500 mt-1">x{item.quantity} • {formatPrice(item.unitPrice)}/phần</p>
                                        </div>
                                        <span className="font-bold text-orange-600 text-sm whitespace-nowrap">
                                            {formatPrice(item.subtotal || item.unitPrice * item.quantity)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Note */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h2 className="text-lg font-bold text-gray-800 mb-3">Ghi chú cho đơn hàng</h2>
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none text-sm transition-all"
                                rows={3}
                                placeholder="Không hành, ít cay, dị ứng hải sản..."
                            />
                        </div>
                    </div>

                    {/* RIGHT: Order Summary */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
                            <h2 className="text-lg font-bold text-gray-800 mb-5">Tóm tắt đơn hàng</h2>

                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Tạm tính ({checkoutTotalItems} phần)</span>
                                    <span className="font-semibold text-gray-800">{formatPrice(numericSubtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Phí dịch vụ (5%)</span>
                                    <span className="font-semibold text-gray-800">{formatPrice(serviceFee)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Thuế VAT (10%)</span>
                                    <span className="font-semibold text-gray-800">{formatPrice(taxes)}</span>
                                </div>
                                {orderType === 'DELIVERY' && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Phí giao hàng</span>
                                        <span className="font-semibold text-gray-800">{formatPrice(deliveryFee)}</span>
                                    </div>
                                )}
                                <div className="h-px bg-gray-200 my-3" />
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-gray-900 text-base">Tổng cộng</span>
                                    <span className="text-2xl font-black text-orange-600">{formatPrice(total)}</span>
                                </div>
                            </div>

                            <button
                                onClick={handleSubmit}
                                disabled={submitting || checkoutItems.length === 0}
                                className="w-full mt-6 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider flex items-center justify-center gap-2"
                            >
                                {submitting ? (
                                    <>
                                        <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                                        Đang xử lý...
                                    </>
                                ) : (
                                    <>
                                        Đặt hàng & Thanh toán
                                        <ArrowRight className="w-5 h-5" />
                                    </>
                                )}
                            </button>

                            <button
                                onClick={() => navigate('/menu')}
                                className="w-full mt-3 py-3 text-gray-500 hover:text-gray-800 font-semibold text-sm transition-colors"
                            >
                                ← Quay lại thực đơn
                            </button>

                            {/* Trust badges */}
                            <div className="mt-6 pt-5 border-t border-gray-100">
                                <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
                                    <ShieldCheck className="w-4 h-4 text-green-500" />
                                    Thanh toán an toàn & bảo mật
                                </div>
                                <div className="flex items-center gap-2 text-xs text-gray-400">
                                    <Check className="w-4 h-4 text-green-500" />
                                    VNPay • SePay • COD
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CheckoutPage;

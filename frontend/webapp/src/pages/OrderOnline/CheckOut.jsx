import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Polyline, useMapEvents, useMap, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useCart } from '../../context/CartContext';
import { orderAPI } from '../../services/orderAPI';
import StepIndicator from '../../components/order/StepIndicator';
import PaymentMethodSelector from '../../components/order/PaymentMethodSelector';
import OrderConfirmationModal from '../../components/order/OrderConfirmationModal';
import {
    MapPin, Search, ArrowRight, AlertTriangle, ShieldCheck, Truck,
    User, Phone, FileText
} from 'lucide-react';
import paymentAPI from '../../services/paymentAPI';
import { ToastProvider, useToast } from '../../components/ui/ToastNotification';
import {
    RESTAURANT_LAT, RESTAURANT_LNG, RESTAURANT_NAME,
    makeMapIcon, ICON_RESTAURANT_COLOR, ICON_CUSTOMER_COLOR,
} from '../../services/shippingAPI';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// Lazy-init HTML circle markers (L must be available in browser)
const getMapIcons = () => ({
    restaurant: makeMapIcon(L, ICON_RESTAURANT_COLOR, '🍽️'),
    customer: makeMapIcon(L, ICON_CUSTOMER_COLOR, '📍'),
});

const haversineDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const straightLine = R * 2 * Math.asin(Math.sqrt(a));
    return Math.round(straightLine * 1.3 * 10) / 10;
};

const calculateShippingFee = (distanceKm) => {
    if (distanceKm <= 3) return 15000;
    if (distanceKm <= 5) return 25000;
    if (distanceKm <= 10) return 35000;
    if (distanceKm <= 15) return 50000;
    return null;
};

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Chuyển tọa độ thành Tên Đường (Nominatim không giới hạn Billing)
const reverseGeocode = async (lat, lng) => {
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
            { headers: { 'Accept-Language': 'vi' } }
        );
        const data = await res.json();
        return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    } catch {
        return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    }
};

const MapClickHandler = ({ onLocationPick }) => {
    useMapEvents({
        click: async (e) => {
            const { lat, lng } = e.latlng;
            const address = await reverseGeocode(lat, lng);
            onLocationPick({ lat, lng, address });
        },
    });
    return null;
};

const MapFlyTo = ({ position }) => {
    const map = useMap();
    useEffect(() => {
        if (position) map.flyTo(position, 16, { duration: 1 });
    }, [position, map]);
    return null;
};

// ===================================================================
// INNER COMPONENT
// ===================================================================
const CheckOutInner = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { addToast } = useToast();
    const { items, getUserId, getUserName, loading: cartLoading } = useCart();

    const { selectedItems = [] } = location.state || {};
    const checkoutItems = selectedItems.length > 0 ? selectedItems : items;
    const checkoutSubtotal = checkoutItems.reduce((sum, item) => sum + (item.subtotal || item.unitPrice * item.quantity), 0);

    const [paymentMethod, setPaymentMethod] = useState('VNPAY');
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [gpsLoading, setGpsLoading] = useState(false);
    const [searchText, setSearchText] = useState('');
    
    // CUSTOM DROPDOWN CHỐNG SẬP
    const [searchResults, setSearchResults] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchDebounceRef = useRef(null);
    const dropdownRef = useRef(null);

    const defaultPos = { lat: RESTAURANT_LAT, lng: RESTAURANT_LNG };
    const [markerPos, setMarkerPos] = useState(null);
    const [distanceKm, setDistanceKm] = useState(null);
    const [deliveryFee, setDeliveryFee] = useState(null);
    const outOfRange = distanceKm !== null && deliveryFee === null;

    const [form, setForm] = useState({
        recipientName: '',
        phoneNumber: '',
        houseNumber: '', // Thêm trường số nhà nhập tay
        baseAddress: '', // Khu vực/Đường lấy từ map
        latitude: null,
        longitude: null,
        note: '',
    });
    
    // Tính toán địa chỉ đầy đủ ghép lại
    const fullAddress = form.houseNumber 
        ? `${form.houseNumber}, ${form.baseAddress || searchText}`
        : (form.baseAddress || searchText);


    const formatPrice = (p) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p || 0);
    const numericSubtotal = parseFloat(checkoutSubtotal) || 0;
    const taxAmount = numericSubtotal * 0.1;
    const orderTotal = numericSubtotal + taxAmount + (deliveryFee || 0);

    const [walletBalance, setWalletBalance] = useState(0);
    const [useWallet, setUseWallet] = useState(false);
    const [walletAmountInput, setWalletAmountInput] = useState('');

    useEffect(() => {
        const fetchWallet = async () => {
            const userId = getUserId();
            if (userId) {
                try {
                    const res = await paymentAPI.getWallet(userId);
                    setWalletBalance(res?.balance || 0);
                } catch (error) {
                    console.error('Failed to fetch wallet:', error);
                }
            }
        };
        fetchWallet();
    }, [getUserId]);

    let walletUsed = 0;
    if (useWallet && walletAmountInput) {
        walletUsed = parseFloat(walletAmountInput) || 0;
        if (walletUsed > walletBalance) walletUsed = walletBalance;
        if (walletUsed > orderTotal) walletUsed = orderTotal;
    }
    const finalTotal = orderTotal - walletUsed;

    useEffect(() => {
        if (!cartLoading && checkoutItems.length === 0) navigate('/menu');
    }, [checkoutItems, cartLoading, navigate]);

    useEffect(() => {
        const name = getUserName();
        if (name) setForm(f => ({ ...f, recipientName: name }));
    }, []);

    // Ẩn dropdown khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // CUSTOM SEARCH: Try Google => Fail => Nominatim Map
    const executeSearch = async (query) => {
        if (!query || query.length < 3) {
            setSearchResults([]);
            setShowSuggestions(false);
            return;
        }
        try {
            if (GOOGLE_MAPS_KEY) {
                const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query + ', Việt Nam')}&key=${GOOGLE_MAPS_KEY}&language=vi`);
                const data = await res.json();
                if (data.status === 'OK') {
                    setSearchResults(data.results.map(r => ({
                        display_name: r.formatted_address,
                        lat: r.geometry.location.lat,
                        lng: r.geometry.location.lng,
                    })));
                    setShowSuggestions(true);
                    return; // Ngừng nếu gg thành công
                }
            }
            // Fallback (Hoặc không có key gg, hoặc key gg bị khóa do chưa add billing Visa)
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=vn`);
            const data = await res.json();
            setSearchResults(data.map(d => ({
                display_name: d.display_name,
                lat: parseFloat(d.lat),
                lng: parseFloat(d.lon),
            })));
            setShowSuggestions(data.length > 0);
        } catch (error) {
            console.error('Search error:', error);
            setSearchResults([]);
            setShowSuggestions(false);
        }
    };

    const handleSearchChange = (e) => {
        const val = e.target.value;
        setSearchText(val);
        setShowSuggestions(false);
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => executeSearch(val), 600);
    };

    const handleLocationPick = ({ lat, lng, address }) => {
        setMarkerPos({ lat, lng });
        setForm(f => ({ ...f, baseAddress: address, latitude: lat, longitude: lng }));
        setSearchText(address);
        setShowSuggestions(false); // Ẩn dropwdown


        const km = haversineDistance(RESTAURANT_LAT, RESTAURANT_LNG, lat, lng);
        const fee = calculateShippingFee(km);
        setDistanceKm(km);
        setDeliveryFee(fee);

        if (fee === null) {
            addToast({
                type: 'warning',
                title: 'Ngoài vùng giao hàng',
                message: `Địa chỉ cách nhà hàng ${km} km. Vui lòng chọn địa chỉ trong vòng 15 km.`,
                duration: 5000,
            });
        } else {
            addToast({
                type: 'success',
                title: 'Đã chọn địa chỉ giao hàng ✓',
                message: `Khoảng cách ${km} km • Phí giao hàng: ${formatPrice(fee)}`,
                duration: 3500,
            });
        }
    };

    const handleMyLocation = () => {
        if (!navigator.geolocation) {
            addToast({ type: 'error', title: 'Trình duyệt không hỗ trợ GPS.' });
            return;
        }
        setGpsLoading(true);
        addToast({ type: 'info', title: 'Đang lấy vị trí của bạn...', duration: 3000 });
        navigator.geolocation.getCurrentPosition(
            async ({ coords }) => {
                const { latitude: lat, longitude: lng } = coords;
                const address = await reverseGeocode(lat, lng);
                handleLocationPick({ lat, lng, address });
                setGpsLoading(false);
            },
            () => {
                addToast({ type: 'error', title: 'Không thể lấy vị trí', message: 'Vui lòng cấp quyền GPS cho trình duyệt.' });
                setGpsLoading(false);
            }
        );
    };

    const handleCompleteOrder = () => {
        if (!form.recipientName || !form.phoneNumber) {
            addToast({ type: 'warning', title: 'Thiếu thông tin', message: 'Vui lòng điền họ tên và số điện thoại người nhận.'});
            return;
        }
        if (!markerPos) {
            addToast({ type: 'warning', title: 'Chưa chọn địa chỉ', message: 'Vui lòng nhập địa chỉ giao hàng và chọn từ gợi ý.'});
            return;
        }
        if (outOfRange) {
            addToast({ type: 'error', title: 'Ngoài vùng phục vụ', message: 'Vui lòng chọn địa chỉ khác trong phạm vi 15 km.'});
            return;
        }
        setShowConfirmation(true);
    };

    if (cartLoading || checkoutItems.length === 0) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center gap-4">
                    <div className="animate-spin h-12 w-12 border-4 border-red-500 border-t-transparent rounded-full" />
                </div>
            </div>
        );
    }

    return (
        <>
            <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossOrigin="" />

            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50/20 to-slate-100 pt-24 pb-24">
                <div className="container mx-auto px-4 max-w-7xl">
                    <div className="mb-8">
                        <StepIndicator currentStep={2} />
                        <div className="text-center mt-2">
                            <h1 className="text-3xl md:text-4xl font-serif font-bold text-gray-900 tracking-tight">Xác nhận đơn hàng</h1>
                            <p className="text-gray-400 text-sm mt-2">Điền thông tin giao hàng và chọn vị trí trên bản đồ</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                        <div className="xl:col-span-3 space-y-5">
                            {/* THÔNG TIN NGƯỜI NHẬN */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2.5">
                                    <span className="w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-black shrink-0">1</span>
                                    <span className="text-sm uppercase tracking-wider text-gray-700">Thông tin người nhận</span>
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Họ và tên <span className="text-red-500">*</span></label>
                                        <input value={form.recipientName} onChange={e => setForm(f => ({ ...f, recipientName: e.target.value }))} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 outline-none bg-gray-50 focus:bg-white" placeholder="Nguyễn Văn A" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Số điện thoại <span className="text-red-500">*</span></label>
                                        <div className="flex gap-2">
                                            <span className="flex items-center px-3 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 font-medium">+84</span>
                                            <input type="tel" value={form.phoneNumber} onChange={e => setForm(f => ({ ...f, phoneNumber: e.target.value }))} className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 outline-none bg-gray-50 focus:bg-white" placeholder="098 765 4321" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* BẢN ĐỒ VÀ TÌM KIẾM THEO ĐƯỜNG/KHU VỰC */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2.5 text-sm uppercase tracking-wider">
                                        <span className="w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-black shrink-0">2</span>
                                        Địa chỉ giao hàng {markerPos && <span className="text-emerald-600 text-xs font-normal bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">✓ Đã chọn</span>}
                                    </h3>
                                    <button onClick={handleMyLocation} disabled={gpsLoading} className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl disabled:opacity-60 transition-colors">
                                        {gpsLoading ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <MapPin className="w-3.5 h-3.5" />} Vị trí của tôi
                                    </button>
                                </div>

                                <div className="p-6 space-y-4">
                                    {/* Bước 2.1: Nhập số nhà theo ý khách */}
                                    <div>
                                        <label className="text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">Chi tiết số nhà, Tòa nhà, Ngõ/Hẻm</label>
                                        <input
                                            type="text"
                                            value={form.houseNumber}
                                            onChange={e => setForm(f => ({ ...f, houseNumber: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 outline-none bg-white transition-all shadow-sm"
                                            placeholder="VD: 48B Hẻm 51, Tòa nhà KTX B..."
                                        />
                                    </div>

                                    {/* Bước 2.2: Chọn đường/phường */}
                                    <div className="relative" ref={dropdownRef}>
                                        <label className="text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">Tìm Khu vực, Tên đường</label>
                                        <div className="relative z-50">
                                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={searchText}
                                                onChange={handleSearchChange}
                                                onFocus={() => { if(searchResults.length > 0) setShowSuggestions(true); }}
                                                className="w-full pl-10 pr-4 py-3 border-2 border-emerald-100 rounded-xl text-sm focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition-all bg-white shadow-sm"
                                                placeholder="VD: Nguyễn Văn Cừ Nối Dài, An Bình..."
                                                autoComplete="off"
                                            />
                                        </div>
                                        
                                        {/* DROPDOWN MENU TỰ CODE */}
                                        {showSuggestions && searchResults.length > 0 && (
                                            <div className="absolute top-[85px] left-0 right-0 bg-white border border-gray-100 shadow-xl rounded-xl z-[99999] overflow-hidden max-h-60 overflow-y-auto">
                                                {searchResults.map((loc, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => handleLocationPick({ lat: loc.lat, lng: loc.lng, address: loc.display_name })}
                                                        className="w-full text-left px-4 py-3 hover:bg-emerald-50 transition-colors border-b last:border-0 border-gray-50 flex items-start gap-3"
                                                    >
                                                        <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                                        <span className="text-sm text-gray-700 leading-snug">{loc.display_name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-400 flex items-center gap-1.5"><span>💡</span> Gõ đường/phường hoặc click trên bản đồ để ghim vị trí lấy tọa độ.</p>
                                </div>

                                <div className="h-72 z-0 relative border-t border-gray-100">
                                    <MapContainer center={[defaultPos.lat, defaultPos.lng]} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl={true}>
                                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                                        <MapClickHandler onLocationPick={handleLocationPick} />
                                        {markerPos && <MapFlyTo position={[markerPos.lat, markerPos.lng]} />}

                                        {/* Marker nhà hàng (điểm xuất phát) */}
                                        <Marker
                                            position={[RESTAURANT_LAT, RESTAURANT_LNG]}
                                            icon={getMapIcons().restaurant}
                                        >
                                            <Popup>
                                                <div className="font-semibold text-fuchsia-700">🍽️ {RESTAURANT_NAME}</div>
                                                <div className="text-xs text-gray-500">Điểm xuất phát giao hàng</div>
                                            </Popup>
                                        </Marker>

                                        {/* Marker địa chỉ khách */}
                                        {markerPos && (
                                            <Marker
                                                position={[markerPos.lat, markerPos.lng]}
                                                icon={getMapIcons().customer}
                                                draggable
                                                eventHandlers={{ dragend: async (e) => { const { lat, lng } = e.target.getLatLng(); const address = await reverseGeocode(lat, lng); handleLocationPick({ lat, lng, address }); } }}
                                            >
                                                <Popup>
                                                    <div className="font-semibold text-blue-700">📍 Địa chỉ giao hàng của bạn</div>
                                                </Popup>
                                            </Marker>
                                        )}

                                        {/* Đường nối nhà hàng → khách (tĩnh, để ước lượng khoảng cách) */}
                                        {markerPos && (
                                            <Polyline
                                                positions={[
                                                    [RESTAURANT_LAT, RESTAURANT_LNG],
                                                    [markerPos.lat, markerPos.lng],
                                                ]}
                                                color={outOfRange ? '#ef4444' : '#3b82f6'}
                                                dashArray="6 6"
                                                weight={2.5}
                                                opacity={0.65}
                                            />
                                        )}
                                    </MapContainer>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2.5 text-sm uppercase tracking-wider">
                                    <span className="w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-black shrink-0">3</span><FileText className="w-4 h-4 text-gray-500" /> Ghi chú đơn hàng
                                </h3>
                                <textarea value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 outline-none resize-none bg-gray-50 focus:bg-white" rows={3} placeholder="Giao giờ hành chính, gọi trước khi giao..." />
                            </div>

                            <PaymentMethodSelector selected={paymentMethod} onSelect={setPaymentMethod} />
                        </div>

                        {/* RIGHT: ORDER SUMMARY */}
                        <div className="xl:col-span-2">
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24 z-10">
                                <h2 className="text-base font-bold text-gray-800 mb-5 flex items-center gap-2"><span className="w-2 h-2 bg-red-500 rounded-full"></span>Tóm tắt đơn hàng</h2>
                                <div className="space-y-3 max-h-60 overflow-y-auto pr-1 mb-5">
                                    {checkoutItems.map((item) => (
                                        <div key={item.menuItemId} className="flex items-center gap-3">
                                            {item.image ? <img src={item.image} alt={item.name} className="w-12 h-12 rounded-xl object-cover shrink-0" /> : <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center text-lg shrink-0">🍽️</div>}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-800 truncate">{item.name}</p>
                                                <p className="text-xs text-gray-400">× {item.quantity}</p>
                                            </div>
                                            <span className="text-sm font-bold text-gray-700 shrink-0">{formatPrice(item.subtotal || (item.unitPrice * item.quantity))}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="space-y-2 text-sm border-t border-gray-100 pt-4">
                                    <div className="flex justify-between text-gray-500"><span>Tạm tính</span><span className="font-semibold text-gray-700">{formatPrice(numericSubtotal)}</span></div>
                                    <div className="flex justify-between text-gray-500"><span>Thuế VAT (10%)</span><span className="font-semibold text-gray-700">{formatPrice(taxAmount)}</span></div>
                                    <div className="flex justify-between text-gray-500">
                                        <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-gray-400" /> Phí giao {distanceKm !== null && `(${distanceKm} km)`}</span>
                                        {outOfRange ? <span className="font-semibold text-red-500 text-xs">Ngoài vùng</span> : deliveryFee !== null ? <span className="font-semibold text-red-600">{formatPrice(deliveryFee)}</span> : <span className="font-semibold text-gray-400 text-xs italic">Chọn địa chỉ</span>}
                                    </div>
                                </div>

                                {outOfRange && <div className="flex items-start gap-2 mt-3 p-3 bg-red-50 border border-red-200 rounded-xl"><AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /><p className="text-xs text-red-600 leading-snug">Địa chỉ cách nhà hàng <strong>{distanceKm} km</strong> — ngoài vùng giao hàng.</p></div>}

                                {walletBalance > 0 && (
                                    <div className="mt-4 p-4 bg-red-50 rounded-xl border border-red-100">
                                        <div className="flex items-center gap-2 mb-3">
                                            <input type="checkbox" id="useWallet" checked={useWallet} onChange={(e) => setUseWallet(e.target.checked)} className="w-4 h-4 text-red-600 rounded" />
                                            <label htmlFor="useWallet" className="text-sm font-bold text-red-800 flex-1 cursor-pointer">Dùng Ví Hệ Thống</label>
                                            <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">Khả dụng: {formatPrice(walletBalance)}</span>
                                        </div>
                                        {useWallet && (
                                            <div className="mt-2 relative">
                                                <input type="number" value={walletAmountInput} onChange={(e) => { const val = Math.max(0, Math.min(Number(e.target.value) || 0, walletBalance, orderTotal)); setWalletAmountInput(val === 0 ? '' : val); }} placeholder="Số tiền..." className="w-full pl-4 pr-16 py-2 border border-red-200 rounded-lg text-sm text-red-700 font-semibold focus:ring-2 focus:ring-red-400" />
                                                <button onClick={() => setWalletAmountInput(Math.min(walletBalance, orderTotal))} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-red-600 bg-red-100 hover:bg-red-200 px-2 py-1 rounded">TỐI ĐA</button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="flex flex-col mt-4 pt-4 border-t border-gray-200 space-y-2">
                                    <div className="flex justify-between items-center mt-2">
                                        <span className="font-bold text-gray-900 text-lg">Cần thanh toán</span>
                                        <span className="text-2xl font-black text-red-600">{formatPrice(finalTotal)}</span>
                                    </div>
                                </div>

                                {/* Khung địa chỉ Final */}
                                {(form.baseAddress || form.houseNumber) && (
                                    <div className="mt-3 p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                                        <p className="text-xs font-semibold text-emerald-800 mb-1">Giao đến:</p>
                                        <p className="text-[13px] text-emerald-900 leading-relaxed font-medium">
                                            {fullAddress || "Chưa nhập chi tiết..."}
                                        </p>
                                    </div>
                                )}

                                <button onClick={handleCompleteOrder} disabled={submitting || !markerPos || outOfRange} className="w-full mt-5 py-4 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 disabled:from-gray-300 disabled:to-gray-300 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 group shadow-sm transition-all">
                                    Đặt hàng ngay <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <OrderConfirmationModal
                isOpen={showConfirmation}
                onClose={() => setShowConfirmation(false)}
                orderPayload={{
                    orderType: 'DELIVERY', customerId: getUserId(), customerName: getUserName(), note: form.note || '',
                    currentLatitude: form.latitude, currentLongitude: form.longitude, shippingFee: deliveryFee,
                    deliveryInfo: { 
                        recipientName: form.recipientName,
                        phoneNumber: form.phoneNumber,
                        address: fullAddress, 
                        latitude: form.latitude, 
                        longitude: form.longitude,
                        note: form.note || '',
                        shippingFee: deliveryFee 
                    },
                    selectedMenuItemIds: checkoutItems.map(i => i.menuItemId), walletAmountUsed: walletUsed > 0 ? walletUsed : undefined,
                }}
                items={checkoutItems} deliveryAddress={fullAddress} deliveryFee={deliveryFee}
                distanceKm={distanceKm} total={orderTotal} walletUsed={walletUsed}
                finalTotal={finalTotal} formatPrice={formatPrice} paymentMethod={paymentMethod}
            />

        </>
    );
};

const CheckOut = () => (<ToastProvider><CheckOutInner /></ToastProvider>);
export default CheckOut;

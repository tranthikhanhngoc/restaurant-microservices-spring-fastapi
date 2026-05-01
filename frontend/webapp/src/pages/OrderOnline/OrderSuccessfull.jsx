import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { ReceiptText, ClipboardList, ArrowRight, Plus } from 'lucide-react';
import { orderAPI } from '../../services/orderAPI';
import { menuAPI } from '../../services/menuAPI';
import StepIndicator from '../../components/order/StepIndicator';

const OrderSuccessfull = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const { user } = useUser();
    const isWaiter = user?.publicMetadata?.role === 'WAITER' || user?.publicMetadata?.role === 'admin';
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [suggestedItems, setSuggestedItems] = useState([]);

    const formatPrice = (price) =>
        new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price || 0);

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return (
            d.toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' }) +
            ' lúc ' +
            d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        );
    };

    useEffect(() => {
        if (!orderId || orderId === 'unknown') { setLoading(false); return; }
        (async () => {
            try {
                const apiRes = await orderAPI.getOrderById(orderId);
                const orderData = apiRes?.data ?? apiRes;
                setOrder(orderData);

                const menuData = await menuAPI.getAll('TẤT CẢ');
                if (menuData && menuData.length > 0) {
                    const shuffled = [...menuData].sort(() => 0.5 - Math.random());
                    setSuggestedItems(shuffled.slice(0, 4));
                }
            } catch (e) {
                console.error('Lỗi load đơn hoặc menu:', e);
            } finally {
                setLoading(false);
            }
        })();
    }, [orderId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin h-12 w-12 border-4 border-red-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    const orderCode = order?.orderCode || (orderId ? `#${orderId.slice(-8).toUpperCase()}` : '#—');
    const totalAmount = order?.pricing?.totalAmount ?? order?.pricing?.subtotal ?? 0;
    const createdAt = order?.createdAt;
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-red-50/20 to-gray-50 pt-8 pb-20 font-sans">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
                <StepIndicator currentStep={4} />

                {/* Tiêu đề trang in nghiêng */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl md:text-5xl font-black text-red-600 tracking-tighter italic font-serif mb-2">
                        Đặt Hàng Thành Công!
                    </h1>
                    <p className="text-gray-500 text-sm max-w-md mx-auto">
                        Cảm ơn bạn đã lựa chọn Certified Flavor. Đơn hàng của bạn đang được đầu bếp của chúng tôi chuẩn bị chu đáo.
                    </p>
                </div>

                {/* Main Content Area - Phong cách giống /cart */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 mb-12">
                    <div className="rounded-2xl p-5 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0">
                                <ReceiptText className="w-6 h-6 text-red-600" strokeWidth={2.5} />
                            </div>
                            <div>
                                <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-widest mb-0.5">
                                    Mã Đơn Hàng
                                </p>
                                <p className="text-xl md:text-2xl font-black text-gray-900 tracking-tight font-mono">
                                    {orderCode}
                                </p>
                            </div>
                        </div>

                        <div className="flex sm:justify-end">
                            <div className="flex flex-col items-start sm:items-end w-full">
                                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-100 shadow-sm">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                    </span>
                                    Đã xác nhận
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 text-base mb-8">
                        <div className="flex justify-between items-center pb-4 border-b border-gray-50">
                            <span className="text-gray-500">Thời gian đặt</span>
                            <span className="font-semibold text-gray-800">{formatDate(createdAt)}</span>
                        </div>
                        <div className="flex justify-between items-center pb-4 border-b border-gray-50">
                            <span className="text-gray-500">Phương thức</span>
                            <span className="font-semibold text-gray-800 flex items-center gap-2">
                                <span className="text-red-500 text-lg">
                                    {order?.paymentMethod === 'CASH' ? '💵' : '💳'}
                                </span>
                                {order?.paymentMethod === 'CASH' ? 'Thanh toán tiền mặt' : 
                                 order?.paymentMethod === 'Chuyển khoản' ? 'Chuyển khoản ngân hàng' : 
                                 order?.paymentMethod || 'Thanh toán trực tuyến'}
                            </span>
                        </div>
                        <div className="flex justify-between items-center pb-4 border-b border-gray-50">
                            <span className="text-gray-500">
                                {order?.orderType === 'DINE_IN' ? 'Hình thức' : 
                                 order?.orderType === 'TAKEAWAY' ? 'Nhận hàng' : 'Dự kiến giao'}
                            </span>
                            <span className="font-semibold text-gray-800">
                                {order?.orderType === 'DINE_IN' ? 'Dùng tại bàn' : 
                                 order?.orderType === 'TAKEAWAY' ? 'Nhận tại cửa hàng' : '25–35 phút'}
                            </span>
                        </div>
                    </div>

                    <div className="bg-red-50/80 rounded-2xl p-5 md:p-6 border border-red-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4">
                        <div>
                            <span className="text-lg font-bold text-red-800 block mb-0.5">Tổng thanh toán</span>
                            <span className="text-xs font-medium text-red-500/80">Đã bao gồm thuế và phí dịch vụ</span>
                        </div>
                        <span className="text-3xl md:text-4xl font-black text-red-600 tracking-tight">
                            {formatPrice(totalAmount)}
                        </span>
                    </div>

                    {/* Action buttons */}
                    <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                        {isWaiter ? (
                            <Link
                                to="/waiter/tables"
                                className="w-full sm:w-auto px-8 py-3.5 bg-gray-900 hover:bg-red-600 text-white font-bold rounded-full shadow-lg shadow-gray-200/50 hover:shadow-red-200 transition-all duration-300 transform hover:-translate-y-0.5 text-sm tracking-wide flex items-center justify-center gap-2"
                            >
                                Quay Về Sơ Đồ Bàn
                                <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/profile?tab=orders&type=online"
                                    className="w-full sm:w-auto px-8 py-3.5 bg-transparent border border-gray-300 hover:border-gray-900 text-gray-700 hover:text-gray-900 font-bold rounded-full transition-all duration-300 text-sm tracking-wide flex items-center justify-center gap-2 group"
                                >
                                    <ClipboardList className="w-5 h-5 text-gray-400 group-hover:text-gray-700 transition-colors" />
                                    Lịch Sử Đơn Hàng
                                </Link>
                                <Link
                                    to="/menu"
                                    className="w-full sm:w-auto px-8 py-3.5 bg-gray-900 hover:bg-red-600 text-white font-bold rounded-full shadow-lg shadow-gray-200/50 hover:shadow-red-200 transition-all duration-300 transform hover:-translate-y-0.5 text-sm tracking-wide flex items-center justify-center gap-2"
                                >
                                    Tiếp Tục Mua Sắm
                                    <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                                </Link>
                            </>
                        )}
                    </div>
                </div>

                {/* Gợi ý món - grid responsive tốt hơn */}
                <div className="mb-16">
                    <div className="flex items-center justify-between mb-6 px-1 md:px-2">
                        <h2 className="text-xl md:text-2xl font-black text-gray-900">Có Thể Bạn Sẽ Thích</h2>
                        <Link to="/menu" className="text-base text-red-600 hover:text-red-700 font-bold flex items-center gap-2 group">
                            Xem toàn bộ menu <span className="transform group-hover:translate-x-2 transition-transform">→</span>
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                        {suggestedItems.map((item) => (
                            <Link
                                key={item.id}
                                to="/menu"
                                className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl border border-gray-100 transition-all duration-300 group flex flex-col h-full"
                            >
                                <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                                    <img
                                        src={item.image || "https://placehold.co/400x300?text=No+Image"}
                                        alt={item.name}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                        onError={(e) => { e.target.src = "https://placehold.co/400x300?text=Error" }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400" />
                                    {item.category && (
                                        <span className="absolute top-3 left-3 bg-white/95 text-red-600 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-md shadow-sm">
                                            {item.category}
                                        </span>
                                    )}
                                </div>
                                <div className="p-4 md:p-5 flex flex-col flex-1">
                                    <h3 className="font-bold text-gray-900 text-base md:text-lg leading-tight mb-2 group-hover:text-red-600 transition-colors line-clamp-2">
                                        {item.name}
                                    </h3>
                                    <div className="mt-auto pt-3 flex items-end justify-between">
                                        <div>
                                            <span className="text-xs text-gray-400 line-through block mb-0.5">
                                                {formatPrice(item.price * 1.2)}
                                            </span>
                                            <span className="text-red-600 font-black text-lg md:text-xl leading-none">
                                                {formatPrice(item.price)}
                                            </span>
                                        </div>
                                        <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors">
                                            <Plus className="w-5 h-5" />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderSuccessfull;
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { orderAPI } from '../../services/orderAPI';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Landmark, Copy } from 'lucide-react';

const OrderConfirmation = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    const formatPrice = (price) =>
        new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                setLoading(true);
                const data = await orderAPI.getOrderById(orderId);
                setOrder(data?.data || data);
            } catch (error) {
                console.error('Error fetching order:', error);
            } finally {
                setLoading(false);
            }
        };
        if (orderId) fetchOrder();
    }, [orderId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    const orderNumber = order?.orderNumber || order?.id || orderId;
    const totalAmount = order?.totalAmount || order?.total || 0;
    const bankInfo = {
        bankName: 'TPBank',
        bankFullName: 'Ngân hàng TMCP Tiên Phong',
        accountHolder: 'CERTIFIED FLAVOR',
        accountNumber: '88128867679',
        amount: totalAmount,
        content: `Thanh toan CF${orderNumber}`,
    };

    const qrData = `${bankInfo.bankName}|${bankInfo.accountNumber}|${bankInfo.amount}|${bankInfo.content}`;

    const handleDownloadQR = () => {
        const svg = document.querySelector('#payment-qr-code svg');
        if (!svg) return;
        const svgData = new XMLSerializer().serializeToString(svg);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            const a = document.createElement('a');
            a.download = `payment-qr-${orderNumber}.png`;
            a.href = canvas.toDataURL('image/png');
            a.click();
        };
        img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/20 to-gray-50 py-12">
            <div className="container mx-auto px-4 max-w-4xl">
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="grid grid-cols-1 md:grid-cols-2">
                        {/* LEFT: QR Code */}
                        <div className="p-8 flex flex-col items-center justify-center bg-gradient-to-b from-white to-gray-50 border-r border-gray-100">
                            {/* Brand */}
                            <div className="flex items-center gap-2 mb-6">
                                <span className="text-xl">🍽️</span>
                                <span className="font-bold text-gray-800">Certified Flavor</span>
                            </div>

                            {/* QR */}
                            <div
                                id="payment-qr-code"
                                className="p-4 bg-white rounded-2xl shadow-md border border-gray-100 mb-6"
                            >
                                <QRCodeSVG
                                    value={qrData}
                                    size={220}
                                    bgColor="#ffffff"
                                    fgColor="#000000"
                                    level="H"
                                    includeMargin={true}
                                />
                            </div>

                            {/* Download */}
                            <button
                                onClick={handleDownloadQR}
                                className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold text-sm transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                Tải ảnh QR
                            </button>
                        </div>

                        {/* RIGHT: Bank Info */}
                        <div className="p-8">
                            {/* Bank Header */}
                            <div className="text-center mb-6">
                                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                                    <Landmark className="w-6 h-6 text-purple-600" />
                                </div>
                                <h3 className="font-bold text-gray-900">{bankInfo.bankName}</h3>
                                <p className="text-xs text-gray-500">{bankInfo.bankFullName}</p>
                            </div>

                            {/* Bank Details */}
                            <div className="space-y-0 rounded-xl border border-gray-200 overflow-hidden">
                                <div className="flex justify-between items-center px-4 py-3 bg-white">
                                    <span className="text-sm text-gray-500">Thụ hưởng</span>
                                    <span className="text-sm font-bold text-gray-800">{bankInfo.accountHolder}</span>
                                </div>
                                <div className="flex justify-between items-center px-4 py-3 bg-gray-50 border-t border-gray-100">
                                    <span className="text-sm text-gray-500">Số tài khoản</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-gray-800 font-mono">{bankInfo.accountNumber}</span>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(bankInfo.accountNumber);
                                            }}
                                            className="text-emerald-500 hover:text-emerald-600"
                                            title="Copy"
                                        >
                                            <Copy className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center px-4 py-3 bg-white border-t border-gray-100">
                                    <span className="text-sm text-gray-500">Số tiền</span>
                                    <span className="text-sm font-bold text-emerald-600">{formatPrice(bankInfo.amount)}</span>
                                </div>
                                <div className="flex justify-between items-center px-4 py-3 bg-yellow-50 border-t border-gray-100">
                                    <span className="text-sm text-gray-500">Nội dung</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-gray-800">{bankInfo.content}</span>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(bankInfo.content);
                                            }}
                                            className="text-emerald-500 hover:text-emerald-600"
                                            title="Copy"
                                        >
                                            <Copy className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Warning */}
                            <p className="text-xs text-gray-400 text-center mt-4 leading-relaxed">
                                Vui lòng <span className="text-gray-600 font-semibold">đúng nội dung chuyển khoản</span> để đơn hàng được xác nhận tự động.
                            </p>

                            {/* Actions */}
                            <div className="flex items-center justify-between mt-6">
                                <Link
                                    to="/menu"
                                    className="text-sm text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1 transition-colors"
                                >
                                    ← Quay lại
                                </Link>
                                <Link
                                    to={`/order/success/${orderId}`}
                                    className="text-sm text-gray-500 hover:text-gray-700 font-medium flex items-center gap-1 transition-colors"
                                >
                                    Xong, chờ thanh toán →
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderConfirmation;

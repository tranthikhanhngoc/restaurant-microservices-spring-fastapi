import React from 'react';
import { X, Download } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const QRCodeModal = ({ isOpen, onClose, table }) => {
    if (!isOpen || !table) return null;

    const qrValue = `${table.id}|${table.qrCodeToken || ''}`;

    const handleDownload = () => {
        const canvas = document.getElementById('modal-qr-canvas');
        if (canvas) {
            const url = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = url;
            link.download = `QR_Ban_${table.name}.png`;
            link.click();
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 relative">
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <X className="w-5 h-5 text-gray-500" />
                </button>

                {/* Header */}
                <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">
                        Mã QR - Bàn {table.name}
                    </h2>
                    <p className="text-sm text-gray-500">
                        {table.areaName || 'Khu vực'}
                    </p>
                </div>

                {/* QR Code */}
                <div className="flex justify-center mb-6">
                    <div className="bg-white p-6 rounded-2xl border-4 border-gray-200 shadow-lg">
                        <QRCodeCanvas
                            id="modal-qr-canvas"
                            value={qrValue}
                            size={256}
                            level="H"
                            includeMargin={true}
                        />
                    </div>
                </div>

                {/* Token info */}
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                    <p className="text-xs text-gray-500 mb-1 uppercase font-semibold">Token bảo mật:</p>
                    <p className="text-sm font-mono text-gray-700 break-all">
                        {table.qrCodeToken || 'Không có token'}
                    </p>
                </div>

                {/* Instructions */}
                <div className="bg-admin-primary-50 rounded-xl p-4 mb-6">
                    <p className="text-sm text-admin-primary-800">
                        <span className="font-semibold">💡 Hướng dẫn:</span> Khách hàng quét mã QR này để xem menu và đặt món trực tiếp từ bàn.
                    </p>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={handleDownload}
                        className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 hover:from-admin-primary-600 hover:to-admin-primary-700 text-white rounded-xl font-semibold transition-all shadow-lg"
                    >
                        <Download className="w-5 h-5" />
                        Tải xuống
                    </button>
                    <button
                        onClick={handlePrint}
                        className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-colors"
                    >
                        In ngay
                    </button>
                </div>
            </div>
        </div>
    );
};

export default QRCodeModal;

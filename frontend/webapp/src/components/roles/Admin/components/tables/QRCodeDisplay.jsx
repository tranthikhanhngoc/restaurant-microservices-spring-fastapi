import React from 'react';

const QRCodeDisplay = ({ qrCode, onGenerate, onScan, onManualInput }) => {
    return (
        // 1. Container chính - khoảng cách đều, dễ đọc
        <div className="space-y-4">
            {/* 2. Label chung cho phần QR */}
            <label className="block text-sm font-semibold text-gray-700 mb-2">
                Mã QR dành cho bàn này
            </label>

            {/* 3. Khu vực preview QR - nền xám nhạt, border dashed */}
            <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center min-h-[180px]">
                {qrCode ? (
                    // 4. Khi đã có QR: hiển thị ảnh + text trạng thái
                    <div className="space-y-3">
                        <img
                            src={qrCode}
                            alt="QR Code"
                            className="w-32 h-32 mx-auto object-contain"
                        />
                        <p className="text-xs text-gray-500 text-center">
                            Mã QR đã được tạo
                        </p>
                    </div>
                ) : (
                    // 5. Khi chưa có QR: placeholder + hướng dẫn
                    <div className="text-center">
                        <div className="w-32 h-32 bg-gray-200 rounded-lg flex items-center justify-center mb-3 mx-auto">
                            <span className="text-gray-400 text-sm">Chưa có QR</span>
                        </div>
                        <p className="text-xs text-gray-500">
                            Nhấn "Tạo mã QR" để tạo mã mới
                        </p>
                    </div>
                )}
            </div>

            {/* 6. Hai nút hành động chính (Tạo & Quét) - grid 2 cột */}
            <div className="grid grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={onGenerate}
                    className="px-4 py-2.5 bg-admin-primary-500 hover:bg-admin-primary-600 text-white rounded-xl font-medium transition-colors shadow-sm"
                >
                    Tạo mã QR
                </button>
                <button
                    type="button"
                    onClick={onScan}
                    className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
                >
                    Quét QR
                </button>
            </div>

            {/* 7. Input thủ công - cho phép nhập token tùy chỉnh */}
            <div>
                <label className="block text-xs text-gray-600 mb-2">
                    Hoặc nhập mã thủ công:
                </label>
                <input
                    type="text"
                    placeholder="Nhập mã QR thủ công (ví dụ: TABLE_12)"
                    onChange={(e) => onManualInput(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-200 focus:border-admin-primary-300 transition-all text-sm"
                />
            </div>
        </div>
    );
};

export default QRCodeDisplay;
import React, { useState } from 'react';
import { X, Download, Eye, QrCode, ArrowLeft, Info } from 'lucide-react';
import { areaData, floorData, tableTypeData } from '../../data/mockData';

const AddTableModal = ({ isOpen, onClose, onSave }) => {
    // 1. State form chứa toàn bộ thông tin bàn mới
    const [formData, setFormData] = useState({
        name: '',
        area_id: '',
        category_id: '',
        table_type: 'square',
        min_capacity: 2,
        max_capacity: 4,
        status: 'available',
        qr_code_token: '',
        is_active: true
    });

    // 2. State toggle hiển thị preview (hiện tại chưa dùng, có thể mở rộng sau)
    const [showPreview, setShowPreview] = useState(false);

    if (!isOpen) return null;

    // 3. Xử lý submit form → tạo QR token + gọi callback onSave
    const handleSubmit = (e) => {
        e.preventDefault();
        const qrToken = `TABLE_${formData.name}_${Date.now()}`; // token unique
        onSave({ ...formData, qr_code_token: qrToken });
        handleClose();
    };

    // 4. Reset form + đóng modal
    const handleClose = () => {
        setFormData({
            name: '', area_id: '', category_id: '', table_type: 'square',
            min_capacity: 2, max_capacity: 4, status: 'available',
            qr_code_token: '', is_active: true
        });
        onClose();
    };

    // 5. Tạo link QR động (dùng api.qrserver.com) và trigger download
    const handleDownloadQR = () => {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=TABLE_${formData.name}`;
        const link = document.createElement('a');
        link.href = qrUrl;
        link.download = `QR_${formData.name}.png`;
        link.click();
    };

    return (
        // 6. Overlay modal full màn hình + backdrop blur
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">

                {/* 7. Header modal */}
                <div className="bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={handleClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">Thêm bàn mới</h2>
                            <p className="text-sm text-gray-500">
                                Cấu hình thông tin bàn và tạo mã QR tự động cho khu vực của bạn.
                            </p>
                        </div>
                    </div>
                    <button className="text-admin-primary-500 hover:text-admin-primary-600 font-medium text-sm">
                        XEM TRƯỚC HIỂN THỊ
                    </button>
                </div>

                {/* 8. Nội dung chính - chia 2 cột lớn (form + preview) */}
                <div className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                        {/* 9. Cột trái (2/3) - Form nhập liệu */}
                        <div className="lg:col-span-2 space-y-6">
                            <form onSubmit={handleSubmit} className="space-y-5">

                                {/* Tên bàn + Khu vực */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Tên / Số bàn *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="Bàn 12"
                                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-admin-primary-400 focus:border-transparent transition-all"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Chọn Khu vực *
                                        </label>
                                        <select
                                            required
                                            value={formData.area_id}
                                            onChange={(e) => setFormData({ ...formData, area_id: e.target.value })}
                                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-admin-primary-400 focus:border-transparent transition-all"
                                        >
                                            <option value="">Tầng 1</option>
                                            {floorData.map((floor) => (
                                                <option key={floor.id} value={floor.id}>
                                                    {floor.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Loại bàn (vuông/tròn) - nút toggle */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                                        Loại bàn
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, table_type: 'square' })}
                                            className={`flex items-center gap-2 px-6 py-3 rounded-lg border-2 font-medium transition-all ${formData.table_type === 'square'
                                                ? 'border-admin-primary-500 bg-admin-primary-50 text-gray-800'
                                                : 'border-gray-300 bg-white text-gray-600 hover:border-gray-400'
                                            }`}
                                        >
                                            <div className="w-4 h-4 border-2 border-current"></div>
                                            Bàn vuông
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, table_type: 'round' })}
                                            className={`flex items-center gap-2 px-6 py-3 rounded-lg border-2 font-medium transition-all ${formData.table_type === 'round'
                                                ? 'border-admin-primary-500 bg-admin-primary-50 text-gray-800'
                                                : 'border-gray-300 bg-white text-gray-600 hover:border-gray-400'
                                            }`}
                                        >
                                            <div className="w-4 h-4 border-2 border-current rounded-full"></div>
                                            Bàn tròn
                                        </button>
                                    </div>
                                </div>

                                {/* Sức chứa */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Sức chứa (Khách)
                                    </label>
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="number"
                                            min="1"
                                            value={formData.max_capacity}
                                            onChange={(e) => setFormData({ ...formData, max_capacity: parseInt(e.target.value) || 2 })}
                                            className="w-24 px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-admin-primary-400 text-center font-semibold"
                                        />
                                        <span className="text-gray-500">người</span>
                                    </div>
                                </div>

                                {/* 10. Phần QR Code - hiển thị mẫu + nút tải */}
                                <div className="bg-white rounded-lg border border-gray-200 p-5">
                                    <h3 className="text-sm font-bold text-gray-700 mb-4 uppercase">Quản lý mã QR dán bàn</h3>
                                    <div className="flex items-start gap-4">
                                        <div className="flex-shrink-0">
                                            <div className="w-24 h-24 bg-gray-800 rounded-lg flex items-center justify-center">
                                                <QrCode className="w-16 h-16 text-white" />
                                            </div>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-semibold text-gray-800 mb-2">
                                                Mã QR được tự động tạo cho bàn mới
                                            </h4>
                                            <p className="text-sm text-gray-600 mb-4">
                                                Khách hàng có thể quét mã này để xem menu và gửi món trực tiếp tại bàn.
                                                Bạn có thể in mã ngay sau khi lưu bàn.
                                            </p>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleDownloadQR}
                                                    className="flex items-center gap-2 px-4 py-2 bg-admin-primary-50 text-admin-primary-600 rounded-lg hover:bg-admin-primary-100 transition-colors text-sm font-medium"
                                                >
                                                    <Download className="w-4 h-4" />
                                                    Tải ảnh QR (PNG)
                                                </button>
                                                <button
                                                    type="button"
                                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    Xem mẫu in
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 11. Tip box lưu ý */}
                                <div className="bg-admin-primary-50 rounded-lg p-4 border-l-4 border-admin-primary-400">
                                    <div className="flex gap-3">
                                        <Info className="w-5 h-5 text-admin-primary-600 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <h4 className="font-semibold text-admin-primary-900 mb-1">Lưu ý về mã QR</h4>
                                            <p className="text-sm text-admin-primary-800">
                                                Kích thước in khuyến nghị là 5cm x 5cm để dễ dàng quét mã.
                                                Bạn nên đặt bàn camera điện thoại cách mã khoảng 10-15cm để quét mã dễ dàng.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* 12. Nút hành động */}
                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="submit"
                                        className="flex-1 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold transition-all shadow-lg shadow-emerald-200"
                                    >
                                        Lưu bàn & In mã QR
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        className="px-8 py-3.5 bg-white border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                                    >
                                        Hủy bỏ
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* 13. Cột phải (1/3) - Preview bàn mới */}
                        <div className="space-y-4">
                            {/* Preview card */}
                            <div className="bg-white rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-xs font-bold text-gray-500 uppercase">Sơ Đồ Bàn Lưới</h3>
                                    <div className="flex gap-1">
                                        <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                        <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                                        <div className="w-2 h-2 rounded-full bg-green-400"></div>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-teal-700 to-teal-900 rounded-xl p-8 text-center">
                                    <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-600/50 rounded-xl mb-4">
                                        {formData.table_type === 'square' ? (
                                            <div className="w-10 h-10 border-4 border-teal-300 rounded-md"></div>
                                        ) : (
                                            <div className="w-10 h-10 border-4 border-teal-300 rounded-full"></div>
                                        )}
                                    </div>
                                    <h3 className="text-white font-bold text-xl mb-1">
                                        {formData.name || 'Bàn 12'}
                                    </h3>
                                    <p className="text-teal-300 text-sm mb-3">SẴN SÀNG</p>
                                    <div className="text-teal-400 text-xs">
                                        {formData.max_capacity > 0 ? `${formData.max_capacity} / ${formData.max_capacity}` : '0 / 4'}
                                    </div>
                                </div>
                            </div>

                            {/* Trạng thái mặc định */}
                            <div className="bg-white rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-xs font-bold text-gray-700 uppercase">Trạng Thái Mặc Định</h3>
                                    <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-semibold uppercase">
                                        Mới
                                    </span>
                                </div>
                                <p className="text-sm text-gray-600">
                                    Bàn sẽ xuất hiện như bàn "Sẵn sàng" trong danh sách quản lý
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AddTableModal;
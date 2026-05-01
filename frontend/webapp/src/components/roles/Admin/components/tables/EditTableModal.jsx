import React, { useState, useEffect } from 'react';
import { X, Plus, Minus } from 'lucide-react';
import QRCodeDisplay from './QRCodeDisplay';
import { areaData, floorData } from '../../data/mockData';
import { toast } from '../../../../../utils/toast';

const EditTableModal = ({ isOpen, onClose, onSave, table }) => {
    // 1. State form chứa thông tin bàn đang chỉnh sửa
    const [formData, setFormData] = useState({
        name: '',
        area: '',
        floor: '',
        capacity: 4,
        tableType: 'square',
        isVIP: false,
        qrCode: ''
    });

    // 2. Đồng bộ dữ liệu từ prop table vào form khi modal mở hoặc table thay đổi
    useEffect(() => {
        if (table) {
            setFormData({
                name: table.name || '',
                area: table.area || '',
                floor: table.floor || '',
                capacity: table.capacity || 4,
                tableType: table.tableType || 'square',
                isVIP: table.isVIP || false,
                qrCode: table.qrCode || ''
            });
        }
    }, [table]);

    if (!isOpen || !table) return null;

    // 3. Submit form → cập nhật bàn qua callback onSave
    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ ...table, ...formData }); // merge dữ liệu cũ + mới
        onClose();
    };

    // 4. Tạo URL QR mới dựa trên tên bàn (dùng api qrserver)
    const handleGenerateQR = () => {
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${formData.name || 'TABLE'}`;
        setFormData({ ...formData, qrCode: qrCodeUrl });
    };

    // 5. Placeholder cho chức năng quét QR (sẽ implement sau)
    const handleScanQR = () => {
        toast.info('Chức năng quét QR sẽ được triển khai trong phiên bản tiếp theo');
    };

    // 6. Tạo QR từ giá trị nhập tay (dùng cho trường hợp tùy chỉnh token)
    const handleManualInput = (value) => {
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${value}`;
        setFormData({ ...formData, qrCode: qrCodeUrl });
    };

    return (
        // 7. Overlay modal full màn hình + backdrop blur
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">

                {/* 8. Header sticky */}
                <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-gray-800">Chỉnh sửa bàn</h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* 9. Form chỉnh sửa */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">

                    {/* Tên/Số bàn */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Tên/Số bàn *
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="VD: BÀN 01"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-200 focus:border-admin-primary-300 transition-all"
                        />
                    </div>

                    {/* Khu vực & Tầng */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Chọn khu vực *
                            </label>
                            <select
                                required
                                value={formData.area}
                                onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-200 focus:border-admin-primary-300 transition-all"
                            >
                                <option value="">Chọn khu vực</option>
                                {areaData.map((area) => (
                                    <option key={area.id} value={area.name}>
                                        {area.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Tầng *
                            </label>
                            <select
                                required
                                value={formData.floor}
                                onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-200 focus:border-admin-primary-300 transition-all"
                            >
                                <option value="">Chọn tầng</option>
                                {floorData.map((floor) => (
                                    <option key={floor.id} value={floor.name}>
                                        {floor.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Loại bàn (toggle button) */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Loại bàn
                        </label>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, tableType: 'square' })}
                                className={`flex-1 px-4 py-3 rounded-xl border-2 font-medium transition-all ${formData.tableType === 'square'
                                    ? 'border-admin-primary-400 bg-admin-primary-50 text-admin-primary-700'
                                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                Bàn vuông
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, tableType: 'round' })}
                                className={`flex-1 px-4 py-3 rounded-xl border-2 font-medium transition-all ${formData.tableType === 'round'
                                    ? 'border-admin-primary-400 bg-admin-primary-50 text-admin-primary-700'
                                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                Bàn tròn
                            </button>
                        </div>
                    </div>

                    {/* Sức chứa (nút +/- + input số) */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Số chỗ (Khách)
                        </label>
                        <div className="flex items-center gap-4">
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, capacity: Math.max(1, formData.capacity - 1) })}
                                className="p-3 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                            >
                                <Minus className="w-5 h-5 text-gray-600" />
                            </button>
                            <div className="flex-1 text-center">
                                <input
                                    type="number"
                                    min="1"
                                    value={formData.capacity}
                                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
                                    className="w-full text-center text-2xl font-bold text-gray-800 border border-gray-200 rounded-xl py-2 focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, capacity: formData.capacity + 1 })}
                                className="p-3 bg-admin-primary-500 hover:bg-admin-primary-600 text-white rounded-xl transition-colors"
                            >
                                <Plus className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Toggle VIP */}
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl border border-purple-100">
                        <div>
                            <p className="font-semibold text-gray-800">Bàn VIP</p>
                            <p className="text-sm text-gray-600">Đánh dấu đây là bàn VIP</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, isVIP: !formData.isVIP })}
                            className={`relative w-14 h-7 rounded-full transition-colors ${formData.isVIP ? 'bg-purple-500' : 'bg-gray-300'}`}
                        >
                            <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${formData.isVIP ? 'translate-x-7' : ''}`} />
                        </button>
                    </div>

                    {/* 10. Component QRCodeDisplay (tách riêng) */}
                    <QRCodeDisplay
                        qrCode={formData.qrCode}
                        onGenerate={handleGenerateQR}
                        onScan={handleScanQR}
                        onManualInput={handleManualInput}
                    />

                    {/* 11. Nút hành động */}
                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-colors"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 hover:from-admin-primary-600 hover:to-admin-primary-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-admin-primary-200"
                        >
                            Cập nhật bàn
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditTableModal;
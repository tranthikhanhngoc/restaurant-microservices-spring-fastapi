import React, { useState, useEffect } from 'react';
import { X, Square, Circle, RectangleHorizontal, Wine } from 'lucide-react';

const EditTableTypeModal = ({ isOpen, onClose, onSave, tableType }) => {
    // 1. State form chứa thông tin loại bàn đang chỉnh sửa
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        icon: 'square',
        defaultCapacity: 4,
        color: '#3b82f6'
    });

    // 2. State lưu lỗi validation (hiển thị đỏ dưới field)
    const [errors, setErrors] = useState({});

    // 3. Đồng bộ dữ liệu từ prop tableType vào form khi modal mở hoặc tableType thay đổi
    useEffect(() => {
        if (tableType) {
            setFormData({
                name: tableType.name || '',
                description: tableType.description || '',
                icon: tableType.icon || 'square',
                defaultCapacity: tableType.defaultCapacity || 4,
                color: tableType.color || '#3b82f6'
            });
        }
    }, [tableType]);

    // 4. Danh sách lựa chọn icon (từ lucide-react)
    const iconOptions = [
        { value: 'square', label: 'Vuông', Icon: Square },
        { value: 'circle', label: 'Tròn', Icon: Circle },
        { value: 'rectangle-horizontal', label: 'Dài', Icon: RectangleHorizontal },
        { value: 'wine', label: 'Bar', Icon: Wine }
    ];

    // 5. Danh sách màu sắc mặc định (hex code + tên tiếng Việt)
    const colorOptions = [
        { value: '#3b82f6', label: 'Xanh dương' },
        { value: '#8b5cf6', label: 'Tím' },
        { value: '#ec4899', label: 'Hồng' },
        { value: '#f59e0b', label: 'Vàng' },
        { value: '#10b981', label: 'Xanh lá' },
        { value: '#ef4444', label: 'Đỏ' }
    ];

    // 6. Hàm validate form trước khi submit
    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = 'Vui lòng nhập tên loại bàn';
        if (!formData.description.trim()) newErrors.description = 'Vui lòng nhập mô tả';
        if (formData.defaultCapacity < 1) newErrors.defaultCapacity = 'Sức chứa phải lớn hơn 0';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // 7. Xử lý submit: validate → gọi onSave (merge dữ liệu cũ + mới) → reset & đóng
    const handleSubmit = (e) => {
        e.preventDefault();
        if (validate()) {
            onSave({ ...tableType, ...formData });
            handleClose();
        }
    };

    // 8. Reset lỗi + đóng modal (không reset form vì đã dùng useEffect đồng bộ)
    const handleClose = () => {
        setErrors({});
        onClose();
    };

    if (!isOpen || !tableType) return null;

    return (
        // 9. Overlay modal full màn hình + backdrop blur
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl animate-fadeIn">

                {/* 10. Header modal */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h2 className="text-2xl font-bold text-gray-800">Chỉnh sửa loại bàn</h2>
                    <button
                        onClick={handleClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* 11. Form chính */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">

                    {/* Tên loại bàn */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Tên loại bàn *
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className={`w-full px-4 py-3 border-2 ${errors.name ? 'border-red-300' : 'border-gray-200'} rounded-xl focus:outline-none focus:border-admin-secondary-500 transition-colors`}
                            placeholder="VD: Bàn Vuông"
                        />
                        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                    </div>

                    {/* Mô tả */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Mô tả *
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className={`w-full px-4 py-3 border-2 ${errors.description ? 'border-red-300' : 'border-gray-200'} rounded-xl focus:outline-none focus:border-admin-secondary-500 transition-colors resize-none`}
                            rows={3}
                            placeholder="Mô tả về loại bàn này..."
                        />
                        {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
                    </div>

                    {/* 12. Chọn icon (grid 4 cột) */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Biểu tượng
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                            {iconOptions.map(({ value, label, Icon }) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, icon: value })}
                                    className={`p-4 rounded-xl border-2 transition-all ${formData.icon === value
                                        ? 'border-admin-secondary-500 bg-admin-secondary-50'
                                        : 'border-gray-200 hover:border-gray-300'
                                    }`}
                                >
                                    <Icon className={`w-6 h-6 mx-auto ${formData.icon === value ? 'text-admin-secondary-600' : 'text-gray-400'}`} />
                                    <p className="text-xs mt-1 text-gray-600">{label}</p>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 13. Chọn màu (grid 6 cột, nút tròn) */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Màu sắc
                        </label>
                        <div className="grid grid-cols-6 gap-2">
                            {colorOptions.map(({ value, label }) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, color: value })}
                                    className={`w-10 h-10 rounded-lg border-2 transition-all ${formData.color === value ? 'border-gray-800 scale-110' : 'border-transparent'
                                        }`}
                                    style={{ backgroundColor: value }}
                                    title={label}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Sức chứa mặc định */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Sức chứa mặc định *
                        </label>
                        <input
                            type="number"
                            min="1"
                            value={formData.defaultCapacity}
                            onChange={(e) => setFormData({ ...formData, defaultCapacity: parseInt(e.target.value) || 1 })}
                            className={`w-full px-4 py-3 border-2 ${errors.defaultCapacity ? 'border-red-300' : 'border-gray-200'} rounded-xl focus:outline-none focus:border-admin-secondary-500 transition-colors`}
                        />
                        {errors.defaultCapacity && <p className="text-red-500 text-sm mt-1">{errors.defaultCapacity}</p>}
                    </div>

                    {/* 14. Nút hành động */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-6 py-3 border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-admin-secondary-500 to-purple-600 hover:from-admin-secondary-600 hover:to-purple-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-admin-secondary-200"
                        >
                            Lưu
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditTableTypeModal;
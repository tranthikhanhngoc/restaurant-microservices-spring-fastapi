import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Square, Circle, RectangleHorizontal, Wine, Plus, Loader2 } from 'lucide-react';
import { categoriesAPI } from '../../../../services/tableAPI';
import { toast } from '../../../../utils/toast';

const AddTableTypePage = () => {
    const navigate = useNavigate();

    // 1. State loading khi gửi form + dữ liệu form
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        icon: 'square',
        defaultCapacity: 4,
        color: '#3b82f6',
        surcharge: 0                  // phí phụ thu (mới thêm)
    });

    // 2. State lưu lỗi validation (hiển thị đỏ dưới field)
    const [errors, setErrors] = useState({});

    // 3. Danh sách icon & màu cố định (dễ mở rộng)
    const iconOptions = [
        { value: 'square', label: 'Vuông', Icon: Square },
        { value: 'circle', label: 'Tròn', Icon: Circle },
        { value: 'rectangle-horizontal', label: 'Dài', Icon: RectangleHorizontal },
        { value: 'wine', label: 'Bar', Icon: Wine }
    ];

    const colorOptions = [
        { value: '#3b82f6', label: 'Xanh dương' },
        { value: '#8b5cf6', label: 'Tím' },
        { value: '#ec4899', label: 'Hồng' },
        { value: '#f59e0b', label: 'Vàng' },
        { value: '#10b981', label: 'Xanh lá' },
        { value: '#ef4444', label: 'Đỏ' }
    ];

    // 4. Validate form trước khi submit
    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = 'Vui lòng nhập tên loại bàn';
        if (!formData.description.trim()) newErrors.description = 'Vui lòng nhập mô tả';
        if (formData.defaultCapacity < 1) newErrors.defaultCapacity = 'Sức chứa phải lớn hơn 0';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // 5. Xử lý submit: validate → gọi API tạo category → redirect
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            setLoading(true);

            const categoryRequest = {
                name: formData.name,
                description: formData.description,
                defaultCapacity: formData.defaultCapacity,
                surcharge: formData.surcharge || 0,
                surchargeType: 'PER_TABLE'           // loại phụ thu cố định
            };

            await categoriesAPI.create(categoryRequest);

            navigate('/admin/tables');
        } catch (err) {
            console.error('Error creating category:', err);
            toast.error('Lỗi khi thêm loại bàn: ' + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    };

    // Lấy component icon hiện tại để hiển thị trong preview
    const IconComponent = iconOptions.find(opt => opt.value === formData.icon)?.Icon || Square;

    return (
        <div className="space-y-6">
            {/* 6. Header trang - nút back + tiêu đề + nút quay lại danh sách */}
            <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/admin/tables')}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Thêm loại bàn mới</h1>
                            <p className="text-gray-500 mt-1">Tạo loại bàn mới với thông tin và cấu hình</p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/admin/tables')}
                        className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
                    >
                        Quay lại danh sách
                    </button>
                </div>
            </div>

            {/* 7. Layout 2 cột: form (2/3) + preview (1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Cột trái - Form nhập liệu */}
                <div className="lg:col-span-2">
                    <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-5">

                        {/* Tên loại bàn */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Tên loại bàn *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className={`w-full px-4 py-3 border-2 ${errors.name ? 'border-red-300' : 'border-gray-200'} rounded-xl focus:outline-none focus:border-admin-primary-500 transition-colors`}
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
                                className={`w-full px-4 py-3 border-2 ${errors.description ? 'border-red-300' : 'border-gray-200'} rounded-xl focus:outline-none focus:border-admin-primary-500 transition-colors resize-none`}
                                rows={3}
                                placeholder="Mô tả về loại bàn này..."
                            />
                            {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
                        </div>

                        {/* Chọn icon (grid 4 cột) */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                                Biểu tượng
                            </label>
                            <div className="grid grid-cols-4 gap-3">
                                {iconOptions.map(({ value, label, Icon }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, icon: value })}
                                        className={`p-4 rounded-xl border-2 transition-all ${formData.icon === value
                                            ? 'border-admin-primary-500 bg-admin-primary-50'
                                            : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <Icon className={`w-6 h-6 mx-auto ${formData.icon === value ? 'text-admin-primary-600' : 'text-gray-400'}`} />
                                        <p className="text-xs mt-1 text-gray-600">{label}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Chọn màu (grid 6 cột) */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                                Màu sắc
                            </label>
                            <div className="grid grid-cols-6 gap-2">
                                {colorOptions.map(({ value, label }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, color: value })}
                                        className={`w-12 h-12 rounded-lg border-2 transition-all ${formData.color === value ? 'border-gray-800 scale-110' : 'border-transparent'}`}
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
                                className={`w-full px-4 py-3 border-2 ${errors.defaultCapacity ? 'border-red-300' : 'border-gray-200'} rounded-xl focus:outline-none focus:border-admin-primary-500 transition-colors`}
                            />
                            {errors.defaultCapacity && <p className="text-red-500 text-sm mt-1">{errors.defaultCapacity}</p>}
                        </div>

                        {/* 8. Nút hành động */}
                        <div className="flex gap-3 pt-4 border-t-2 border-gray-100">
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-admin-primary-400 hover:bg-admin-primary-500 disabled:bg-admin-primary-300 text-white rounded-xl font-semibold transition-all shadow-lg shadow-admin-primary-200"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Đang thêm...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-5 h-5" />
                                        Thêm loại bàn
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/admin/tables')}
                                className="px-8 py-3.5 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                            >
                                Hủy bỏ
                            </button>
                        </div>
                    </form>
                </div>

                {/* 9. Cột phải - Preview loại bàn mới */}
                <div>
                    <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm sticky top-6">
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-4">Xem trước</h3>

                        <div
                            className="rounded-xl p-6 border-2 border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all"
                            style={{
                                borderLeftWidth: '4px',
                                borderLeftColor: formData.color
                            }}
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div
                                    className="w-14 h-14 rounded-xl flex items-center justify-center"
                                    style={{ backgroundColor: `${formData.color}20` }}
                                >
                                    <IconComponent className="w-7 h-7" style={{ color: formData.color }} />
                                </div>
                            </div>

                            <h3 className="text-lg font-bold text-gray-800 mb-2">
                                {formData.name || 'Tên loại bàn'}
                            </h3>
                            <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                                {formData.description || 'Mô tả loại bàn'}
                            </p>

                            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: formData.color }}></div>
                                    <span className="text-sm text-gray-600">
                                        <span className="font-semibold text-gray-800">0</span> bàn
                                    </span>
                                </div>
                                <div className="text-sm text-gray-500">
                                    Sức chứa: <span className="font-semibold text-gray-800">{formData.defaultCapacity}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AddTableTypePage;
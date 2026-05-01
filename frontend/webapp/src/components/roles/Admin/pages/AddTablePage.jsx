import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Minus, CheckCircle, Loader2, QrCode } from 'lucide-react';
import { areasAPI, categoriesAPI, tablesAPI, transformCategory } from '../../../../services/tableAPI';
import { toast } from '../../../../utils/toast';

const AddTablePage = () => {
    const navigate = useNavigate();

    // 1. State loading & submitting
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // 2. Dữ liệu metadata (khu vực + loại bàn)
    const [areas, setAreas] = useState([]);
    const [categories, setCategories] = useState([]);

    // 3. State form chính
    const [formData, setFormData] = useState({
        areaId: '',
        categoryId: '',
        quantity: 1,
    });

    const [error, setError] = useState(null);

    // 4. Fetch metadata khi mount (khu vực + loại bàn)
    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const [areasData, categoriesData] = await Promise.all([
                    areasAPI.getAll(),
                    categoriesAPI.getAll()
                ]);
                setAreas(areasData);
                setCategories(categoriesData.map(transformCategory));

                // Set giá trị mặc định nếu có dữ liệu
                if (areasData.length > 0) {
                    setFormData(prev => ({ ...prev, areaId: areasData[0].id }));
                }
                if (categoriesData.length > 0) {
                    setFormData(prev => ({
                        ...prev,
                        categoryId: categoriesData[0].id
                    }));
                }
            } catch (err) {
                console.error("Error fetching metadata:", err);
                setError("Không thể tải dữ liệu khu vực và loại bàn");
            } finally {
                setLoading(false);
            }
        };

        fetchMetadata();
    }, []);

    // 5. Xử lý submit form - tạo nhiều bàn cùng lúc
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.areaId || !formData.categoryId) {
            toast.warning('Vui lòng chọn khu vực và loại bàn');
            return;
        }

        try {
            setSubmitting(true);

            // Lấy số bàn hiện tại trong khu vực để tạo tên tăng dần
            const existingTables = await tablesAPI.getByArea(formData.areaId);
            const startNumber = existingTables.length + 1;

            // Tạo nhiều bàn (quantity lần) với tên là số đơn giản
            const tablePromises = [];
            for (let i = 0; i < formData.quantity; i++) {
                const tableNumber = startNumber + i;
                const tableRequest = {
                    name: String(tableNumber), 
                    areaId: formData.areaId,
                    categoryId: formData.categoryId,
                };
                tablePromises.push(tablesAPI.create(tableRequest));
            }

            await Promise.all(tablePromises);

            // Quay lại danh sách bàn
            navigate('/admin/tables');
        } catch (err) {
            console.error("Error creating tables:", err);
            toast.error('Lỗi khi thêm bàn: ' + (err.response?.data?.message || err.message));
        } finally {
            setSubmitting(false);
        }
    };

    // 6. Chọn loại bàn (category)
    const handleCategoryChange = (categoryId) => {
        setFormData(prev => ({ ...prev, categoryId }));
    };

    // 7. Điều chỉnh số lượng bàn (giới hạn 1–20)
    const adjustQuantity = (delta) => {
        setFormData(prev => ({
            ...prev,
            quantity: Math.max(1, Math.min(20, prev.quantity + delta))
        }));
    };

    // 8. Tìm category & area đang chọn để hiển thị preview
    const activeCategory = categories.find(c => c.id === formData.categoryId);
    const selectedArea = areas.find(a => a.id === formData.areaId);

    return (
        <div className="space-y-6">
            {/* 9. Header trang - nút back + tiêu đề + nút xem danh sách */}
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
                            <h1 className="text-3xl font-bold text-gray-800">Thêm bàn mới</h1>
                            <p className="text-gray-500 mt-1">Chọn khu vực và loại bàn để thêm bàn mới.</p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/admin/tables')}
                        className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
                    >
                        Xem danh sách bàn
                    </button>
                </div>
            </div>

            {loading ? (
                // 10. Loading toàn trang
                <div className="flex justify-center p-12">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* 11. Cột trái (2/3) - Form nhập liệu */}
                    <div className="lg:col-span-2">
                        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-6">

                            {/* Khu vực */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Chọn Khu vực *
                                </label>
                                <select
                                    required
                                    value={formData.areaId}
                                    onChange={(e) => setFormData({ ...formData, areaId: e.target.value })}
                                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-400 focus:border-transparent transition-all"
                                >
                                    <option value="">Chọn khu vực</option>
                                    {areas.map((area) => (
                                        <option key={area.id} value={area.id}>
                                            {area.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Loại bàn - dạng button card */}
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        Loại bàn *
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/admin/tables/types/add')}
                                        className="flex items-center gap-1 text-sm text-admin-primary-600 hover:text-admin-primary-700 font-medium"
                                    >
                                        <span className="text-lg leading-none">+</span>
                                        Thêm loại mới
                                    </button>
                                </div>

                                {categories.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {categories.map(cat => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => handleCategoryChange(cat.id)}
                                                className={`flex flex-col items-center gap-2 px-4 py-4 rounded-xl border-2 font-medium transition-all ${formData.categoryId === cat.id
                                                    ? 'border-admin-primary-500 bg-admin-primary-50 text-gray-800'
                                                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                                    }`}
                                            >
                                                <div className={`w-8 h-8 border-2 border-current ${cat.name.toLowerCase().includes('tròn') ? 'rounded-full' : 'rounded-md'}`}></div>
                                                <span>{cat.name}</span>
                                                <span className="text-xs text-gray-400">Sức chứa: {cat.defaultCapacity}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="bg-gray-50 rounded-xl p-6 text-center">
                                        <p className="text-gray-500 mb-2">Chưa có loại bàn nào</p>
                                        <button
                                            type="button"
                                            onClick={() => navigate('/admin/tables/types/add')}
                                            className="text-admin-primary-600 hover:text-admin-primary-700 font-medium"
                                        >
                                            + Thêm loại bàn đầu tiên
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Số lượng bàn */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-3">
                                    Số lượng bàn cần thêm
                                </label>
                                <div className="flex items-center gap-4">
                                    <button
                                        type="button"
                                        onClick={() => adjustQuantity(-1)}
                                        disabled={formData.quantity <= 1}
                                        className="w-12 h-12 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <Minus className="w-5 h-5 text-gray-600" />
                                    </button>
                                    <div className="w-20 h-12 rounded-xl border-2 border-gray-200 flex items-center justify-center">
                                        <span className="text-2xl font-bold text-gray-800">{formData.quantity}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => adjustQuantity(1)}
                                        disabled={formData.quantity >= 20}
                                        className="w-12 h-12 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <Plus className="w-5 h-5 text-gray-600" />
                                    </button>
                                    <span className="text-gray-500">bàn</span>
                                </div>
                                <p className="text-sm text-gray-400 mt-2">
                                    Tên bàn sẽ được tự động đánh số (VD: 1, 2, 3...)
                                </p>
                            </div>

                            {/* 12. Nút hành động */}
                            <div className="flex gap-3 pt-4 border-t-2 border-gray-100">
                                <button
                                    type="submit"
                                    disabled={submitting || !formData.areaId || !formData.categoryId}
                                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white rounded-xl font-semibold transition-all shadow-lg shadow-emerald-200"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Đang thêm...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="w-5 h-5" />
                                            Thêm {formData.quantity} bàn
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

                    {/* 13. Cột phải - Preview bàn mới */}
                    <div className="space-y-4">
                        <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm sticky top-6">
                            <h3 className="text-xs font-bold text-gray-500 uppercase mb-4">Xem trước</h3>

                            <div className="bg-gradient-to-br from-teal-700 to-teal-900 rounded-xl p-6 text-center mb-4">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-600/50 rounded-xl mb-4">
                                    {activeCategory && activeCategory.name.toLowerCase().includes('tròn') ? (
                                        <div className="w-10 h-10 border-4 border-teal-300 rounded-full"></div>
                                    ) : (
                                        <div className="w-10 h-10 border-4 border-teal-300 rounded-md"></div>
                                    )}
                                </div>
                                <h3 className="text-white font-bold text-xl mb-1">
                                    1
                                </h3>
                                <p className="text-teal-300 text-sm mb-3">
                                    {activeCategory ? activeCategory.name : 'Loại bàn'}
                                </p>
                                <div className="text-teal-400 text-xs">
                                    Sức chứa: {activeCategory ? activeCategory.defaultCapacity : '4'}
                                </div>
                            </div>

                            {/* Tóm tắt thông tin */}
                            <div className="bg-gray-50 rounded-xl p-4 space-y-2 mb-4">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Khu vực:</span>
                                    <span className="font-medium text-gray-800">
                                        {selectedArea ? selectedArea.name : 'Chưa chọn'}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Loại bàn:</span>
                                    <span className="font-medium text-gray-800">
                                        {activeCategory ? activeCategory.name : 'Chưa chọn'}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Số lượng:</span>
                                    <span className="font-bold text-emerald-600">{formData.quantity} bàn</span>
                                </div>
                            </div>

                            {/* Phần QR minh họa */}
                            <div className="border-2 border-dashed border-gray-200 rounded-xl p-4">
                                <div className="flex items-center gap-4">
                                    <div className="flex-shrink-0">
                                        <div className="w-16 h-16 bg-gray-800 rounded-lg flex items-center justify-center">
                                            <QrCode className="w-12 h-12 text-white" />
                                        </div>
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-semibold text-gray-800 text-sm mb-1">
                                            Mã QR tự động
                                        </h4>
                                        <p className="text-xs text-gray-500">
                                            Mỗi bàn sẽ được tạo mã QR riêng. Khách hàng có thể quét mã để xem menu và gọi món.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AddTablePage;
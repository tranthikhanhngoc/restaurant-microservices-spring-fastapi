import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Image as ImageIcon, MapPin, Trash2, Info } from 'lucide-react';
import { areasAPI, tablesAPI, transformArea } from '../../../../services/tableAPI';
import { toast, confirm } from '../../../../utils/toast';

const EditAreaPage = () => {
    const navigate = useNavigate();
    const { areaId } = useParams();

    // State
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        sortOrder: 0
    });
    const [uploadedImage, setUploadedImage] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [areaInfo, setAreaInfo] = useState(null); // Thông tin gốc khu vực
    const [tableCount, setTableCount] = useState(0);

    // Fetch dữ liệu khi mount
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [areaData, tablesData] = await Promise.all([
                    areasAPI.getById(areaId),
                    tablesAPI.getByArea(areaId).catch(() => [])
                ]);

                setAreaInfo(areaData);
                setTableCount(tablesData.length);

                setFormData({
                    name: areaData.name || '',
                    description: areaData.description || '',
                    sortOrder: areaData.sortOrder || 0
                });

                setUploadedImage(areaData.imageUrl || null);
            } catch (err) {
                console.error('Error fetching area:', err);
                toast.error('Không thể tải thông tin khu vực');
                navigate('/admin/areas');
            } finally {
                setLoading(false);
            }
        };

        if (areaId) fetchData();
    }, [areaId, navigate]);

    // Upload ảnh
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setUploadedImage(reader.result);
            reader.readAsDataURL(file);
        }
    };

    // Xóa ảnh đã chọn
    const handleRemoveImage = () => {
        setUploadedImage(null);
        setSelectedFile(null);
    };

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast.warning('Vui lòng nhập tên khu vực');
            return;
        }

        try {
            setSubmitting(true);

            const submitData = new FormData();
            submitData.append('name', formData.name.trim());
            submitData.append('description', formData.description || '');
            submitData.append('sortOrder', String(formData.sortOrder || 0));

            if (selectedFile) {
                submitData.append('image', selectedFile);
            }

            await areasAPI.update(areaId, submitData);
            toast.success('Cập nhật khu vực thành công!');
            navigate('/admin/areas');
        } catch (err) {
            console.error('Error updating area:', err);
            const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Lỗi không xác định';
            toast.error(`Lỗi khi cập nhật: ${errorMessage}`);
        } finally {
            setSubmitting(false);
        }
    };

    // Xóa khu vực
    const handleDeleteArea = async () => {
        const ok = await confirm({
            title: 'Xóa khu vực?',
            text: `Bạn có chắc chắn muốn xóa "${formData.name}"? Hành động này không thể hoàn tác.`,
            confirmText: 'Xóa',
            cancelText: 'Hủy'
        });

        if (ok) {
            try {
                await areasAPI.delete(areaId);
                toast.success('Đã xóa khu vực thành công');
                navigate('/admin/areas');
            } catch (err) {
                console.error('Error deleting area:', err);
                toast.error('Không thể xóa khu vực. Có thể khu vực đang chứa bàn.');
            }
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header trang - nút back + tiêu đề + nút quay lại */}
            <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/admin/areas')}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Chỉnh sửa khu vực</h1>
                            <p className="text-gray-500 mt-1">
                                Cập nhật thông tin cho khu vực "{areaInfo?.name || ''}"
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => navigate('/admin/areas')}
                        className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
                    >
                        Quay lại danh sách
                    </button>
                </div>
            </div>

            {/* Layout 2 cột: form (2/3) + preview (1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Cột trái - Form chỉnh sửa */}
                <div className="lg:col-span-2">
                    <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-6">

                        {/* Tên khu vực */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Tên khu vực *
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Tầng 1, VIP, Sân thượng..."
                                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all"
                            />
                        </div>

                        {/* Mô tả */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Mô tả
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Mô tả ngắn về khu vực, vị trí, đặc điểm nổi bật..."
                                rows={4}
                                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent resize-none transition-all"
                            />
                        </div>

                        {/* Thứ tự sắp xếp */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Thứ tự hiển thị
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formData.sortOrder}
                                onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all"
                            />
                            <p className="text-sm text-gray-400 mt-1.5">
                                Số nhỏ hơn sẽ hiển thị trước. Mặc định là 0.
                            </p>
                        </div>

                        {/* Upload hình ảnh */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Hình ảnh khu vực
                            </label>
                            <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-emerald-500 transition-colors relative">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                {uploadedImage ? (
                                    <div className="relative h-48 w-full">
                                        <img
                                            src={uploadedImage}
                                            alt="Preview"
                                            className="h-full w-full object-contain rounded-lg"
                                        />
                                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                                            <p className="text-white text-sm font-semibold">Nhấn để thay đổi ảnh</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8">
                                        <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                                            <ImageIcon className="w-7 h-7 text-gray-400" />
                                        </div>
                                        <p className="text-sm text-gray-500 font-medium">Nhấn để tải lên ảnh khu vực</p>
                                        <p className="text-xs text-gray-400 mt-1">PNG, JPG (tối đa 5MB)</p>
                                    </div>
                                )}
                            </div>
                            {uploadedImage && (
                                <button
                                    type="button"
                                    onClick={handleRemoveImage}
                                    className="mt-2 text-sm text-red-500 hover:text-red-600 font-medium flex items-center gap-1"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Xóa ảnh
                                </button>
                            )}
                        </div>

                        {/* Nút hành động */}
                        <div className="flex gap-3 pt-4 border-t-2 border-gray-100">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white rounded-xl font-semibold transition-all shadow-lg shadow-emerald-200"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-5 h-5" />
                                        Lưu thay đổi
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/admin/areas')}
                                className="px-8 py-3.5 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                            >
                                Hủy bỏ
                            </button>
                        </div>
                    </form>
                </div>

                {/* Cột phải - Preview + Thông tin + Hành động nguy hiểm */}
                <div className="space-y-4">
                    {/* Card preview khu vực */}
                    <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm sticky top-6">
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-4">Xem trước</h3>

                        {/* Preview card */}
                        <div className="bg-gradient-to-br from-emerald-700 to-emerald-900 rounded-xl p-6 text-center mb-4">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-600/50 rounded-xl mb-4">
                                {uploadedImage ? (
                                    <img src={uploadedImage} alt="Area" className="w-12 h-12 rounded-lg object-cover" />
                                ) : (
                                    <MapPin className="w-8 h-8 text-emerald-300" />
                                )}
                            </div>
                            <h3 className="text-white font-bold text-xl mb-1">
                                {formData.name || 'Tên khu vực'}
                            </h3>
                            <p className="text-emerald-300 text-sm mb-2">
                                {formData.description || 'Chưa có mô tả'}
                            </p>
                            <div className="text-emerald-400 text-xs">
                                {tableCount} bàn
                            </div>
                        </div>

                        {/* Tóm tắt thông tin */}
                        <div className="bg-gray-50 rounded-xl p-4 space-y-2.5 mb-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Tên khu vực:</span>
                                <span className="font-medium text-gray-800">
                                    {formData.name || 'Chưa nhập'}
                                </span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Số bàn:</span>
                                <span className="font-bold text-emerald-600">{tableCount} bàn</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Thứ tự:</span>
                                <span className="font-medium text-gray-800">{formData.sortOrder}</span>
                            </div>
                        </div>

                        {/* Ghi chú */}
                        <div className="border-2 border-dashed border-gray-200 rounded-xl p-4">
                            <div className="flex items-start gap-3">
                                <div className="flex-shrink-0">
                                    <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                                        <Info className="w-5 h-5 text-blue-500" />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-semibold text-gray-800 text-sm mb-1">
                                        Lưu ý
                                    </h4>
                                    <p className="text-xs text-gray-500 leading-relaxed">
                                        Thay đổi tên khu vực sẽ ảnh hưởng đến tất cả các bàn thuộc khu vực này.
                                        Để thêm hoặc xóa bàn, vui lòng vào trang quản lý bàn.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Vùng nguy hiểm */}
                    <div className="bg-white rounded-2xl p-6 border-2 border-red-100 shadow-sm">
                        <h3 className="text-xs font-bold text-red-500 uppercase mb-3">Vùng nguy hiểm</h3>
                        <p className="text-sm text-gray-500 mb-4">
                            Xóa khu vực sẽ không thể hoàn tác. Đảm bảo không còn bàn nào thuộc khu vực này.
                        </p>
                        <button
                            type="button"
                            onClick={handleDeleteArea}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-semibold transition-colors border-2 border-red-200"
                        >
                            <Trash2 className="w-4 h-4" />
                            Xóa khu vực này
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditAreaPage;

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Eye, QrCode, Info, Save, Loader2, Trash2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { tablesAPI, areasAPI, categoriesAPI, transformCategory } from '../../../../services/tableAPI';
import { toast, confirm } from '../../../../utils/toast';

const EditTablePage = () => {
    const navigate = useNavigate();
    const { tableId } = useParams();

    // 1. State loading + dữ liệu form
    const [loading, setLoading] = useState(true);
    const [regenerating, setRegenerating] = useState(false);
    const [areas, setAreas] = useState([]);
    const [categories, setCategories] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        areaId: '',
        categoryId: '',
        table_type: 'square',
        max_capacity: 4,
        status: 'available',
        qr_code_token: ''
    });

    // 2. Fetch dữ liệu bàn + khu vực + loại bàn khi mount
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [tableData, areasData, categoriesData] = await Promise.all([
                    tablesAPI.getById(tableId),
                    areasAPI.getAll(),
                    categoriesAPI.getAll()
                ]);

                console.log('Fetched table data:', tableData); // Debug

                setAreas(areasData);
                setCategories(categoriesData.map(transformCategory));

                // Chuẩn hóa table_type (square/round) và status
                let tableType = 'square';
                if (tableData.tableType) {
                    tableType = String(tableData.tableType).toLowerCase();
                }

                const statusFromBackend = String(tableData.status || 'AVAILABLE').toUpperCase();
                const frontendStatusMap = {
                    'AVAILABLE': 'available',
                    'OCCUPIED': 'occupied',
                    'RESERVED': 'reserved',
                    'DIRTY': 'cleaning'
                };
                const frontendStatus = frontendStatusMap[statusFromBackend] || 'available';

                setFormData({
                    name: tableData.name || '',
                    areaId: tableData.areaId || '',
                    categoryId: tableData.categoryId || '',
                    table_type: tableType,
                    max_capacity: tableData.capacity || 4,
                    status: frontendStatus,
                    qr_code_token: tableData.qrCodeToken || ''
                });
            } catch (err) {
                console.error('Error fetching table:', err);
                toast.error('Không thể tải thông tin bàn');
            } finally {
                setLoading(false);
            }
        };

        if (tableId) fetchData();
    }, [tableId]);

    // 3. Submit cập nhật bàn (tách update info + update status)
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Cập nhật thông tin chính
            await tablesAPI.update(tableId, {
                name: formData.name,
                areaId: formData.areaId,
                categoryId: formData.categoryId || null,
                maxCapacity: formData.max_capacity,
                minCapacity: 1,
                tableType: formData.table_type.toUpperCase() // SQUARE / ROUND
            });

            // Cập nhật trạng thái riêng (backend dùng uppercase)
            const statusMap = {
                'available': 'AVAILABLE',
                'occupied': 'OCCUPIED',
                'reserved': 'RESERVED'
                // 'cleaning': 'DIRTY'
            };
            const backendStatus = statusMap[formData.status] || 'AVAILABLE';
            await tablesAPI.updateStatus(tableId, backendStatus);

            toast.success('Cập nhật thành công!');
            navigate('/admin/tables');
        } catch (err) {
            console.error('Error updating table:', err);
            toast.error('Lỗi khi cập nhật bàn: ' + (err.response?.data?.message || err.message));
        }
    };

    // 4a. Tạo lại QR code token
    const handleRegenerateQR = async () => {
        const ok = await confirm({ title: 'Tạo lại mã QR?', text: 'Đổi mã QR sẽ vô hiệu hóa mã cũ. Bạn có chắc chắn?', confirmText: 'Tạo lại', cancelText: 'Hủy' });
        if (!ok) {
            return;
        }

        try {
            setRegenerating(true);
            const response = await tablesAPI.regenerateQr(tableId);

            // Cập nhật token mới vào form
            setFormData(prev => ({
                ...prev,
                qr_code_token: response.qrCodeToken
            }));

            toast.success('Tạo lại mã QR thành công!');
        } catch (err) {
            console.error('Error regenerating QR:', err);
            toast.error('Lỗi khi tạo lại mã QR: ' + (err.response?.data?.message || err.message));
        } finally {
            setRegenerating(false);
        }
    };

    // 4b. Tải QR code về máy (từ canvas)
    const handleDownloadQR = () => {
        const canvas = document.getElementById('qr-canvas');
        if (canvas) {
            const url = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = url;
            link.download = `QR_Ban_${formData.name}.png`;
            link.click();
        }
    };

    // 4c. Xóa bàn (Soft Delete)
    const handleDeleteTable = async () => {
        const ok = await confirm({
            title: 'Xóa bàn này?',
            text: 'Bàn sẽ bị ẩn khỏi hệ thống và không thể sử dụng. Tuy nhiên các giao dịch lịch sử vẫn được bảo toàn. Quá trình này có thể ảnh hưởng nếu khu vực đang hoạt động.',
            confirmText: 'Xóa bàn',
            cancelText: 'Hủy bỏ'
        });

        if (!ok) return;

        try {
            await tablesAPI.delete(tableId);
            toast.success('Bàn đã được xóa thành công!');
            navigate('/admin/tables');
        } catch (err) {
            console.error('Error deleting table:', err);
            toast.error('Lỗi khi xóa bàn: ' + (err.response?.data?.message || err.message));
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
            {/* 5. Header trang */}
            <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/admin/tables')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Chỉnh sửa bàn</h1>
                            <p className="text-gray-500 mt-1">Cập nhật thông tin và cài đặt cho bàn</p>
                        </div>
                    </div>
                    <button onClick={() => navigate('/admin/tables')} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors">
                        Quay lại danh sách
                    </button>
                </div>
            </div>

            {/* 6. Layout 2 cột: form (2/3) + preview (1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Cột trái - Form */}
                <div className="lg:col-span-2">
                    <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-5">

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
                                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-400 focus:border-transparent transition-all"
                                />
                            </div>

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
                        </div>

                        {/* Loại bàn - dùng categories động từ API */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                                Loại bàn
                            </label>
                            <div className="flex flex-wrap gap-3">
                                {categories.map(cat => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setFormData({
                                            ...formData,
                                            categoryId: cat.id,
                                            // Tự động cập nhật sức chứa theo loại bàn
                                            max_capacity: cat.defaultCapacity || formData.max_capacity
                                        })}
                                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 font-medium transition-all ${formData.categoryId === cat.id
                                            ? 'border-emerald-500 bg-emerald-50 text-gray-800'
                                            : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                            }`}
                                    >
                                        <div className={`w-4 h-4 border-2 border-current ${cat.name.toLowerCase().includes('tròn') ? 'rounded-full' : ''}`}></div>
                                        {cat.name}
                                        {cat.defaultCapacity && (
                                            <span className="text-xs text-gray-400">({cat.defaultCapacity} người)</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>


                        {/* Trạng thái */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                                Trạng thái
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-admin-primary-400"
                            >
                                <option value="available">Sẵn sàng</option>
                                <option value="occupied">Đang sử dụng</option>
                                <option value="reserved">Đã đặt trước</option>
                                <option value="cleaning">Dọn dẹp</option>
                            </select>
                        </div>

                        {/* Phần QR Code */}
                        <div className="bg-gray-50 rounded-xl border-2 border-gray-200 p-5">
                            <h3 className="text-sm font-bold text-gray-700 mb-4 uppercase">Mã QR hiện tại</h3>

                            <div className="flex items-start gap-4">
                                <div className="flex-shrink-0">
                                    {formData.qr_code_token ? (
                                        <div className="bg-white p-3 rounded-lg border-2 border-gray-300">
                                            <QRCodeCanvas
                                                key={formData.qr_code_token}
                                                id="qr-canvas"
                                                value={`${tableId}|${formData.qr_code_token}`}
                                                size={120}
                                                level="H"
                                                includeMargin={true}
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-24 h-24 bg-gray-800 rounded-lg flex items-center justify-center">
                                            <QrCode className="w-16 h-16 text-white" />
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1">
                                    <h4 className="font-semibold text-gray-800 mb-1">
                                        Bàn: {formData.name}
                                    </h4>
                                    <p className="text-xs text-gray-500 mb-3 font-mono break-all">
                                        {formData.qr_code_token || 'Chưa có mã QR'}
                                    </p>
                                    <p className="text-sm text-gray-600 mb-4">
                                        Mã QR chứa ID bàn + token bảo mật. Khách quét mã để xem menu và đặt món.
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={handleDownloadQR}
                                            disabled={!formData.qr_code_token}
                                            className="flex items-center gap-2 px-4 py-2 bg-admin-primary-50 text-admin-primary-600 rounded-lg hover:bg-admin-primary-100 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <Download className="w-4 h-4" />
                                            Tải ảnh QR (PNG)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleRegenerateQR}
                                            disabled={regenerating}
                                            className="flex items-center gap-2 px-4 py-2 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {regenerating ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    Đang tạo...
                                                </>
                                            ) : (
                                                <>
                                                    <QrCode className="w-4 h-4" />
                                                    Tạo lại mã QR
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 7. Nút hành động */}
                        <div className="flex gap-3 pt-4 border-t-2 border-gray-100">
                            <button
                                type="submit"
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-admin-secondary-600 hover:bg-admin-secondary-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-admin-secondary-200"
                            >
                                <Save className="w-5 h-5" />
                                Cập nhật thay đổi
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteTable}
                                className="flex items-center justify-center gap-2 px-5 py-3.5 bg-red-50 text-red-600 border-2 border-red-200 hover:bg-red-100 rounded-xl font-semibold transition-all"
                            >
                                <Trash2 className="w-5 h-5" />
                                Xóa bàn
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/admin/tables')}
                                className="px-6 py-3.5 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                            >
                                Hủy
                            </button>
                        </div>
                    </form>
                </div>

                {/* 8. Cột phải - Preview bàn */}
                <div className="space-y-4">
                    <div className="bg-white rounded-2xl p-4 border-2 border-gray-100 shadow-sm sticky top-6">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-xs font-bold text-gray-500 uppercase">Xem trước</h3>
                        </div>

                        <div className={`rounded-xl p-8 text-center ${formData.status === 'available' ? 'bg-gradient-to-br from-teal-700 to-teal-900' :
                            formData.status === 'occupied' ? 'bg-gradient-to-br from-admin-secondary-700 to-admin-secondary-900' :
                                formData.status === 'reserved' ? 'bg-gradient-to-br from-purple-700 to-purple-900' :
                                    'bg-gradient-to-br from-orange-700 to-orange-900'
                            }`}>
                            <div className={`inline-flex items-center justify-center w-16 h-16 rounded-xl mb-4 ${formData.status === 'available' ? 'bg-teal-600/50' :
                                formData.status === 'occupied' ? 'bg-admin-secondary-600/50' :
                                    formData.status === 'reserved' ? 'bg-purple-600/50' :
                                        'bg-orange-600/50'
                                }`}>
                                {formData.table_type === 'square' ? (
                                    <div className="w-10 h-10 border-4 border-white/70 rounded-md"></div>
                                ) : (
                                    <div className="w-10 h-10 border-4 border-white/70 rounded-full"></div>
                                )}
                            </div>
                            <h3 className="text-white font-bold text-xl mb-1">
                                {formData.name || 'Bàn mới'}
                            </h3>
                            <p className="text-white/80 text-sm mb-3 uppercase">
                                {formData.status === 'available' ? 'Sẵn sàng' :
                                    formData.status === 'occupied' ? 'Đang dùng' :
                                        formData.status === 'reserved' ? 'Đã đặt' : 'Dọn dẹp'}
                            </p>
                            <div className="text-white/70 text-xs">
                                0 / {formData.max_capacity}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditTablePage;
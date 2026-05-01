// File: src/pages/admin/menu/AddMenuPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx'; // Import thư viện Excel
import { 
    ArrowLeft, Plus, Trash2, Edit3, Search, Megaphone,
    Upload, Loader2, CheckCircle, Utensils, FileSpreadsheet, Save, XCircle 
} from 'lucide-react';
import { menuAPI } from '../../../../services/menuAPI'; 
import { toast, confirm } from '../../../../utils/toast';

const AddMenuPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('manual'); // 'manual' | 'bulk'

    // --- STATES CHO THỦ CÔNG (MANUAL) ---
    const [submitting, setSubmitting] = useState(false);
    const WEATHER_OPTIONS = ['Nóng', 'Lạnh', 'Mưa', 'Mát mẻ', 'Mọi thời tiết'];
    const [formData, setFormData] = useState({
        id: null, name: '', price: '', description: '', category: 'main course', imageUrl: '', weatherSuitable: ['Mọi thời tiết'],
    });
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);

    // --- STATES CHO HÀNG LOẠT (BULK) ---
    const [bulkData, setBulkData] = useState([]); // Dữ liệu từ Excel
    const [bulkProcessing, setBulkProcessing] = useState(false);
    const fileInputRef = useRef(null);

    // ==========================================
    // 1. LOGIC XỬ LÝ ẢNH & UPLOAD
    // ==========================================
    const handleUploadToCloudinary = async (file) => {
        if (!file) return "";
        try {
            // Sử dụng hàm uploadImage đã có trong menuAPI
            const imageUrl = await menuAPI.uploadImage(file);
            return imageUrl;
        } catch (error) {
            console.error("Upload failed:", error);
            throw error;
        }
    };

    // ==========================================
    // 2. LOGIC THÊM THỦ CÔNG (CŨ)
    // ==========================================
    const handleManualSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            let currentImageUrl = formData.imageUrl;
            const isEditMode = !!formData.id;

            if (imageFile) {
                 currentImageUrl = await handleUploadToCloudinary(imageFile);
            }

            const itemData = {
                ...formData,
                image: currentImageUrl, 
                price: formData.price.toString(),
                weatherSuitable: formData.weatherSuitable || ['Mọi thời tiết'],
            };
            delete itemData.imageUrl; 

            if (isEditMode) {
                await menuAPI.update(formData.id, itemData);
                toast.success('Cập nhật thành công!');
            } else {
                await menuAPI.create(itemData);
                toast.success('Thêm món mới thành công!');
            }
            resetManualForm();
        } catch (err) {
            console.error("Lỗi lưu:", err);
            toast.error('Có lỗi xảy ra: ' + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const resetManualForm = () => {
        setFormData({ id: null, name: '', price: '', description: '', category: 'main course', imageUrl: '', weatherSuitable: ['Mọi thời tiết'] });
        setImageFile(null);
        setPreviewUrl(null);
    };



    // ==========================================
    // 3. LOGIC THÊM HÀNG LOẠT (MỚI)
    // ==========================================
    
    // Xử lý đọc file Excel
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const bstr = evt.target.result;
            const workbook = XLSX.read(bstr, { type: 'binary' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            // Chuyển Excel thành JSON
            const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            
            // Bỏ dòng tiêu đề (row 0), map dữ liệu
            // Giả định Excel cột: [0]Name, [1]Price, [2]Category, [3]Description
            const parsedData = data.slice(1).map((row, index) => ({
                tempId: Date.now() + index, // ID tạm để render UI
                name: row[0] || '',
                price: row[1] || '',
                category: row[2] ? row[2].toLowerCase() : 'main course',
                description: row[3] || '',
                imageFile: null, // User sẽ chọn thủ công sau
                preview: null,
                status: 'pending', // pending, success, error
                errorMessage: ''
            })).filter(item => item.name); // Lọc bỏ dòng trống

            setBulkData(parsedData);
        };
        reader.readAsBinaryString(file);
    };

    // Chọn ảnh cho một dòng trong bảng Excel
    const handleBulkImageSelect = (tempId, file) => {
        setBulkData(prev => prev.map(item => {
            if (item.tempId === tempId) {
                return {
                    ...item,
                    imageFile: file,
                    preview: URL.createObjectURL(file)
                };
            }
            return item;
        }));
    };

    // Xóa một dòng khỏi danh sách import
    const removeBulkItem = (tempId) => {
        setBulkData(prev => prev.filter(item => item.tempId !== tempId));
    };

    // Thực hiện lưu hàng loạt
    const processBulkImport = async () => {
        if (bulkData.length === 0) return;
        const ok = await confirm({ title: 'Xác nhận nhập', text: `Bạn có chắc muốn thêm ${bulkData.length} món ăn này vào hệ thống?`, confirmText: 'Thêm hết', cancelText: 'Kiểm tra lại' });
        if (!ok) return;

        setBulkProcessing(true);
        const newBulkData = [...bulkData];
        let successCount = 0;

        for (let i = 0; i < newBulkData.length; i++) {
            const item = newBulkData[i];
            // Chỉ xử lý các món chưa thành công
            if (item.status === 'success') continue; 

            try {
                // 1. Upload ảnh (nếu có chọn)
                let imageUrl = "";
                if (item.imageFile) {
                    imageUrl = await handleUploadToCloudinary(item.imageFile);
                }

                // 2. Gọi API tạo món
                const payload = {
                    name: item.name,
                    price: item.price.toString(),
                    category: item.category,
                    description: item.description,
                    image: imageUrl
                };

                await menuAPI.create(payload);
                
                // Cập nhật trạng thái thành công
                newBulkData[i].status = 'success';
                successCount++;
            } catch (error) {
                console.error(`Lỗi dòng ${i}:`, error);
                newBulkData[i].status = 'error';
                newBulkData[i].errorMessage = error.message;
            }
            
            // Cập nhật UI realtime để người dùng thấy tiến độ
            setBulkData([...newBulkData]);
        }

        setBulkProcessing(false);
        toast.success(`Hoàn tất! Thành công: ${successCount}/${newBulkData.length}`);
    };

    // ==========================================
    // RENDER UI
    // ==========================================
    
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/admin/menu')} className="p-2 hover:bg-gray-100 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800">Quản lý thực đơn</h1>
                </div>
                
                {/* Tab Switcher */}
                <div className="flex bg-gray-100 p-1 rounded-xl">
                    <button 
                        onClick={() => setActiveTab('manual')}
                        className={`px-4 py-2 rounded-lg font-medium transition-all ${activeTab === 'manual' ? 'bg-white shadow text-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        <div className="flex items-center gap-2">
                            <Utensils className="w-4 h-4" /> Thêm Thủ Công
                        </div>
                    </button>
                    <button 
                        onClick={() => setActiveTab('bulk')}
                        className={`px-4 py-2 rounded-lg font-medium transition-all ${activeTab === 'bulk' ? 'bg-white shadow text-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        <div className="flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4" /> Thêm Hàng Loạt (Excel)
                        </div>
                    </button>
                </div>
            </div>

            <div className="max-w-5xl mx-auto w-full">
                
                {/* KHU VỰC FORM (THAY ĐỔI THEO TAB) */}
                <div className="w-full">
                    
                    {/* --- TAB 1: THỦ CÔNG --- */}
                    {activeTab === 'manual' && (
                        <form onSubmit={handleManualSubmit} className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-6">
                            <h3 className="text-xl font-bold text-gray-700 mb-4">
                                {formData.id ? "Chỉnh sửa món ăn" : "Thông tin món mới"}
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <input 
                                    placeholder="Tên món" required
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                    className="w-full px-4 py-3 border-2 rounded-xl outline-none focus:ring-2 focus:ring-admin-primary-400"
                                />
                                <input 
                                    placeholder="Giá (VNĐ)" type="number" required
                                    value={formData.price}
                                    onChange={e => setFormData({...formData, price: e.target.value})}
                                    className="w-full px-4 py-3 border-2 rounded-xl outline-none focus:ring-2 focus:ring-admin-primary-400"
                                />
                            </div>
                            <select 
                                value={formData.category}
                                onChange={e => setFormData({...formData, category: e.target.value})}
                                className="w-full px-4 py-3 border-2 rounded-xl"
                            >
                                <option value="starter">Starter</option>
                                <option value="main course">Main Course</option>
                                <option value="dessert">Dessert</option>
                                <option value="cocktail">Cocktail</option>
                            </select>
                            <textarea 
                                placeholder="Mô tả món ăn"
                                value={formData.description}
                                onChange={e => setFormData({...formData, description: e.target.value})}
                                className="w-full px-4 py-3 border-2 rounded-xl"
                            />
                            {/* Thời tiết phù hợp */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-600 mb-2">Thời tiết phù hợp</label>
                                <div className="flex flex-wrap gap-2">
                                    {WEATHER_OPTIONS.map(w => {
                                        const checked = (formData.weatherSuitable || []).includes(w);
                                        return (
                                            <label key={w}
                                                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 cursor-pointer transition-all text-sm font-medium
                                                    ${checked ? 'bg-emerald-50 border-emerald-400 text-emerald-700' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'}`}
                                            >
                                                <input type="checkbox" className="hidden" checked={checked}
                                                    onChange={() => {
                                                        const cur = formData.weatherSuitable || [];
                                                        const next = checked ? cur.filter(x => x !== w) : [...cur, w];
                                                        setFormData({...formData, weatherSuitable: next.length ? next : ['Mọi thời tiết']});
                                                    }}
                                                />
                                                <span className={`w-4 h-4 rounded flex items-center justify-center border ${checked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300'}`}>
                                                    {checked && <span className="text-xs">✓</span>}
                                                </span>
                                                {w}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <label className="flex-1 border-2 border-dashed p-4 rounded-xl text-center cursor-pointer hover:bg-gray-50 transition-colors">
                                    <Upload className="mx-auto mb-2 text-gray-400" />
                                    <span className="text-gray-600 font-medium">Tải ảnh món ăn</span>
                                    <input type="file" className="hidden" onChange={e => {
                                        if(e.target.files[0]) {
                                            setImageFile(e.target.files[0]);
                                            setPreviewUrl(URL.createObjectURL(e.target.files[0]));
                                        }
                                    }} />
                                </label>
                                {previewUrl ? (
                                    <img src={previewUrl} className="w-24 h-24 rounded-xl object-cover border" alt="Preview" />
                                ) : (formData.imageUrl && (
                                    <img src={formData.imageUrl} className="w-24 h-24 rounded-xl object-cover border" alt="Current" />
                                ))}
                            </div>
                            <button 
                                type="submit" disabled={submitting}
                                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-lg transition-all flex justify-center items-center gap-2"
                            >
                                {submitting ? <Loader2 className="animate-spin"/> : (formData.id ? <Edit3 size={20}/> : <Plus size={20}/>)}
                                {submitting ? "Đang xử lý..." : (formData.id ? "Cập nhật món" : "Thêm món mới")}
                            </button>
                            
                            {formData.id && (
                                <button 
                                    type="button"
                                    onClick={resetManualForm}
                                    className="w-full py-2 text-gray-500 hover:bg-gray-100 rounded-xl font-medium"
                                >
                                    Hủy chỉnh sửa
                                </button>
                            )}
                        </form>
                    )}

                    {/* --- TAB 2: HÀNG LOẠT (BULK) --- */}
                    {activeTab === 'bulk' && (
                        <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-6">
                            <div className="flex justify-between items-center">
                                <h3 className="text-xl font-bold text-gray-700">Nhập từ Excel</h3>
                                <a 
                                    href="#" 
                                    onClick={(e) => {
                                        e.preventDefault();
                                        toast.info("Cấu trúc file Excel:\nCột A: Tên món\nCột B: Giá\nCột C: Danh mục (starter, main course...)\nCột D: Mô tả");
                                    }}
                                    className="text-sm text-admin-secondary-500 hover:underline"
                                >
                                    Xem mẫu Excel
                                </a>
                            </div>

                            {/* Khu vực Upload Excel */}
                            {bulkData.length === 0 && (
                                <div className="border-2 border-dashed border-gray-300 rounded-xl p-10 text-center hover:bg-gray-50 transition-colors">
                                    <FileSpreadsheet className="w-12 h-12 text-green-600 mx-auto mb-4" />
                                    <p className="text-lg font-medium text-gray-700 mb-2">Kéo thả hoặc chọn file Excel (.xlsx)</p>
                                    <input 
                                        type="file" 
                                        accept=".xlsx, .xls"
                                        className="hidden" 
                                        id="excel-upload"
                                        onChange={handleFileUpload}
                                    />
                                    <label htmlFor="excel-upload" className="inline-block px-6 py-2 bg-green-600 text-white rounded-lg cursor-pointer hover:bg-green-700">
                                        Chọn file
                                    </label>
                                </div>
                            )}

                            {/* Bảng Preview dữ liệu */}
                            {bulkData.length > 0 && (
                                <div className="space-y-4">
                                    <div className="max-h-[400px] overflow-auto border rounded-xl">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-gray-100 text-gray-600 sticky top-0">
                                                <tr>
                                                    <th className="p-3">Trạng thái</th>
                                                    <th className="p-3">Tên món</th>
                                                    <th className="p-3">Giá</th>
                                                    <th className="p-3">Danh mục</th>
                                                    <th className="p-3">Ảnh (Chọn thêm)</th>
                                                    <th className="p-3">Hành động</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {bulkData.map((item) => (
                                                    <tr key={item.tempId} className={item.status === 'success' ? 'bg-green-50' : item.status === 'error' ? 'bg-red-50' : ''}>
                                                        <td className="p-3">
                                                            {item.status === 'success' && <CheckCircle className="text-green-500 w-5 h-5"/>}
                                                            {item.status === 'error' && <XCircle className="text-red-500 w-5 h-5" title={item.errorMessage}/>}
                                                            {item.status === 'pending' && <span className="text-gray-400">•</span>}
                                                        </td>
                                                        <td className="p-3 font-medium">{item.name}</td>
                                                        <td className="p-3">{parseInt(item.price).toLocaleString()}đ</td>
                                                        <td className="p-3">
                                                            <span className="px-2 py-1 bg-gray-200 rounded text-xs">{item.category}</span>
                                                        </td>
                                                        <td className="p-3">
                                                            <div className="flex items-center gap-2">
                                                                {item.preview ? (
                                                                    <img src={item.preview} className="w-10 h-10 rounded object-cover" />
                                                                ) : (
                                                                    <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-400">?</div>
                                                                )}
                                                                {item.status !== 'success' && (
                                                                    <label className="cursor-pointer bg-admin-secondary-50 text-admin-secondary-600 px-2 py-1 rounded text-xs hover:bg-admin-secondary-100">
                                                                        Upload
                                                                        <input 
                                                                            type="file" 
                                                                            className="hidden" 
                                                                            accept="image/*"
                                                                            onChange={(e) => handleBulkImageSelect(item.tempId, e.target.files[0])}
                                                                        />
                                                                    </label>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="p-3 text-right">
                                                            {item.status !== 'success' && (
                                                                <button onClick={() => removeBulkItem(item.tempId)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="flex gap-3 pt-4 border-t">
                                        <button 
                                            onClick={() => {
                                                setBulkData([]);
                                                setBulkProcessing(false);
                                            }}
                                            className="px-6 py-3 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200"
                                            disabled={bulkProcessing}
                                        >
                                            Hủy / Nhập lại
                                        </button>
                                        <button 
                                            onClick={processBulkImport}
                                            disabled={bulkProcessing}
                                            className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-lg flex justify-center items-center gap-2"
                                        >
                                            {bulkProcessing ? <Loader2 className="animate-spin"/> : <Save size={20}/>}
                                            {bulkProcessing ? "Đang xử lý..." : "Lưu tất cả vào Database"}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddMenuPage;
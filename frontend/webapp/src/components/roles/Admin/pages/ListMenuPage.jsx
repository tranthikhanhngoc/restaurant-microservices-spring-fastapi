import React, { useState, useEffect } from 'react';
import { 
    Search, Edit3, Trash2, X, Upload, 
    Save, Loader2, DollarSign, Tag, ArrowLeft, Megaphone
} from 'lucide-react';
import { menuAPI } from '../../../../services/menuAPI'; 
import { useNavigate } from 'react-router-dom';
import { toast, confirm } from '../../../../utils/toast';

const WEATHER_OPTIONS = ['Nóng', 'Lạnh', 'Mưa', 'Mát mẻ', 'Mọi thời tiết'];

const ListMenuPage = () => {
    // --- STATE QUẢN LÝ DỮ LIỆU ---
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [priceFilter, setPriceFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [weatherFilter, setWeatherFilter] = useState('');
    const navigate = useNavigate();

    // --- 0. HÀM QUẢNG BÁ SANG NEWS ---
    const handlePromote = (item) => {
        const dishPrice = new Intl.NumberFormat('vi-VN').format(item.price);
        const prefillArticle = {
            title: `Siêu phẩm món mới: ${item.name}`,
            excerpt: `🌟 Thưởng thức ngay ${item.name} với giá ưu đãi chỉ ${dishPrice}đ! ${item.description || 'Hương vị bùng nổ, nguyên liệu tươi ngon chọn lọc mỗi ngày.'}`,
            image: item.image || item.imageUrl,
            categoryId: 'am-thuc'
        };

        navigate('/admin/news', { state: { prefillArticle } });
    };

    // --- STATE QUẢN LÝ MODAL (CỬA SỔ CHỈNH SỬA) ---
    const [selectedItem, setSelectedItem] = useState(null); 
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    
    // State cho Form trong Modal
    const [formData, setFormData] = useState({});
    const [previewImage, setPreviewImage] = useState(null);
    const [newImageFile, setNewImageFile] = useState(null);

    // --- HÀM HỖ TRỢ: FORMAT TIỀN TỆ ---
    const formatCurrency = (price) => {
        if (!price) return "0 ₫";
        let priceString = String(price).replace(/\./g, "").replace(/,/g, "");
        let numberPrice = Number(priceString);
        if (isNaN(numberPrice)) return price;
        return new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
        }).format(numberPrice);
    };

    // --- 1. LẤY DỮ LIỆU TỪ ATLAS KHI TRANG LOAD ---
    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const data = await menuAPI.getAll();
            if (!Array.isArray(data)) {
                setMenuItems([]);
            } else {
                setMenuItems(data);
            }
        } catch (error) {
            console.error("❌ Lỗi tải dữ liệu:", error);
            setMenuItems([]);
        } finally {
            setLoading(false);
        }
    };

    // --- 2. XỬ LÝ KHI BẤM VÀO MÓN ĂN (MỞ MODAL) ---
    const handleItemClick = (item) => {
        setSelectedItem(item);
        
        // Làm sạch giá tiền
        let cleanPrice = String(item.price).replace(/\./g, "").replace(/,/g, "");
        
        setFormData({ 
            ...item, 
            price: cleanPrice,
            image: item.image || item.imageUrl,
            weatherSuitable: item.weatherSuitable || ['Mọi thời tiết'],
        }); 
        
        setPreviewImage(item.image || item.imageUrl); 
        setNewImageFile(null); 
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedItem(null);
    };

    // --- 3. XỬ LÝ CHỌN ẢNH TỪ MÁY TÍNH ---
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setNewImageFile(file);
            // Tạo URL tạm thời để xem trước
            setPreviewImage(URL.createObjectURL(file));
        }
    };

    // --- 4. XỬ LÝ LƯU THAY ĐỔI (UPDATE) ---
    const handleSaveChanges = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Mặc định lấy ảnh cũ
            let finalImageUrl = formData.image;

            // Nếu có chọn ảnh mới -> Gọi API upload thông qua menuAPI
            if (newImageFile) {
                // Giả sử menuAPI của bạn có hàm uploadImage trả về URL string
                finalImageUrl = await menuAPI.uploadImage(newImageFile);
            }

            const payload = { 
                ...formData, 
                image: finalImageUrl, 
                price: parseFloat(formData.price) 
            };

            // Gọi API Update
            await menuAPI.update(selectedItem.id || selectedItem._id, payload);
            
            toast.success('Đã cập nhật món ăn thành công!');
            setIsModalOpen(false);
            fetchData(); // Load lại danh sách
        } catch (error) {
            console.error("Update error:", error);
            toast.error("Lỗi khi cập nhật: " + (error.response?.data || error.message));
        } finally {
            setIsSaving(false);
        }
    };

    // --- 5. XỬ LÝ XÓA MÓN ĂN (DELETE) ---
    const handleDelete = async () => {
        const ok = await confirm({ title: 'Xóa món ăn?', text: `Bạn chắc chắn muốn xóa món "${formData.name}" khỏi hệ thống?`, confirmButtonText: 'Xóa', cancelButtonText: 'Hủy' });
        if (ok) {
            try {
                const id = selectedItem.id || selectedItem._id;
                await menuAPI.delete(id);
                toast.success('Đã xóa thành công!');
                setIsModalOpen(false);
                fetchData();
            } catch (error) {
                toast.error("Lỗi khi xóa: " + error.message);
            }
        }
    };

    // Lọc danh sách
    const filteredItems = menuItems.filter(item => {
        // 1. Lọc theo tên
        const matchName = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        
        // 2. Lọc theo danh mục
        const matchCategory = categoryFilter ? (item.category && item.category.toLowerCase() === categoryFilter.toLowerCase()) : true;
        
        // 3. Lọc theo thời tiết
        const matchWeather = weatherFilter ? (item.weatherSuitable && item.weatherSuitable.includes(weatherFilter)) : true;
        
        // 4. Lọc theo giá
        let matchPrice = true;
        if (priceFilter) {
            const tempPrice = Number(item.price);
            if (!isNaN(tempPrice)) {
                if (priceFilter === 'under500') {
                    matchPrice = tempPrice < 500000;
                } else if (priceFilter === '500to1000') {
                    matchPrice = tempPrice >= 500000 && tempPrice <= 1000000;
                } else if (priceFilter === '1000to2000') {
                    matchPrice = tempPrice > 1000000 && tempPrice <= 2000000;
                } else if (priceFilter === 'over2000') {
                    matchPrice = tempPrice > 2000000;
                }
            }
        }
        
        return matchName && matchCategory && matchWeather && matchPrice;
    });

    return (
        <div className="space-y-6">
            {/* Header Trang & Thanh Tìm Kiếm Đa Năng */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate(-1)} 
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600 hover:text-admin-primary-600"
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-800">Danh Sách Món Ăn</h1>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* 1. Tìm theo tên */}
                    <div className="relative">
                        <Search className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                        <input 
                            type="text" 
                            placeholder="Tìm kiếm theo tên..." 
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-admin-primary-500 focus:ring-1 focus:ring-admin-primary-500 transition-shadow"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* 2. Tìm theo giá */}
                    <div className="relative">
                        <DollarSign className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                        <select 
                            value={priceFilter}
                            onChange={(e) => setPriceFilter(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-admin-primary-500 focus:ring-1 focus:ring-admin-primary-500 bg-white transition-shadow text-gray-700"
                        >
                            <option value="">Tất cả mức giá</option>
                            <option value="under500">Dưới 500.000₫</option>
                            <option value="500to1000">500.000₫ - 1.000.000₫</option>
                            <option value="1000to2000">1.000.000₫ - 2.000.000₫</option>
                            <option value="over2000">Trên 2.000.000₫</option>
                        </select>
                    </div>

                    {/* 3. Tìm theo danh mục */}
                    <div className="relative">
                        <Tag className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                        <select 
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-admin-primary-500 focus:ring-1 focus:ring-admin-primary-500 bg-white transition-shadow text-gray-700 capitalize"
                        >
                            <option value="">Tất cả danh mục</option>
                            <option value="starter">Khai vị (Starter)</option>
                            <option value="main course">Món chính (Main Course)</option>
                            <option value="dessert">Tráng miệng (Dessert)</option>
                            <option value="cocktail">Đồ uống (Cocktail)</option>
                        </select>
                    </div>

                    {/* 4. Tìm theo thời tiết */}
                    <div>
                        <select 
                            value={weatherFilter}
                            onChange={(e) => setWeatherFilter(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-admin-primary-500 focus:ring-1 focus:ring-admin-primary-500 bg-white transition-shadow text-gray-700"
                        >
                            <option value="">Tất cả thời tiết</option>
                            {WEATHER_OPTIONS.map(w => (
                                <option key={w} value={w}>{w}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Grid Danh Sách Món Ăn */}
            {loading ? (
                <div className="flex justify-center py-10"><Loader2 className="animate-spin text-admin-primary-500 w-10 h-10" /></div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredItems.map((item) => (
                        <div 
                            key={item.id || item._id} 
                            onClick={() => handleItemClick(item)}
                            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-lg hover:-translate-y-1 transition-all group"
                        >
                            <div className="h-48 overflow-hidden relative">
                                <img 
                                    src={item.image || item.imageUrl || 'https://via.placeholder.com/300'} 
                                    alt={item.name} 
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                                <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handlePromote(item);
                                        }}
                                        className="bg-white/95 p-2 rounded-full shadow-md hover:bg-emerald-50 text-emerald-600 transition-colors"
                                        title="Quảng bá ngay"
                                    >
                                        <Megaphone className="w-4 h-4" />
                                    </button>
                                    <div className="bg-white/95 p-2 rounded-full shadow-md text-admin-primary-600">
                                        <Edit3 className="w-4 h-4" />
                                    </div>
                                </div>
                            </div>
                            <div className="p-4">
                                <h3 className="font-bold text-gray-800 truncate">{item.name}</h3>
                                <div className="flex justify-between items-center mt-2">
                                    <span className="text-emerald-600 font-bold">
                                        {formatCurrency(item.price)}
                                    </span>
                                    <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500 capitalize">{item.category}</span>
                                </div>
                                {item.weatherSuitable && item.weatherSuitable.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {item.weatherSuitable.map(w => (
                                            <span key={w} className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 font-medium">{w}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* --- MODAL (CỬA SỔ) CHỈNH SỬA --- */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row animate-fadeIn">
                        
                        {/* Cột Trái: Hình Ảnh */}
                        <div className="md:w-1/3 bg-gray-50 p-6 flex flex-col items-center justify-center border-r">
                            <div className="relative w-full aspect-square rounded-2xl overflow-hidden border-2 border-gray-200 mb-4 group">
                                <img 
                                    src={previewImage || formData.image || 'https://via.placeholder.com/300'} 
                                    className="w-full h-full object-cover" 
                                    alt="Preview" 
                                />
                                <label className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                    <Upload className="w-8 h-8 text-white mb-2" />
                                    <span className="text-white text-sm font-medium">Đổi ảnh mới</span>
                                    <input type="file" className="hidden" onChange={handleImageChange} accept="image/*" />
                                </label>
                            </div>
                            <p className="text-xs text-gray-500 text-center">Nhấn vào ảnh để tải ảnh mới</p>
                        </div>

                        {/* Cột Phải: Form Thông Tin */}
                        <div className="md:w-2/3 p-8 overflow-y-auto relative">
                            <div className="absolute top-4 right-4 flex gap-2">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handlePromote(formData);
                                    }}
                                    className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-full transition-colors"
                                    title="Quảng bá ngay"
                                >
                                    <Megaphone className="w-5 h-5" />
                                </button>
                                <button onClick={handleDelete} className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-full transition-colors">
                                    <Trash2 className="w-5 h-5" />
                                </button>
                                <button onClick={handleCloseModal} className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-full transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <h2 className="text-2xl font-bold text-gray-800 mb-6">Chỉnh Sửa Món Ăn</h2>
                            
                            <form onSubmit={handleSaveChanges} className="space-y-4">
                                <div>
                                    <label className="text-sm font-semibold text-gray-600 block mb-1">Tên món</label>
                                    <input 
                                        type="text" 
                                        value={formData.name || ''}
                                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                                        className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-admin-primary-500 font-medium"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-semibold text-gray-600 block mb-1">Giá tiền (VNĐ)</label>
                                        <div className="relative">
                                            <DollarSign className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                                            <input 
                                                type="number" 
                                                value={formData.price || ''}
                                                onChange={(e) => setFormData({...formData, price: e.target.value})}
                                                className="w-full pl-10 p-3 border rounded-xl outline-none focus:ring-2 focus:ring-admin-primary-500"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-sm font-semibold text-gray-600 block mb-1">Danh mục</label>
                                        <div className="relative">
                                            <Tag className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                                            <select 
                                                name="category"
                                                value={formData.category || ""} 
                                                onChange={(e) => setFormData({...formData, category: e.target.value})}
                                                className="w-full pl-10 p-3 border rounded-xl outline-none focus:ring-2 focus:ring-admin-primary-500 bg-white"
                                            >
                                                <option value="">-- Chọn danh mục --</option>
                                                <option value="starter">Starter</option>
                                                <option value="main course">Main Course</option>
                                                <option value="dessert">Dessert</option>
                                                <option value="cocktail">Cocktail</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-semibold text-gray-600 block mb-1">Mô tả chi tiết</label>
                                    <textarea 
                                        rows="4"
                                        value={formData.description || ''}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-admin-primary-500 text-sm"
                                    ></textarea>
                                </div>

                                {/* Thời tiết phù hợp */}
                                <div>
                                    <label className="text-sm font-semibold text-gray-600 block mb-2">Thời tiết phù hợp</label>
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

                                <div className="pt-4 flex gap-3">
                                    <button 
                                        type="button"
                                        onClick={handleCloseModal}
                                        className="px-6 py-3 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200 transition-colors"
                                    >
                                        Hủy bỏ
                                    </button>
                                    <button 
                                        type="submit"
                                        disabled={isSaving}
                                        className="flex-1 px-6 py-3 rounded-xl bg-admin-primary-600 text-white font-bold hover:bg-admin-primary-700 transition-all shadow-lg flex justify-center items-center gap-2"
                                    >
                                        {isSaving ? <Loader2 className="animate-spin" /> : <Save className="w-5 h-5" />}
                                        Lưu thay đổi
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ListMenuPage;
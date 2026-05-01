import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Plus, Minus, ShoppingBag, Loader2, AlertCircle } from 'lucide-react';
import { menuAPI } from '../../services/menuAPI';

const PreOrderMenuModal = ({ isOpen, onClose, onConfirm, initialItems = [] }) => {
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedItems, setSelectedItems] = useState([]);
    const scrollContainerRef = React.useRef(null);

    // Khởi tạo dư liệu nếu đang trong mode Edit (Lịch sử)
    useEffect(() => {
        if (isOpen) {
            setSelectedItems(initialItems.map(item => ({
                id: item.menuItemId,
                name: item.menuItemName,
                quantity: item.quantity
            })));
        }
    }, [isOpen, initialItems]);

    useEffect(() => {
        if (isOpen) {
            fetchMenu();
            // Khóa cuộn trang nền
            document.body.style.overflow = 'hidden';
            // Reset vị trí cuộn về đầu trang mỗi khi mở Modal
            if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = 0;
            }
        } else {
            // Mở lại cuộn trang nền khi đóng
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const fetchMenu = async () => {
        try {
            setLoading(true);
            const data = await menuAPI.getAll();
            // Lọc ra các item đang active (nếu có trường isActive)
            setMenuItems(Array.isArray(data) ? data.filter(item => item.isActive !== false) : []);
        } catch (error) {
            console.error('Lỗi khi fetch menu:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = (item) => {
        setSelectedItems(prev => {
            const index = prev.findIndex(i => i.id === item.id);
            if (index >= 0) {
                const newItems = [...prev];
                newItems[index].quantity += 1;
                return newItems;
            }
            return [...prev, { id: item.id, name: item.name, quantity: 1 }];
        });
    };

    const handleRemoveItem = (itemId) => {
        setSelectedItems(prev => {
            const index = prev.findIndex(i => i.id === itemId);
            if (index >= 0) {
                const newItems = [...prev];
                if (newItems[index].quantity > 1) {
                    newItems[index].quantity -= 1;
                    return newItems;
                }
                return newItems.filter(i => i.id !== itemId);
            }
            return prev;
        });
    };

    const handleSubmit = () => {
        const payload = selectedItems.map(item => ({
            menuItemId: item.id,
            menuItemName: item.name,
            quantity: item.quantity
        }));
        onConfirm(payload);
    };

    const filteredMenu = menuItems.filter(item => 
        item.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[90dvh] lg:max-h-[85vh] my-auto mx-auto relative overflow-hidden"
            >
                {/* Header - Không cho phép co lại */}
                <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <ShoppingBag className="w-5 h-5 text-red-600" /> Đặt trước món ăn
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">Chọn sẵn món ăn để nhà hàng chuẩn bị tốt nhất</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Body - Dùng min-h-0 để ép phần tử nội bộ phải cuộn thay vì giãn nở */}
                <div 
                    ref={scrollContainerRef}
                    className="flex-1 min-h-0 overflow-y-auto lg:overflow-y-auto grid grid-cols-1 lg:grid-cols-5 bg-gray-50/30"
                >
                    {/* Left: Menu List */}
                    <div className="lg:col-span-3 border-r border-gray-100 flex flex-col bg-white lg:h-full">
                        <div className="p-4 border-b border-gray-100">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="text"
                                    placeholder="Tìm món ăn..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all font-medium text-sm"
                                />
                            </div>
                        </div>

                        <div className="p-4 space-y-3 lg:flex-1 lg:overflow-y-auto">
                            {loading ? (
                                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                                    <p className="text-sm">Đang tải thực đơn...</p>
                                </div>
                            ) : filteredMenu.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                    <AlertCircle className="w-8 h-8 mb-2 opacity-50" />
                                    <p className="text-sm">Không tìm thấy món "{searchTerm}"</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {filteredMenu.map(item => (
                                        <div key={item.id} className="group border border-gray-100 rounded-2xl p-3 hover:border-red-200 hover:shadow-md transition-all bg-white flex flex-col justify-between">
                                            <div className="flex gap-3 mb-3">
                                                {item.image ? (
                                                    <img src={item.image} alt={item.name} className="w-16 h-16 rounded-xl object-cover" />
                                                ) : (
                                                    <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center text-xs text-gray-400">No Img</div>
                                                )}
                                                <div>
                                                    <h4 className="font-bold text-gray-800 text-sm line-clamp-2 leading-tight mb-1 group-hover:text-red-700 transition-colors">{item.name}</h4>
                                                    <p className="text-red-600 font-bold text-sm">
                                                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleAddItem(item)}
                                                className="w-full py-2 bg-gray-50 text-gray-700 hover:bg-red-50 hover:text-red-600 font-semibold text-xs rounded-xl transition-colors border border-gray-200 hover:border-red-200"
                                            >
                                                Thêm vào danh sách
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Selected Items */}
                    <div className="lg:col-span-2 flex flex-col bg-gray-50 border-t lg:border-t-0 lg:border-l border-gray-100 lg:h-full">
                        <div className="p-4 border-b border-gray-200 bg-white shadow-sm sticky top-0 z-10">
                            <h3 className="font-bold text-gray-900 text-base">Danh sách món đã chọn</h3>
                            <p className="text-xs text-gray-500 mt-0.5">{selectedItems.reduce((acc, curr) => acc + curr.quantity, 0)} món</p>
                        </div>
                        
                        <div className="p-4 lg:flex-1 lg:overflow-y-auto">
                            {selectedItems.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                    <ShoppingBag className="w-12 h-12 mb-3 opacity-20" />
                                    <p className="text-sm font-medium">Chưa chọn món nào</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <AnimatePresence>
                                        {selectedItems.map(item => (
                                            <motion.div 
                                                key={item.id} 
                                                layout
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                className="bg-white p-3 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between"
                                            >
                                                <div className="flex-1 pr-3">
                                                    <p className="text-sm font-bold text-gray-800 leading-tight">{item.name}</p>
                                                </div>
                                                <div className="flex items-center gap-2 bg-gray-50 rounded-lg border border-gray-200 px-1 py-1">
                                                    <button onClick={() => handleRemoveItem(item.id)} className="w-6 h-6 flex items-center justify-center bg-white border border-gray-200 text-gray-600 rounded-md hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors">
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <span className="w-6 text-center text-sm font-bold text-gray-800">{item.quantity}</span>
                                                    <button onClick={() => handleAddItem(item)} className="w-6 h-6 flex items-center justify-center bg-white border border-gray-200 text-gray-600 rounded-md hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors">
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer chung cho cả Modal - Luôn hiển thị ở dưới cùng, không cho phép co lại */}
                <div className="flex-shrink-0 p-4 border-t border-gray-200 bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-20">
                    <div className="max-w-md ml-auto flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-2xl hover:bg-gray-200 transition-colors text-sm"
                        >
                            Bỏ qua
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={selectedItems.length === 0}
                            className={`flex-[2] py-3 text-white font-bold rounded-2xl shadow-lg transition-all text-sm flex items-center justify-center gap-2 ${
                                selectedItems.length > 0 
                                ? 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-red-500/30' 
                                : 'bg-gray-400 cursor-not-allowed shadow-none'
                            }`}
                        >
                            <ShoppingBag className="w-4 h-4" />
                            Xác nhận đặt món ({selectedItems.reduce((acc, curr) => acc + curr.quantity, 0)})
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default PreOrderMenuModal;

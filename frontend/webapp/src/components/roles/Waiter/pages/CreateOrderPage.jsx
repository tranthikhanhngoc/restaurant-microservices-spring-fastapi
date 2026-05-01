import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { 
    Search, Plus, Minus, Trash2, ArrowLeft, UtensilsCrossed, 
    CheckCircle2, ShoppingBag, X, ChefHat, Clock, AlertCircle
} from 'lucide-react';
import { orderAPI, cartAPI } from '../../../../services/orderAPI';
import tableAPI from '../../../../services/tableAPI';
import { menuAPI } from '../../../../services/menuAPI';
import Swal from 'sweetalert2';
import { toast } from '../../../../utils/toast';

const fmt = (n) => n?.toLocaleString('vi-VN') + '₫';

const CreateOrderPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useUser();
    
    // Params via location state (from TablesPage flow)
    const initialTableId = location.state?.tableId || null;
    const initialMode = location.state?.mode || 'new'; // 'new' | 'add'
    const initialOrderId = location.state?.orderId || null;
    const tableCodeName = location.state?.tableCode || '';

    // Data states
    const [menus, setMenus] = useState([]);
    const [categories, setCategories] = useState([]);
    const [activeCategory, setActiveCategory] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    
    // Local state for table & cart
    const [selectedTable, setSelectedTable] = useState(initialTableId);
    const [mode, setMode] = useState(initialMode);
    const [currentOrderId, setCurrentOrderId] = useState(initialOrderId);
    const [localCart, setLocalCart] = useState([]);
    
    // UI steps & loading
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);

    // Tab in cart
    const [cartTab, setCartTab] = useState('NEW'); // 'NEW' | 'EXISTING'
    const [existingItems, setExistingItems] = useState([]);

    const staffId = user?.id || 'staff-unknown';

    const staffName = user?.fullName || user?.username || 'Waiter';

    useEffect(() => {
        const initData = async () => {
             try {
                // Fetch menu
                const menuRes = await menuAPI.getAll();
                const menuData = menuRes?.data || menuRes || [];
                // Only take active items
                const activeMenus = menuData.filter(m => m.status === 'AVAILABLE' || m.available === true || !m.status);
                setMenus(activeMenus);
                
                // Extract categories
                const cats = new Set(activeMenus.map(m => m.category || m.categoryName).filter(Boolean));
                setCategories(['ALL', ...Array.from(cats)]);
             } catch (err) {
                 console.error("Lỗi tải thực đơn:", err);
                 toast.error("Không thể tải danh sách món ăn.");
             } finally {
                 setPageLoading(false);
             }
        };
        initData();
        
        // If arrived without table, maybe we should let them select table (feature scope: just block for now)
        if (!initialTableId) {
            Swal.fire('Lỗi', 'Vui lòng chọn bàn từ trang sơ đồ bàn.', 'error')
                .then(() => navigate('/waiter/tables'));
        }

        // Fetch existing items if adding to existing order
        if (initialMode === 'add' && initialOrderId) {
            orderAPI.getOrderById(initialOrderId).then(res => {
                const orderData = res?.data || res;
                if (orderData?.orderRounds) {
                    const items = orderData.orderRounds.filter(r => r.status?.toUpperCase() !== 'CANCELLED').flatMap(r => r.items || []);
                    setExistingItems(items);
                }
            }).catch(e => console.error(e));
        }

    }, [initialTableId, initialMode, initialOrderId, navigate]);


    // Derived menu list
    const filteredMenus = useMemo(() => {
        return menus.filter(item => {
            const matchCat = activeCategory === 'ALL' || item.category === activeCategory || item.categoryName === activeCategory;
            const matchSearch = item.name?.toLowerCase().includes(searchQuery.toLowerCase());
            return matchCat && matchSearch;
        });
    }, [menus, activeCategory, searchQuery]);

    // Cart actions
    const addToCart = (item) => {
        setLocalCart(prev => {
            const existing = prev.find(i => i.id === item.id);
            if (existing) {
                return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
            }
            return [...prev, { ...item, quantity: 1, instructions: '' }];
        });
    };

    const increaseQuantity = (id) => {
        setLocalCart(prev => prev.map(i => i.id === id ? { ...i, quantity: i.quantity + 1 } : i));
    };

    const decreaseQuantity = (id) => {
        setLocalCart(prev => prev.map(i => i.id === id ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i));
    };

    const removeItem = (id) => {
        setLocalCart(prev => prev.filter(i => i.id !== id));
    };
    
    const updateNote = (id, text) => {
        setLocalCart(prev => prev.map(i => i.id === id ? { ...i, instructions: text } : i));
    };

    const cartTotal = localCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const cartCount = localCart.reduce((sum, item) => sum + item.quantity, 0);

    // XỬ LÝ SUBMIT ĐƠN HÀNG LÊN BACKEND
    const handleSubmitOrder = async () => {
        if (localCart.length === 0) return;
        
        setLoading(true);
        try {
            // Bước 1: Xóa giỏ hàng backend của staff và đồng bộ localCart lên
            await cartAPI.clearCart(staffId);
            
            // Push từng item lên
            await Promise.all(localCart.map(item => cartAPI.addToCart(staffId, {
                menuItemId: item.id,
                quantity: item.quantity
            })));
            
            const selectedMenuItemIds = localCart.map(i => i.id);

            let submittedOrderId = currentOrderId;

            if (mode === 'new') {
                // TẠO ĐƠN MỚI
                // 1. Kiểm tra trạng thái hiện tại của bàn để tránh lỗi 409 Conflict
                const tblRes = await tableAPI.tables.getById(selectedTable);
                const tableInfo = tblRes?.data || tblRes;
                
                // Nếu bàn đang bận hoặc đang dọn dẹp, thông báo lỗi cụ thể
                if (tableInfo.status === 'RESERVED') {
                    throw new Error("Bàn này đã được đặt trước. Vui lòng chọn bàn khác.");
                }
                if (tableInfo.status === 'DIRTY') {
                    throw new Error("Bàn này đang được dọn dẹp. Vui lòng đợi hoặc chọn bàn khác.");
                }

                // Nếu bàn đã có khách (OCCUPIED), chúng ta bỏ qua bước connectTable
                if (tableInfo.status === 'OCCUPIED' || tableInfo.status === 'PAYMENT_WAITING') {
                    toast.info("Bàn hiện đang có khách. Hệ thống sẽ thêm món vào đơn hiện tại.");
                    // Chờ một chút để người dùng kịp đọc toast
                    await new Promise(r => setTimeout(r, 1000));
                } else {
                    // 2. Chỉ gọi Connect nếu bàn đang AVAILABLE
                    if (!tableInfo?.qrCodeToken) throw new Error("Bàn chưa được thiết lập dữ liệu (qrCodeToken).");
                    await tableAPI.tables.connectTable(selectedTable, tableInfo.qrCodeToken, staffId, staffName);
                    
                    // 3. Đợi Kafka tạo Order OPENING
                    toast.info("Đang thiết lập bàn & tạo đơn...");
                    await new Promise(r => setTimeout(r, 2000));
                }
                
                // 4. Commit Order từ giỏ
                const commitRes = await orderAPI.commitOrder({
                    orderType: 'DINE_IN',
                    tableId: selectedTable,
                    customerId: staffId,
                    customerName: staffName,
                    serverId: staffId,
                    serverName: staffName,
                    selectedMenuItemIds
                });
                
                const finalOrder = commitRes?.data || commitRes;
                submittedOrderId = finalOrder.id;
                
                // 5. Tìm roundId đầu tiên (thường là 1) và tự động confirm luôn vì staff đang ghi order
                const round = finalOrder.orderRounds?.[0];
                if (round) {
                    await orderAPI.confirmRoundByServer(submittedOrderId, round.roundId, staffId, staffName);
                }
            } else {
                // GỌI THÊM MÓN
                if (!submittedOrderId) throw new Error("Không xác định được ID đơn hàng");
                
                // 1. Add round
                const addRes = await orderAPI.addOrderRound(submittedOrderId, staffId, '', selectedMenuItemIds, staffId, staffName);
                const finalOrder = addRes?.data || addRes;
                
                // 2. Tự động confirm round vừa tạo (lượt có roundId cao nhất)
                if (finalOrder?.orderRounds?.length > 0) {
                    const newRound = finalOrder.orderRounds.reduce((prev, curr) => (prev.roundId > curr.roundId) ? prev : curr);
                    if (newRound?.status === 'PENDING') {
                        await orderAPI.confirmRoundByServer(submittedOrderId, newRound.roundId, staffId, staffName);
                    }
                }
            }
            
            // Xóa lại giỏ cho sạch
            await cartAPI.clearCart(staffId);
            
            setStep(3); // Success
        } catch (error) {
            console.error(error);
            const msg = error.response?.data?.message || error.message || "Có lỗi xảy ra khi tạo đơn!";
            Swal.fire('Thất bại', msg, 'error');
        } finally {
            setLoading(false);
        }
    };

    if (pageLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50"><span className="animate-spin w-8 h-8 border-4 border-admin-primary-500 border-t-transparent flex rounded-full" /></div>;
    }

    return (
        <div className="font-['Inter'] relative min-h-screen bg-gray-50 pb-24 md:pb-6">
            
            {/* Header / Breadcrumb */}
            <div className="bg-white px-4 md:px-6 py-4 shadow-sm flex items-center mb-6">
                <button 
                    onClick={() => step === 2 ? setStep(1) : navigate('/waiter/tables')}
                    className="mr-3 p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                </button>
                <div>
                    <h1 className="text-xl font-bold text-gray-900">
                        {step === 3 ? "Hoàn tất" : (mode === 'new' ? "Mở bàn & Gọi món" : "Gọi thêm lượt")}
                    </h1>
                    <p className="text-sm font-medium text-admin-primary-600">Bàn: {tableCodeName || selectedTable}</p>
                </div>
            </div>

            {/* Content Switcher */}
            {step === 1 && (
                <div className="flex flex-col md:flex-row gap-6 px-4 md:px-6 h-[calc(100vh-140px)]">
                    {/* LEFT: MENU SELECTION */}
                    <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        
                        {/* Search & Categories */}
                        <div className="p-4 border-b border-gray-100 space-y-3 shrink-0">
                            <div className="relative">
                                <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input 
                                    type="text" 
                                    placeholder="Tìm món ăn..." 
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-admin-primary-400 focus:bg-white transition-colors"
                                />
                            </div>
                            
                            {/* Tags */}
                            <div className="flex overflow-x-auto pb-1 gap-2 hide-scrollbar">
                                {categories.map(cat => (
                                    <button 
                                        key={cat}
                                        onClick={() => setActiveCategory(cat)}
                                        className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                                            activeCategory === cat 
                                            ? 'bg-gray-900 text-white' 
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    >
                                        {cat === 'ALL' ? 'Tất cả' : cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Menu Grid */}
                        <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50">
                            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {filteredMenus.map(item => (
                                    <div 
                                        key={item.id} 
                                        onClick={() => addToCart(item)}
                                        className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm hover:border-admin-primary-200 hover:shadow-md transition-all cursor-pointer group"
                                    >
                                        <div className="aspect-square bg-gray-100 rounded-xl mb-3 overflow-hidden relative">
                                            {(item.image || item.imageUrl) ? (
                                                <img src={item.image || item.imageUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400"><UtensilsCrossed className="w-8 h-8 opacity-20" /></div>
                                            )}
                                        </div>

                                        <div>
                                            <h3 className="font-bold text-gray-800 text-sm leading-tight mb-1">{item.name}</h3>
                                            <p className="font-extrabold text-admin-primary-600 text-sm">{fmt(item.price)}</p>
                                        </div>
                                    </div>
                                ))}
                                {filteredMenus.length === 0 && (
                                    <div className="col-span-full py-12 text-center text-gray-400 text-sm font-medium">
                                        Không tìm thấy món "{searchQuery}"
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: LOCAL CART (TICKET) */}
                    <div className="w-full md:w-[380px] flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden shrink-0">
                        <div className="bg-gray-900 text-white shrink-0">
                            <div className="p-4 flex items-center justify-between">
                                <h2 className="font-bold flex items-center gap-2">
                                    <ShoppingBag className="w-5 h-5 text-admin-primary-400" />
                                    {mode === 'new' ? 'Phiếu gọi món' : 'Phiếu gọi thêm'}
                                </h2>
                                <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs font-bold">{cartCount}</span>
                            </div>
                            {mode === 'add' && (
                                <div className="flex border-t border-gray-700">
                                    <button 
                                        className={`flex-1 py-2.5 text-xs font-bold font-mono transition-colors ${cartTab === 'NEW' ? 'bg-admin-primary-500 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                                        onClick={() => setCartTab('NEW')}
                                    >
                                        GỌI THÊM NỮA ({cartCount})
                                    </button>
                                    <button 
                                        className={`flex-1 py-2.5 text-xs font-bold font-mono transition-colors ${cartTab === 'EXISTING' ? 'bg-admin-primary-500 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                                        onClick={() => setCartTab('EXISTING')}
                                    >
                                        ĐÃ GỌI TRƯỚC ({existingItems.length})
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {cartTab === 'EXISTING' ? (
                                existingItems.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3 opacity-60">
                                        <Clock className="w-12 h-12" />
                                        <p className="text-sm font-medium">Chưa có món nào trên bàn</p>
                                    </div>
                                ) : (
                                    existingItems.map((item, idx) => (
                                        <div key={idx} className="flex gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100 shadow-sm relative">
                                            <div className="w-12 h-12 rounded-lg bg-gray-200 overflow-hidden shrink-0 flex items-center justify-center text-gray-400 text-xs">
                                                {item.quantity}x
                                            </div>
                                            <div className="flex-1 min-w-0 flex items-center">
                                                <div>
                                                    <h4 className="font-bold text-gray-700 text-sm truncate">{item.name}</h4>
                                                    <p className="text-xs font-semibold text-gray-500">Đã gọi</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )
                            ) : localCart.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3 opacity-60">
                                    <UtensilsCrossed className="w-12 h-12" />
                                    <p className="text-sm font-medium">Chưa chọn món nào</p>
                                </div>
                            ) : (
                                localCart.map(item => (
                                    <div key={item.id} className="flex gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm relative pr-10">
                                        <button 
                                            onClick={() => removeItem(item.id)}
                                            className="absolute top-2 right-2 p-1.5 text-red-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                        
                                        <div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                                            {(item.image || item.imageUrl) && <img src={item.image || item.imageUrl} className="w-full h-full object-cover" />}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-gray-800 text-sm truncate pr-4">{item.name}</h4>
                                            <p className="text-xs font-semibold text-admin-primary-600 mb-2">{fmt(item.price)}</p>
                                            
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-gray-50 shrink-0">
                                                    <button onClick={() => decreaseQuantity(item.id)} className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"><Minus className="w-3.5 h-3.5" /></button>
                                                    <span className="w-8 flex items-center justify-center text-xs font-bold bg-white h-7">{item.quantity}</span>
                                                    <button onClick={() => increaseQuantity(item.id)} className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"><Plus className="w-3.5 h-3.5" /></button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-4 border-t border-gray-100 bg-gray-50 shrink-0">
                            <div className="flex justify-between items-end mb-4">
                                <span className="text-sm text-gray-500 font-medium">Tổng tạm tính</span>
                                <span className="text-xl font-extrabold text-admin-primary-600">{fmt(cartTotal)}</span>
                            </div>
                            <button 
                                onClick={() => setStep(2)}
                                disabled={localCart.length === 0}
                                className="w-full py-3.5 rounded-xl font-bold bg-admin-primary-500 text-white hover:bg-admin-primary-600 disabled:opacity-50 disabled:bg-gray-300 disabled:text-gray-500 transition-all flex items-center justify-center gap-2"
                            >
                                Tiếp tục xác nhận
                                <ArrowRightIcon className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Step 2: Confirmation */}
            {step === 2 && (
                <div className="max-w-3xl mx-auto px-4">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 bg-gray-900 text-white">
                            <h2 className="text-lg font-bold flex items-center gap-2">
                                <ChefHat className="w-5 h-5 text-admin-primary-400" />
                                Xác nhận {mode === 'new' ? 'mở bàn & tạo đơn' : 'gọi thêm lượt'}
                            </h2>
                            <p className="text-sm text-gray-400 mt-1">
                                Kiểm tra lại số lượng trước khi gửi yêu cầu đến bếp.
                            </p>
                        </div>
                        
                        <div className="p-6">
                            <div className="space-y-1 mb-6">
                                <p className="text-sm text-gray-600 flex justify-between">
                                    <span>Lượt ghi bởi:</span>
                                    <span className="font-bold text-gray-900">{staffName}</span>
                                </p>
                                <p className="text-sm text-gray-600 flex justify-between">
                                    <span>Bàn số:</span>
                                    <span className="font-bold text-gray-900">{tableCodeName || selectedTable}</span>
                                </p>
                            </div>

                            <div className="bg-gray-50 border border-gray-100 rounded-xl overflow-hidden mb-6">
                                <ul className="divide-y divide-gray-100">
                                    {localCart.map((item, idx) => (
                                        <li key={idx} className="p-4 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className="w-6 h-6 rounded bg-admin-primary-100 text-admin-primary-700 font-bold text-xs flex items-center justify-center">
                                                    {item.quantity}x
                                                </span>
                                                <span className="font-medium text-gray-800 text-sm">{item.name}</span>
                                            </div>
                                            <span className="font-semibold text-gray-600 text-sm">{fmt(item.price * item.quantity)}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="p-4 bg-admin-primary-50/50 border-t border-admin-primary-100 flex justify-between">
                                    <span className="font-bold text-admin-primary-800 text-sm">Tổng thanh toán:</span>
                                    <span className="font-black text-admin-primary-600 text-lg">{fmt(cartTotal)}</span>
                                </div>
                            </div>

                            {mode === 'new' && (
                                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 mb-6">
                                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                    <div className="text-sm text-amber-800">
                                        Hệ thống sẽ chuyển trạng thái bàn thành <b>"Đã có khách"</b> và tạo đơn mới. Món sẽ tự động được gửi qua bếp (Trạng thái: Đã xác nhận).
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-4 mt-8">
                                <button
                                    onClick={() => setStep(1)}
                                    disabled={loading}
                                    className="px-6 py-3 rounded-xl font-bold bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 flex-1 transition-colors"
                                >
                                    Sửa lại
                                </button>
                                <button
                                    onClick={handleSubmitOrder}
                                    disabled={loading || localCart.length === 0}
                                    className="px-6 py-3 rounded-xl font-bold bg-admin-primary-600 text-white hover:bg-admin-primary-700 flex-[2] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {loading ? (
                                        <span className="w-5 h-5 border-2 border-white border-t-transparent flex rounded-full animate-spin" />
                                    ) : (
                                        mode === 'new' ? "Mở bàn & Gửi bếp" : "Xác nhận & Gửi bếp"
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Step 3: Success */}
            {step === 3 && (
                <div className="max-w-md mx-auto px-4 text-center py-12">
                    <div className="w-20 h-20 bg-emerald-100 text-emerald-500 flex items-center justify-center rounded-full mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-900 mb-2">Thành công!</h2>
                    <p className="text-gray-500 mb-8 max-w-sm mx-auto">
                        {mode === 'new' 
                            ? `Đã mở bàn ${tableCodeName} và trực tiếp gửi đồ xuống bếp thành công.` 
                            : `Đã gọi thêm ${cartCount} món xuống bếp thành công tại bàn ${tableCodeName}.`}
                    </p>
                    
                    <button
                        onClick={() => navigate('/waiter/tables')}
                        className="w-full py-4 rounded-xl font-bold bg-admin-primary-600 text-white shadow-md hover:bg-admin-primary-700 transition-colors"
                    >
                        Quay lại sơ đồ bàn
                    </button>
                    
                    {mode === 'new' && (
                        <button
                            onClick={() => {
                                setMode('add');
                                setLocalCart([]);
                                setStep(1);
                            }}
                            className="w-full mt-3 py-4 rounded-xl font-bold bg-white text-admin-primary-600 hover:bg-admin-primary-50 transition-colors"
                        >
                            Gọi thêm món cho bàn này
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

const ArrowRightIcon = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
)

export default CreateOrderPage;

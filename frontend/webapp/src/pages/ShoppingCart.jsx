import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUser } from '@clerk/clerk-react';
import { useDineIn } from '../context/DineInContext';
import { orderAPI } from '../services/orderAPI';
import StepIndicator from '../components/order/StepIndicator';
import Swal from 'sweetalert2';
import { toast } from '../utils/toast';
import { ArrowLeft, Wifi, CheckCircle2 } from 'lucide-react';
import CartItemRow from '../components/order/CartItemRow';
import OrderSummaryCard from '../components/order/OrderSummaryCard';
import PromoCodeInput from '../components/order/PromoCodeInput';

const ShoppingCart = () => {
    const navigate = useNavigate();
    const { items, updateQuantity, removeItem, loading: cartLoading, loadCart } = useCart();
    const { user } = useUser();

    const [promoCode, setPromoCode] = useState('');
    const [discount, setDiscount] = useState(0);

    // Selection state: Set of selected menuItemIds (default: all selected)
    const [selectedIds, setSelectedIds] = useState(() => new Set());
    const [initializedIds, setInitializedIds] = useState(false);

    // per-item loading map: { [menuItemId]: boolean }
    const [itemLoading, setItemLoading] = useState({});

    // ==================== DINE-IN STATE ====================
    const { 
        activeDineInTable: dineInTable, 
        activeDineInOrderId: dineInOrderId, 
        clearDineInSession: handleDisconnectTable,
        setActiveDineInOrderId
    } = useDineIn();

    const [dineInLoading, setDineInLoading] = useState(false);
    const [dineInSuccess, setDineInSuccess] = useState(null);
    const [dineInError, setDineInError] = useState(null);
    const [dineInNote, setDineInNote] = useState('');

    /**
     * Đặt lượt tại bàn:
     * - Lượt đầu tiên: commitOrder DINE_IN → lưu orderId vào localStorage
     * - Lượt tiếp theo: gọi addOrderRound → thêm items vào đơn cũ
     */
    const handleDineInOrder = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (selectedItems.length === 0) {
            setDineInError('Vui lòng chọn ít nhất một sản phẩm!');
            return;
        }

        setDineInLoading(true);
        setDineInError(null);
        setDineInSuccess(null);

        try {
            const customerId = user.id;
            const customerName = user.fullName || user.username || '';

            if (!dineInOrderId) {
                // Lượt đầu tiên — tạo đơn DINE_IN mới
                const response = await orderAPI.commitOrder({
                    orderType: 'DINE_IN',
                    tableId: dineInTable.tableId,
                    customerId,
                    customerName,
                    selectedMenuItemIds: selectedItems.map(i => i.menuItemId),
                    note: dineInNote // Gửi ghi chú cho đơn mới
                });
                const order = response?.data || response;
                const newOrderId = order?.id || order?.data?.id;
                if (newOrderId) {
                    setActiveDineInOrderId(newOrderId);
                }
                setDineInSuccess('🎉 Đã đặt lượt thành công! Nhân viên sẽ sớm xác nhận.');
            } else {
                // Lượt tiếp theo — thêm vào đơn đang mở
                await orderAPI.addOrderRound(dineInOrderId, customerId, dineInNote, selectedItems.map(i => i.menuItemId));
                setDineInSuccess('✅ Đã thêm lượt gọi món mới! Nhân viên sẽ sớm xác nhận.');
            }
            
            // Xóa ghi chú sau khi đặt thành công
            setDineInNote('');
            
            // Tải lại giỏ hàng (xoá trạng thái cache ở client)
            await loadCart();
        } catch (err) {
            console.error('Lỗi đặt lượt tại bàn:', err);
            const msg = err.response?.data?.message || err.message || 'Đặt lượt thất bại, vui lòng thử lại.';
            setDineInError(msg);
        } finally {
            setDineInLoading(false);
        }
    };

    // Initialize selectedIds when items first load
    React.useEffect(() => {
        if (items.length > 0 && !initializedIds) {
            setSelectedIds(new Set(items.map((i) => i.menuItemId)));
            setInitializedIds(true);
        }
        // New items added later → auto-select them
        if (items.length > 0 && initializedIds) {
            setSelectedIds((prev) => {
                const updated = new Set(prev);
                items.forEach((i) => {
                    if (!updated.has(i.menuItemId)) updated.add(i.menuItemId);
                });
                return updated;
            });
        }
        // If an item was removed, clean up its selection
        if (initializedIds) {
            const currentIds = new Set(items.map((i) => i.menuItemId));
            setSelectedIds((prev) => {
                const updated = new Set([...prev].filter((id) => currentIds.has(id)));
                return updated;
            });
        }
    }, [items, initializedIds]);

    const allSelected = items.length > 0 && items.every((i) => selectedIds.has(i.menuItemId));
    const someSelected = items.some((i) => selectedIds.has(i.menuItemId));

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(items.map((i) => i.menuItemId)));
        }
    };

    const toggleItem = (menuItemId) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(menuItemId)) next.delete(menuItemId);
            else next.add(menuItemId);
            return next;
        });
    };

    // Quantity update with per-item loading
    const handleUpdateQuantity = useCallback(async (menuItemId, quantity) => {
        setItemLoading((prev) => ({ ...prev, [menuItemId]: true }));
        try {
            await updateQuantity(menuItemId, quantity);
        } finally {
            setItemLoading((prev) => ({ ...prev, [menuItemId]: false }));
        }
    }, [updateQuantity]);

    // Remove with per-item loading
    const handleRemove = useCallback(async (menuItemId) => {
        setItemLoading((prev) => ({ ...prev, [menuItemId]: true }));
        try {
            await removeItem(menuItemId);
        } finally {
            setItemLoading((prev) => ({ ...prev, [menuItemId]: false }));
        }
    }, [removeItem]);

    const formatPrice = (price) =>
        new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

    // Only compute totals for selected items
    const selectedItems = items.filter((i) => selectedIds.has(i.menuItemId));
    const selectedSubtotal = selectedItems.reduce(
        (sum, i) => sum + (i.subtotal || i.unitPrice * i.quantity),
        0
    );

    const taxes = Math.round(selectedSubtotal * 0.10);
    const discountAmount = discount > 0 ? Math.round(selectedSubtotal * (discount / 100)) : 0;
    const total = selectedSubtotal + taxes - discountAmount;

    const handleApplyPromo = () => {
        if (promoCode === 'FLAVOR10') {
            setDiscount(10);
        } else {
            setDiscount(0);
            toast.warning('Mã giảm giá không hợp lệ');
        }
    };

    const handleCheckout = () => {
        if (selectedItems.length === 0) {
            toast.warning('Vui lòng chọn ít nhất một sản phẩm để đặt hàng!');
            return;
        }
        navigate('/order/checkout', { state: { selectedItems, total, taxes, discountAmount } });
    };

    // Empty cart
    if (!cartLoading && items.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center max-w-md mx-auto p-8">
                    <div className="text-7xl mb-6">🛒</div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Giỏ hàng trống</h2>
                    <p className="text-gray-400 mb-6 text-sm">
                        Bạn chưa thêm sản phẩm nào vào giỏ hàng.
                        Khám phá thực đơn của chúng tôi ngay!
                    </p>
                    <Link
                        to="/menu"
                        className="inline-flex items-center gap-2 px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors text-sm"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Quay lại Menu
                    </Link>
                </div>
            </div>
        );
    }

    if (cartLoading && items.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-red-500 border-t-transparent rounded-full" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-red-50/20 to-gray-50 pt-8 pb-20">
            <div className="container mx-auto px-4 max-w-6xl">
                {/* Step Indicator */}
                <StepIndicator currentStep={1} />

                {/* Tiêu đề trang in nghiêng */}
                <div className="text-center mb-8 mt-2">
                    <h1 className="text-4xl md:text-5xl font-black text-red-600 tracking-tighter italic font-serif mb-2">
                        Giỏ Hàng Của Bạn
                    </h1>
                    <p className="text-gray-500 text-sm max-w-md mx-auto">
                        Kiểm tra lại các món ăn tuyệt hảo bạn đã chọn trước khi tiến hành thanh toán.
                    </p>
                </div>

                {/* ==================== DINE-IN BANNER ==================== */}

                {/* Đã kết nối bàn → hiện thông tin */}
                {dineInTable && (
                    <div className="mb-6 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 to-teal-50 px-5 py-4 flex items-center justify-between gap-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                                <Wifi className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                                <div className="text-sm font-bold text-red-800">
                                    Đang ngồi tại {dineInTable.tableName}
                                </div>
                                <div className="text-xs text-red-600">{dineInTable.areaName}</div>
                                {dineInOrderId && (
                                    <div className="text-xs text-slate-500 mt-0.5">
                                        Đơn đang mở · ID: <span className="font-mono">{dineInOrderId.slice(-8)}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={() => {
                                Swal.fire({
                                    icon: 'warning',
                                    title: '<span style="font-size:22px;font-weight:800;color:#1e293b">Bạn cần thanh toán trước!</span>',
                                    html: `
                                        <div style="margin-top:8px;color:#64748b;font-size:14px;line-height:1.7">
                                            Vui lòng hoàn tất thanh toán đơn hàng tại bàn 
                                            <b style="color:#dc2626">${dineInTable.tableName}</b> 
                                            trước khi ngắt kết nối.<br/>
                                            Liên hệ nhân viên phục vụ nếu cần hỗ trợ.
                                        </div>
                                    `,
                                    showCancelButton: true,
                                    confirmButtonText: '💳 Thanh Toán',
                                    cancelButtonText: '← Quay về',
                                    confirmButtonColor: '#dc2626',
                                    cancelButtonColor: '#64748b',
                                    reverseButtons: true,
                                    customClass: {
                                        popup: 'swal2-popup-custom',
                                        confirmButton: 'swal2-confirm-custom',
                                        cancelButton: 'swal2-cancel-custom',
                                    },
                                    backdrop: 'rgba(0,0,0,0.5)',
                                    allowOutsideClick: true,
                                }).then((result) => {
                                    if (result.isConfirmed) {
                                        navigate('/order/checkout');
                                    }
                                });
                            }}
                            className="text-xs text-red-500 hover:text-red-700 font-semibold border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg transition-colors"
                        >
                            Ngắt kết nối
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* LEFT: Cart Items */}
                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-gray-800">
                                    Danh sách món
                                    <span className="text-sm font-normal text-gray-400 ml-2">
                                        ({items.length} {items.length === 1 ? 'sản phẩm' : 'sản phẩm'})
                                    </span>
                                </h2>

                                {/* Select All */}
                                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600 select-none">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        ref={(el) => {
                                            if (el) el.indeterminate = !allSelected && someSelected;
                                        }}
                                        onChange={toggleSelectAll}
                                        className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500 accent-red-600 cursor-pointer"
                                    />
                                    Chọn tất cả
                                </label>
                            </div>

                            {/* Selection info bar */}
                            {items.length > 0 && (
                                <div className="mb-3 text-xs text-gray-500">
                                    Đã chọn{' '}
                                    <span className="font-semibold text-red-600">{selectedItems.length}</span>
                                    /{items.length} sản phẩm
                                </div>
                            )}

                            {/* Cart items */}
                            <div>
                                {items.map((item) => (
                                    <CartItemRow
                                        key={item.menuItemId}
                                        item={item}
                                        onUpdateQuantity={handleUpdateQuantity}
                                        onRemove={handleRemove}
                                        formatPrice={formatPrice}
                                        disabled={false}
                                        selected={selectedIds.has(item.menuItemId)}
                                        onToggleSelect={toggleItem}
                                        loadingItem={!!itemLoading[item.menuItemId]}
                                    />
                                ))}
                            </div>

                            {/* Back to Menu */}
                            <div className="mt-6 pt-4 border-t border-gray-100">
                                <Link
                                    to="/menu"
                                    className="inline-flex items-center gap-2 text-red-600 hover:text-red-700 font-semibold text-sm transition-colors"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                    Quay lại Menu
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: Order Summary */}
                    <div className="lg:col-span-1 flex flex-col gap-4">

                        {/* ==================== DINE-IN ORDER BUTTON ==================== */}
                        {dineInTable && (
                            <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-5">
                                <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                                      Đặt tại bàn
                                </h3>

                                {/* Success message */}
                                {dineInSuccess && (
                                    <div className="mb-3 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700 font-medium">
                                        {dineInSuccess}
                                    </div>
                                )}

                                {/* Error message */}
                                {dineInError && (
                                    <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                                        {dineInError}
                                    </div>
                                )}

                                <p className="text-xs text-slate-500 mb-4">
                                    {dineInOrderId
                                        ? `Lượt ${dineInOrderId ? 'kế tiếp' : '1'}: Các món đã chọn sẽ được thêm vào đơn đang mở tại bàn.`
                                        : 'Lượt đầu tiên: Tạo đơn ăn tại bàn từ các món đã chọn.'}
                                </p>

                                {/* Ô ghi chú cho gửi bếp */}
                                <div className="mb-4">
                                    <textarea
                                        rows={2}
                                        value={dineInNote}
                                        onChange={(e) => setDineInNote(e.target.value)}
                                        placeholder="Ví dụ: Không hành, ít cay..."
                                        className="w-full rounded-xl border-gray-200 shadow-sm focus:border-red-500 focus:ring-red-500 text-sm p-3 resize-none bg-gray-50 placeholder:text-gray-400"
                                    />
                                </div>

                                <button
                                    onClick={handleDineInOrder}
                                    disabled={dineInLoading || selectedItems.length === 0}
                                    className="w-full py-3.5 px-5 rounded-xl text-white font-bold text-sm transition-all
                                        bg-red-600 hover:bg-red-700
                                        disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {dineInLoading ? (
                                        <>
                                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            Đang xử lý...
                                        </>
                                    ) : (
                                        <>
                                              {dineInOrderId ? 'Gọi thêm lượt' : 'Đặt lượt tại bàn'}
                                            {selectedItems.length > 0 && (
                                                <span className="bg-white/20 px-2 py-0.5 rounded-md text-xs">
                                                    {selectedItems.length} SP
                                                </span>
                                            )}
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        <OrderSummaryCard
                            subtotal={selectedSubtotal}
                            deliveryFee={0}
                            taxes={taxes}
                            discount={discountAmount}
                            total={total}
                            formatPrice={formatPrice}
                            ctaLabel={
                                selectedItems.length === 0
                                    ? 'Chọn sản phẩm để đặt hàng'
                                    : `Đặt hàng online (${selectedItems.length} SP)`
                            }
                            ctaAction={handleCheckout}
                            ctaDisabled={selectedItems.length === 0}
                            footerContent={
                                <div className="space-y-2 text-xs text-gray-400">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-red-500 flex-shrink-0" />
                                        <span>Giao hàng dự kiến: 25 - 35 phút</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-red-500 flex-shrink-0" />
                                        <span>Thanh toán nhanh mọi phương thức</span>
                                    </div>
                                </div>
                            }
                        >
                            {/* <PromoCodeInput
                                promoCode={promoCode}
                                onPromoChange={setPromoCode}
                                onApply={handleApplyPromo}
                                appliedDiscount={discount}
                            /> */}
                        </OrderSummaryCard>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ShoppingCart;

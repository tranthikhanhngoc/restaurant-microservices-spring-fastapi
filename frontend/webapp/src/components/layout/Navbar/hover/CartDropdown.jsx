import React, { useState, useEffect } from 'react';
import { ShoppingBag, Minus, Plus, Trash2, QrCode, X } from 'lucide-react';
import { useCart } from '../../../../context/CartContext';
import { useDineIn } from '../../../../context/DineInContext';
import { useNavigate } from 'react-router-dom';
import { menuAPI } from '../../../../services/menuAPI';

// ──────────────────────────────────────────────
// Màu sắc tone hồng nhẹ
// ──────────────────────────────────────────────
const pink = {
    bg: '#FFF0F3',
    card: '#FFF7F8',
    border: '#FFD6DF',
    accent: '#F43F6A',
    accentLight: '#FFDDE5',
    text: '#7D1D3F',
    subtext: '#C0637D',
    tag: '#FFE4EC',
    tagText: '#C03060',
    green: '#16a34a',
    greenHover: '#15803d',
    greenLight: '#d1fae5',
};

const formatPrice = (price) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

// ──────────────────────────────────────────────
// Component con: 1 dòng sản phẩm trong giỏ
// ──────────────────────────────────────────────
const CartItem = ({ item, onUpdateQuantity, onRemove, loading }) => (
    <div className="flex items-center gap-3 py-3" style={{ borderBottom: `1px solid ${pink.border}` }}>
        {/* Ảnh */}
        <div
            className="w-14 h-14 rounded-xl overflow-hidden shrink-0 shadow-sm"
            style={{ background: pink.accentLight }}
        >
            {item.image ? (
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center">
                    <ShoppingBag size={20} color={pink.subtext} />
                </div>
            )}
        </div>

        {/* Thông tin */}
        <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate" style={{ color: pink.text }}>
                {item.name}
            </p>
            {item.note && (
                <p className="text-xs truncate mt-0.5" style={{ color: pink.subtext }}>
                    {item.note}
                </p>
            )}
            <p className="text-xs font-semibold mt-0.5" style={{ color: pink.accent }}>
                {formatPrice(item.unitPrice)}
            </p>
        </div>

        {/* Số lượng + xóa */}
        <div className="flex items-center gap-1.5 shrink-0">
            <button
                onClick={() => onRemove(item.menuItemId)}
                disabled={loading}
                className="w-6 h-6 flex items-center justify-center rounded-md transition-all hover:bg-red-50 disabled:opacity-40"
            >
                <Trash2 size={12} color="#ef4444" />
            </button>
            <button
                onClick={() => onUpdateQuantity(item.menuItemId, item.quantity - 1)}
                disabled={loading}
                className="w-7 h-7 flex items-center justify-center rounded-lg border transition-all disabled:opacity-40"
                style={{ borderColor: pink.border, background: pink.bg }}
            >
                <Minus size={12} color={pink.text} />
            </button>
            <span className="w-5 text-center text-sm font-bold" style={{ color: pink.text }}>
                {item.quantity}
            </span>
            <button
                onClick={() => onUpdateQuantity(item.menuItemId, item.quantity + 1)}
                disabled={loading}
                className="w-7 h-7 flex items-center justify-center rounded-lg transition-all disabled:opacity-40"
                style={{ background: pink.accent }}
            >
                <Plus size={12} color="#fff" />
            </button>
        </div>
    </div>
);

// ──────────────────────────────────────────────
// Component chính
// ──────────────────────────────────────────────
const CartDropdown = () => {
    const { items, subtotal, totalItems, updateQuantity, removeItem, loading } = useCart();
    const navigate = useNavigate();
    const { activeDineInTable: dineInTable } = useDineIn();

    const [suggestedItems, setSuggestedItems] = useState([]);
    const [enrichedItems, setEnrichedItems] = useState([]);

    useEffect(() => {
        menuAPI.getAll('TẤT CẢ').then((data) => {
            if (!Array.isArray(data)) return;

            // Tạo map menuItemId → menu data
            const menuMap = new Map();
            data.forEach((d) => menuMap.set(d.id, d));

            // Enrich cart items với dữ liệu thật từ menu
            const merged = items.map((item) => {
                const menu = menuMap.get(item.menuItemId);
                if (!menu) return item;
                return {
                    ...item,
                    name: menu.name || item.name,
                    image: menu.image || item.image,
                    unitPrice: menu.price ?? item.unitPrice,
                };
            });
            setEnrichedItems(merged);

            // Lấy ngẫu nhiên 4 món không có trong giỏ
            const cartIds = new Set(items.map((i) => i.menuItemId));
            const pool = data.filter((d) => !cartIds.has(d.id));
            const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 4);
            setSuggestedItems(shuffled);
        }).catch(() => {
            setEnrichedItems(items);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items]);

    // Dùng enrichedItems nếu có, fallback items gốc
    const displayItems = enrichedItems.length > 0 || items.length === 0 ? enrichedItems : items;

    const numericSubtotal = typeof subtotal === 'number' ? subtotal : parseFloat(subtotal) || 0;
    const discount = 0; // Placeholder — có thể mở rộng sau
    const total = numericSubtotal - discount;

    return (
        <div
            className="w-80 rounded-2xl overflow-hidden shadow-2xl"
            style={{ background: pink.card, border: `1px solid ${pink.border}` }}
        >
            {/* ── Header ── */}
            {/* ── Header ── */}
            <div
                className="px-5 py-4 flex items-center justify-between"
                style={{
                    background: pink.bg,
                    borderBottom: `1px solid ${pink.border}`,
                }}
            >
                {/* Bên trái: Icon + Tiêu đề (có thể center nếu muốn) */}
                <div className="flex items-center gap-3">
                    <div
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ background: pink.accentLight }}
                    >
                        <ShoppingBag size={20} color={pink.accent} strokeWidth={2.5} />
                    </div>

                    <div className="flex items-center gap-2">
                        <span
                            className="font-bold text-base"  // tăng size chữ
                            style={{ color: pink.text }}
                        >
                            Giỏ hàng
                        </span>

                        {totalItems > 0 && (
                            <span
                                className="text-xs font-bold px-2 py-0.5 rounded-full min-w-[1.5rem] text-center"
                                style={{
                                    background: pink.accent,
                                    color: 'white',
                                }}
                            >
                                {totalItems}
                            </span>
                        )}
                    </div>
                </div>

                {/* Bên phải: Trạng thái bàn hoặc nút Quét QR */}
                <div className="flex items-center">
                    {dineInTable ? (
                        <div
                            className="flex items-center gap-2 text-sm font-semibold px-3 py-1.5 rounded-full shadow-sm"
                            style={{
                                background: pink.greenLight,
                                color: pink.green,
                                border: '1px solid #a7f3d0',
                            }}
                        >
                            <span className="font-bold">{dineInTable.tableName}</span>
                        </div>
                    ) : (
                        <button
                            onClick={() => navigate('/scan-table')}
                            className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-full transition-all hover:scale-105 active:scale-95"
                            style={{
                                background: pink.tag,
                                color: pink.tagText,
                                border: `1px solid ${pink.border}`,
                            }}
                        >
                            <QrCode size={18} color={pink.tagText} strokeWidth={2.5} />
                            Quét QR 
                        </button>
                    )}
                </div>
            </div>

            {/* ── Nội dung ── */}
            <div className="px-4 py-2 max-h-[50vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
                {displayItems.length === 0 ? (
                    <div className="text-center py-10 flex flex-col items-center gap-3">
                        <div
                            className="w-14 h-14 rounded-2xl flex items-center justify-center"
                            style={{ background: pink.accentLight }}
                        >
                            <ShoppingBag size={28} color={pink.subtext} />
                        </div>
                        <p className="text-sm font-semibold" style={{ color: pink.text }}>
                            Giỏ hàng đang trống
                        </p>
                        <p className="text-xs" style={{ color: pink.subtext }}>
                            Hãy thêm món ăn yêu thích nhé!
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Danh sách item */}
                        {displayItems.map((item) => (
                            <CartItem
                                key={item.menuItemId}
                                item={item}
                                onUpdateQuantity={updateQuantity}
                                onRemove={removeItem}
                                loading={loading}
                            />
                        ))}

                        {/* Gợi ý cho bạn */}
                        {suggestedItems.length > 0 && (
                            <div className="pt-3 pb-1">
                                <p className="text-xs font-bold mb-2" style={{ color: pink.subtext }}>
                                    GỢI Ý CHO BẠN
                                </p>
                                <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                                    {suggestedItems.map((s) => (
                                        <div
                                            key={s.id}
                                            className="shrink-0 w-20 flex flex-col items-center gap-1 cursor-pointer group"
                                            onClick={() => navigate('/menu')}
                                        >
                                            <div
                                                className="w-16 h-16 rounded-xl overflow-hidden shadow-sm"
                                                style={{ background: pink.accentLight }}
                                            >
                                                {s.image ? (
                                                    <img
                                                        src={s.image}
                                                        alt={s.name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <ShoppingBag size={16} color={pink.subtext} />
                                                    </div>
                                                )}
                                            </div>
                                            <p
                                                className="text-[10px] font-semibold text-center line-clamp-2 leading-tight"
                                                style={{ color: pink.tagText }}
                                            >
                                                {s.price
                                                    ? `+${new Intl.NumberFormat('vi-VN').format(s.price)}đ`
                                                    : s.name}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* ── Footer tổng tiền + nút ── */}
            {displayItems.length > 0 && (
                <div
                    className="px-4 py-3"
                    style={{ borderTop: `1px solid ${pink.border}`, background: pink.bg }}
                >
                    {/* Summary rows */}
                    <div className="space-y-1.5 mb-3">
                        <div className="flex justify-between text-xs">
                            <span style={{ color: pink.subtext }}>Tạm tính</span>
                            <span className="font-semibold" style={{ color: pink.text }}>
                                {formatPrice(numericSubtotal)}
                            </span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span style={{ color: pink.subtext }}>Giảm giá</span>
                            <span className="font-semibold" style={{ color: pink.green }}>
                                -{formatPrice(discount)}
                            </span>
                        </div>
                        <div
                            className="flex justify-between text-sm font-bold pt-1.5"
                            style={{ borderTop: `1px dashed ${pink.border}` }}
                        >
                            <span style={{ color: pink.text }}>Tổng cộng</span>
                            <span style={{ color: pink.accent }}>{formatPrice(total)}</span>
                        </div>
                    </div>

                    {/* Nút thanh toán */}
                    <button
                        onClick={() => navigate('/cart')}
                        className="w-full py-3 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90 shadow-md"
                        style={{ background: pink.green }}
                    >
                        Thanh toán ngay →
                    </button>

                    {/* Xem thực đơn */}
                    <button
                        onClick={() => navigate('/menu')}
                        className="w-full mt-2 py-1.5 text-xs font-semibold text-center transition-all hover:opacity-80"
                        style={{ color: pink.subtext }}
                    >
                        Xem thực đơn
                    </button>

                    <p className="text-center text-[10px] mt-1" style={{ color: '#d4a0b0' }}>
                        GIẢM PHẦN GIAO HÀNG PHÍ CHO ĐƠN TỪ ĐƠN
                    </p>
                </div>
            )}

            {/* Footer khi giỏ trống */}
            {displayItems.length === 0 && (
                <div
                    className="px-4 py-3"
                    style={{ borderTop: `1px solid ${pink.border}`, background: pink.bg }}
                >
                    <button
                        onClick={() => navigate('/menu')}
                        className="w-full py-3 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90"
                        style={{ background: pink.accent }}
                    >
                        Xem thực đơn
                    </button>
                </div>
            )}
        </div>
    );
};

export default CartDropdown;
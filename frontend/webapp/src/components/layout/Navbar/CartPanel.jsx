// // src/components/layout/Navbar/CartPanel.jsx
// import React, { useState, useEffect } from 'react';
// import { motion, AnimatePresence } from 'framer-motion';
// import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, QrCode, Wifi } from 'lucide-react';
// import { useCart } from '../../../context/CartContext';
// import { useDineIn } from '../../../context/DineInContext';
// import { useNavigate } from 'react-router-dom';
// import { menuAPI } from '../../../services/menuAPI';

// // ─────────────────────────────────
// // Design tokens — tone hồng dịu
// // ─────────────────────────────────
// const P = {
//     bg: '#FFF5F7',           // nền scroll area
//     card: '#FFFFFF',          // nền panel
//     header: '#FFE4EC',        // nền header + footer
//     border: '#FFD0DD',        // border chính
//     accent: '#E8306A',        // màu chính — hồng đậm
//     accentAlt: '#F472B6',     // hồng nhạt hơn
//     accentLight: '#FFE4EC',   // nền highlight nhẹ
//     accentMid: '#FBBDD4',     // hover/badge
//     text: '#6B1533',          // chữ đậm
//     sub: '#B05070',           // chữ thứ cấp
//     trash: '#E8306A',         // icon xóa — dùng cùng accent
//     dashed: '#FFBDD0',        // dashed border
//     cta: 'linear-gradient(135deg,#F43F6A 0%,#E11D48 100%)', // gradient nút CTA
//     badge: '#FFE4EC',         // badge bàn bg
//     badgeText: '#C02055',     // badge bàn text
//     badgeBorder: '#FBBDD4',   // badge bàn border
// };

// const formatPrice = (price) =>
//     new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

// // ─────────────────────────────────
// // Component: 1 sản phẩm trong giỏ
// // ─────────────────────────────────
// const CartItemRow = ({ item, onUpdate, onRemove, loading }) => (
//     <motion.div
//         layout
//         initial={{ opacity: 0, x: 20 }}
//         animate={{ opacity: 1, x: 0 }}
//         exit={{ opacity: 0, x: -20 }}
//         transition={{ duration: 0.2 }}
//         className="flex items-center gap-3 py-3"
//         style={{ borderBottom: `1px solid ${P.border}` }}
//     >
//         {/* Ảnh sản phẩm */}
//         <div
//             className="w-14 h-14 rounded-xl overflow-hidden shrink-0 shadow-sm"
//             style={{ background: P.accentLight }}
//         >
//             {item.image ? (
//                 <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
//             ) : (
//                 <div className="w-full h-full flex items-center justify-center">
//                     <ShoppingBag size={20} color={P.sub} />
//                 </div>
//             )}
//         </div>

//         {/* Thông tin */}
//         <div className="flex-1 min-w-0">
//             <p className="text-sm font-bold truncate leading-tight" style={{ color: P.text }}>
//                 {item.name}
//             </p>
//             {item.note && (
//                 <p className="text-xs truncate mt-0.5" style={{ color: P.sub }}>
//                     {item.note}
//                 </p>
//             )}
//             <p className="text-xs font-bold mt-1" style={{ color: P.accent }}>
//                 {formatPrice(item.unitPrice)}
//             </p>
//         </div>

//         {/* Điều chỉnh số lượng */}
//         <div className="flex items-center gap-1 shrink-0">
//             <button
//                 onClick={() => onRemove(item.menuItemId)}
//                 disabled={loading}
//                 className="w-6 h-6 flex items-center justify-center rounded-lg transition disabled:opacity-40"
//                 style={{ color: P.trash }}
//                 title="Xóa"
//             >
//                 <Trash2 size={12} color={P.trash} />
//             </button>
//             <button
//                 onClick={() => onUpdate(item.menuItemId, item.quantity - 1)}
//                 disabled={loading}
//                 className="w-7 h-7 flex items-center justify-center rounded-lg border transition disabled:opacity-40 hover:opacity-80"
//                 style={{ borderColor: P.border, background: P.bg }}
//             >
//                 <Minus size={12} color={P.text} />
//             </button>
//             <span className="w-5 text-center text-sm font-black" style={{ color: P.text }}>
//                 {item.quantity}
//             </span>
//             <button
//                 onClick={() => onUpdate(item.menuItemId, item.quantity + 1)}
//                 disabled={loading}
//                 className="w-7 h-7 flex items-center justify-center rounded-lg transition disabled:opacity-40 hover:opacity-80"
//                 style={{ background: P.accent }}
//             >
//                 <Plus size={12} color="#fff" />
//             </button>
//         </div>
//     </motion.div>
// );

// // ─────────────────────────────────
// // Component chính
// // ─────────────────────────────────
// const CartPanel = ({ isOpen, onClose }) => {
//     const { items, subtotal, totalItems, updateQuantity, removeItem, loading } = useCart();
//     const navigate = useNavigate();
//     const { activeDineInTable: dineInTable } = useDineIn();

//     const [suggested, setSuggested] = useState([]);
//     const [enrichedItems, setEnrichedItems] = useState([]);

//     // Khi mở panel: lấy danh sách menu thật → enrich cart items + gợi ý
//     useEffect(() => {
//         if (!isOpen) return;

//         menuAPI.getAll('TẤT CẢ').then((data) => {
//             if (!Array.isArray(data)) return;

//             // Tạo map menuItemId → menu data
//             const menuMap = new Map();
//             data.forEach((d) => menuMap.set(d.id, d));

//             // Enrich cart items với dữ liệu thật từ menu
//             const merged = items.map((item) => {
//                 const menu = menuMap.get(item.menuItemId);
//                 if (!menu) return item;
//                 return {
//                     ...item,
//                     name: menu.name || item.name,
//                     image: menu.image || item.image,
//                     unitPrice: menu.price ?? item.unitPrice,
//                 };
//             });
//             setEnrichedItems(merged);

//             // Gợi ý món ăn (không trùng giỏ)
//             const cartIds = new Set(items.map((i) => i.menuItemId));
//             const pool = data.filter((d) => !cartIds.has(d.id));
//             const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 4);
//             setSuggested(shuffled);
//         }).catch(() => {
//             setEnrichedItems(items);
//         });
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [isOpen, items]);

//     // Dùng enrichedItems nếu có, fallback items gốc
//     const displayItems = enrichedItems.length > 0 || items.length === 0 ? enrichedItems : items;

//     const numericSubtotal = typeof subtotal === 'number' ? subtotal : parseFloat(subtotal) || 0;
//     const serviceFee = 0; // Bỏ phí phụ trong panel này — tổng gọn như ảnh
//     const total = numericSubtotal - serviceFee;

//     const handleGoToCart = () => { onClose(); navigate('/cart'); };

//     return (
//         <AnimatePresence>
//             {isOpen && (
//                 <>
//                     {/* Overlay */}
//                     <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 0.4 }}
//                         exit={{ opacity: 0 }}
//                         onClick={onClose}
//                         className="fixed inset-0 bg-black z-[100]"
//                     />

//                     {/* Panel */}
//                     <motion.div
//                         initial={{ x: '100%' }}
//                         animate={{ x: 0 }}
//                         exit={{ x: '100%' }}
//                         transition={{ type: 'spring', damping: 28, stiffness: 220 }}
//                         className="fixed top-0 right-0 w-full max-w-md h-full z-[110] shadow-2xl flex flex-col"
//                         style={{ background: P.card }}
//                     >
//                         {/* ── Header ── */}
//                         <div
//                             className="flex items-center justify-between px-5 py-4"
//                             style={{
//                                 background: P.header,
//                                 borderTop: `3px solid ${P.border}`,
//                                 borderBottom: `1px solid ${P.border}`,
//                             }}
//                         >
//                             {/* Trái: icon giỏ + tiêu đề */}
//                             <div className="flex items-center gap-3">
//                                 {/* Icon giỏ hàng dạng outline — dùng SVG basket */}
//                                 <ShoppingBag size={26} color={P.accent} strokeWidth={2} />
//                                 <h2 className="text-xl font-black" style={{ color: P.text }}>
//                                     Giỏ hàng
//                                 </h2>
//                             </div>

//                             {/* Phải: nút QR + nút X (vuông bo tròn) */}
//                             <div className="flex items-center gap-2">
//                                 {/* Nút QR */}
//                                 <button
//                                     onClick={() => { onClose(); navigate('/scan-table'); }}
//                                     title={dineInTable ? dineInTable.tableName : 'Quét QR bàn'}
//                                     className="w-10 h-10 flex items-center justify-center rounded-xl transition hover:opacity-75 active:scale-95"
//                                     style={{ background: P.accentLight, border: `1px solid ${P.accentMid}` }}
//                                 >
//                                     <QrCode size={20} color={P.accent} strokeWidth={2.5} />
//                                 </button>

//                                 {/* Nút đóng X */}
//                                 <button
//                                     onClick={onClose}
//                                     className="w-10 h-10 flex items-center justify-center rounded-xl transition hover:opacity-75 active:scale-95"
//                                     style={{ background: P.accentLight, border: `1px solid ${P.accentMid}` }}
//                                 >
//                                     <X size={20} color={P.accent} strokeWidth={2.5} />
//                                 </button>
//                             </div>
//                         </div>

//                         {/* ── Danh sách sản phẩm ── */}
//                         <div
//                             className="flex-1 overflow-y-auto px-5"
//                             style={{ background: P.bg, scrollbarWidth: 'thin' }}
//                         >
//                             {displayItems.length === 0 ? (
//                                 <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-16">
//                                     <div
//                                         className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-inner"
//                                         style={{ background: P.accentLight }}
//                                     >
//                                         <ShoppingBag size={36} color={P.sub} />
//                                     </div>
//                                     <div>
//                                         <p className="font-bold text-base" style={{ color: P.text }}>
//                                             Giỏ hàng trống
//                                         </p>
//                                         <p className="text-sm mt-1" style={{ color: P.sub }}>
//                                             Hãy thêm món ăn yêu thích!
//                                         </p>
//                                     </div>
//                                     <button
//                                         onClick={() => { onClose(); navigate('/menu'); }}
//                                         className="px-6 py-2.5 rounded-xl text-white text-sm font-bold transition hover:opacity-90 shadow"
//                                         style={{ background: P.accent }}
//                                     >
//                                         Xem thực đơn
//                                     </button>
//                                 </div>
//                             ) : (
//                                 <>
//                                     {/* Items */}
//                                     <AnimatePresence>
//                                         {displayItems.map((item) => (
//                                             <CartItemRow
//                                                 key={item.menuItemId}
//                                                 item={item}
//                                                 onUpdate={updateQuantity}
//                                                 onRemove={removeItem}
//                                                 loading={loading}
//                                             />
//                                         ))}
//                                     </AnimatePresence>

//                                     {/* Gợi ý cho bạn */}
//                                     {suggested.length > 0 && (
//                                         <div className="pt-4 pb-3">
//                                             <p
//                                                 className="text-[10px] font-black tracking-widest uppercase mb-3"
//                                                 style={{ color: P.sub }}
//                                             >
//                                                 Gợi ý cho bạn
//                                             </p>
//                                             <div
//                                                 className="flex gap-2.5 overflow-x-auto pb-1"
//                                                 style={{ scrollbarWidth: 'none' }}
//                                             >
//                                                 {suggested.map((s) => (
//                                                     <button
//                                                         key={s.id}
//                                                         className="shrink-0 flex flex-col items-center gap-1 group text-left"
//                                                         style={{ width: 72 }}
//                                                         onClick={() => { onClose(); navigate('/menu'); }}
//                                                     >
//                                                         <div
//                                                             className="w-16 h-16 rounded-xl overflow-hidden shadow-sm"
//                                                             style={{ background: P.accentLight }}
//                                                         >
//                                                             {s.image ? (
//                                                                 <img
//                                                                     src={s.image}
//                                                                     alt={s.name}
//                                                                     className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
//                                                                 />
//                                                             ) : (
//                                                                 <div className="w-full h-full flex items-center justify-center">
//                                                                     <ShoppingBag size={18} color={P.sub} />
//                                                                 </div>
//                                                             )}
//                                                         </div>
//                                                         <p
//                                                             className="text-[10px] font-semibold text-center line-clamp-2 leading-tight w-full"
//                                                             style={{ color: P.tagText }}
//                                                         >
//                                                             {s.price
//                                                                 ? `+${new Intl.NumberFormat('vi-VN').format(s.price)}đ`
//                                                                 : s.name}
//                                                         </p>
//                                                     </button>
//                                                 ))}
//                                             </div>
//                                         </div>
//                                     )}
//                                 </>
//                             )}
//                         </div>

//                         {/* ── Footer tổng tiền ── */}
//                         {displayItems.length > 0 && (
//                             <div
//                                 className="px-5 pt-4 pb-5 flex flex-col gap-2"
//                                 style={{ borderTop: `1px solid ${P.border}`, background: P.card }}
//                             >
//                                 {/* Summary */}
//                                 <div className="space-y-1.5">
//                                     <div className="flex justify-between text-sm">
//                                         <span style={{ color: P.sub }}>Tạm tính</span>
//                                         <span className="font-bold" style={{ color: P.text }}>
//                                             {formatPrice(numericSubtotal)}
//                                         </span>
//                                     </div>
//                                     <div className="flex justify-between text-sm">
//                                         <span style={{ color: P.sub }}>Giảm giá</span>
//                                         <span className="font-bold" style={{ color: P.accentAlt }}>
//                                             -{formatPrice(serviceFee)}
//                                         </span>
//                                     </div>
//                                     <div
//                                         className="flex justify-between items-center pt-2"
//                                         style={{ borderTop: `1px dashed ${P.dashed}` }}
//                                     >
//                                         <span className="font-bold text-sm" style={{ color: P.text }}>
//                                             Tổng cộng
//                                         </span>
//                                         <span className="text-xl font-black" style={{ color: P.accent }}>
//                                             {formatPrice(total)}
//                                         </span>
//                                     </div>
//                                 </div>

//                                 {/* CTA */}
//                                 <motion.button
//                                     whileHover={{ scale: 1.02 }}
//                                     whileTap={{ scale: 0.97 }}
//                                     onClick={handleGoToCart}
//                                     disabled={loading}
//                                     className="w-full py-3.5 rounded-xl text-white text-sm font-black uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-pink-200 transition disabled:opacity-50 mt-1"
//                                     style={{ background: P.cta }}
//                                 >
//                                     Xem giỏ hàng <ArrowRight size={16} />
//                                 </motion.button>

//                                 {/* Xem thực đơn */}
//                                 <button
//                                     onClick={() => { onClose(); navigate('/menu'); }}
//                                     className="w-full py-2 text-sm font-semibold text-center transition hover:opacity-70"
//                                     style={{ color: P.sub }}
//                                 >
//                                     Xem thực đơn
//                                 </button>

//                                 <p
//                                     className="text-center text-[10px] opacity-60"
//                                     style={{ color: P.sub }}
//                                 >
//                                     GIẢM PHẦN GIAO HÀNG PHÍ CHO ĐƠN TỪ ĐƠN
//                                 </p>
//                             </div>
//                         )}
//                     </motion.div>
//                 </>
//             )}
//         </AnimatePresence >
//     );
// };

// export default CartPanel;
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, QrCode } from 'lucide-react';
import { useCart } from '../../../context/CartContext';
import { useDineIn } from '../../../context/DineInContext';
import { useNavigate } from 'react-router-dom';
import { menuAPI } from '../../../services/menuAPI';

// ─────────────────────────────────
// Design tokens — Tone hồng mềm mại, pastel
// ─────────────────────────────────
const P = {
    bg: '#FFF8FA',           // nền scroll area — dịu hơn
    card: '#FFFFFF',         // nền panel
    header: '#FFF0F5',       // header + footer mềm mại
    border: '#FFE4ED',       // border rất nhạt
    accent: '#E91E63',       // hồng chính dịu (đã giảm độ chói)
    accentSoft: '#F06292',   // hồng nhạt cho hover
    accentLight: '#FFF0F5',  // nền highlight cực mềm
    accentMid: '#F8C1D9',    // hover nhẹ
    text: '#5F1A3F',         // chữ chính
    sub: '#A45A7A',          // chữ phụ
    trash: '#E91E63',
    dashed: '#FAD0E4',
    cta: 'linear-gradient(135deg, #EC4899 0%, #DB2777 100%)', // gradient mềm hơn
    shadow: '0 10px 30px -10px rgba(233, 30, 99, 0.12)',     // shadow hồng nhẹ
    shadowSm: '0 4px 15px -4px rgba(233, 30, 99, 0.08)',
};

const formatPrice = (price) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

// ─────────────────────────────────
// CartItemRow — Mềm mại hơn
// ─────────────────────────────────
const CartItemRow = ({ item, onUpdate, onRemove, loading }) => (
    <motion.div
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="flex items-center gap-4 py-4 group"
        style={{ 
            borderBottom: `1px solid ${P.border}`,
        }}
    >
        {/* Ảnh */}
        <div
            className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 shadow-sm"
            style={{ background: P.accentLight, boxShadow: P.shadowSm }}
        >
            {item.image ? (
                <img 
                    src={item.image} 
                    alt={item.name} 
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                />
            ) : (
                <div className="w-full h-full flex items-center justify-center">
                    <ShoppingBag size={24} color={P.sub} />
                </div>
            )}
        </div>

        {/* Thông tin */}
        <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold leading-tight truncate" style={{ color: P.text }}>
                {item.name}
            </p>
            {item.note && (
                <p className="text-xs mt-1 truncate" style={{ color: P.sub }}>
                    {item.note}
                </p>
            )}
            <p className="text-sm font-bold mt-1" style={{ color: P.accent }}>
                {formatPrice(item.unitPrice)}
            </p>
        </div>

        {/* Quantity + Remove */}
        <div className="flex items-center gap-1 shrink-0">
            <button
                onClick={() => onRemove(item.menuItemId)}
                disabled={loading}
                className="w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:bg-red-50 active:scale-90"
                style={{ color: P.trash }}
                title="Xóa"
            >
                <Trash2 size={16} />
            </button>

            <button
                onClick={() => onUpdate(item.menuItemId, item.quantity - 1)}
                disabled={loading}
                className="w-9 h-9 flex items-center justify-center rounded-2xl border transition-all hover:bg-white active:scale-95"
                style={{ borderColor: P.border }}
            >
                <Minus size={14} color={P.text} />
            </button>

            <span className="w-6 text-center font-bold text-[15px]" style={{ color: P.text }}>
                {item.quantity}
            </span>

            <button
                onClick={() => onUpdate(item.menuItemId, item.quantity + 1)}
                disabled={loading}
                className="w-9 h-9 flex items-center justify-center rounded-2xl text-white transition-all hover:brightness-110 active:scale-95"
                style={{ background: P.accent }}
            >
                <Plus size={14} />
            </button>
        </div>
    </motion.div>
);

// ─────────────────────────────────
// Component chính
// ─────────────────────────────────
const CartPanel = ({ isOpen, onClose }) => {
    const { items, subtotal, totalItems, updateQuantity, removeItem, loading } = useCart();
    const navigate = useNavigate();
    const { activeDineInTable: dineInTable } = useDineIn();

    const [suggested, setSuggested] = useState([]);
    const [enrichedItems, setEnrichedItems] = useState([]);

    useEffect(() => {
        if (!isOpen) return;

        menuAPI.getAll('TẤT CẢ').then((data) => {
            if (!Array.isArray(data)) return;

            const menuMap = new Map(data.map(d => [d.id, d]));

            const merged = items.map((item) => {
                const menu = menuMap.get(item.menuItemId);
                if (!menu) return item;
                return { ...item, name: menu.name, image: menu.image, unitPrice: menu.price ?? item.unitPrice };
            });
            setEnrichedItems(merged);

            const cartIds = new Set(items.map(i => i.menuItemId));
            const pool = data.filter(d => !cartIds.has(d.id));
            setSuggested(pool.sort(() => Math.random() - 0.5).slice(0, 4));
        }).catch(() => setEnrichedItems(items));
    }, [isOpen, items]);

    const displayItems = enrichedItems.length > 0 || items.length === 0 ? enrichedItems : items;

    const numericSubtotal = typeof subtotal === 'number' ? subtotal : parseFloat(subtotal) || 0;
    const total = numericSubtotal;

    const handleGoToCart = () => { onClose(); navigate('/cart'); };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Overlay mềm hơn */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.35 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black z-[100]"
                    />

                    {/* Panel */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 30, stiffness: 200 }}
                        className="fixed top-0 right-0 w-full max-w-md h-full z-[110] shadow-2xl flex flex-col overflow-hidden"
                        style={{ 
                            background: P.card,
                            boxShadow: '0 0 40px -10px rgba(0,0,0,0.15)'
                        }}
                    >
                        {/* Header */}
                        <div
                            className="flex items-center justify-between px-6 py-5"
                            style={{
                                background: P.header,
                                borderBottom: `1px solid ${P.border}`,
                            }}
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center shadow-sm">
                                    <ShoppingBag size={26} color={P.accent} strokeWidth={2.25} />
                                </div>
                                <h2 className="text-2xl font-bold" style={{ color: P.text }}>
                                    Giỏ hàng
                                </h2>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => { onClose(); navigate('/scan-table'); }}
                                    className="w-11 h-11 rounded-2xl flex items-center justify-center transition-all hover:bg-white active:scale-95"
                                    style={{ background: P.accentLight, border: `1px solid ${P.border}` }}
                                >
                                    <QrCode size={22} color={P.accent} strokeWidth={2.5} />
                                </button>

                                <button
                                    onClick={onClose}
                                    className="w-11 h-11 rounded-2xl flex items-center justify-center transition-all hover:bg-white active:scale-95"
                                    style={{ background: P.accentLight, border: `1px solid ${P.border}` }}
                                >
                                    <X size={22} color={P.accent} strokeWidth={2.5} />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div
                            className="flex-1 overflow-y-auto px-6 py-2"
                            style={{ background: P.bg }}
                        >
                            {displayItems.length === 0 ? (
                                // Empty state mềm mại
                                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                                    <div className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6" 
                                         style={{ background: P.accentLight }}>
                                        <ShoppingBag size={48} color={P.sub} />
                                    </div>
                                    <p className="text-xl font-semibold" style={{ color: P.text }}>Giỏ hàng trống</p>
                                    <p className="text-sm mt-2 max-w-[200px]" style={{ color: P.sub }}>
                                        Thêm món ngon vào giỏ để bắt đầu nhé!
                                    </p>
                                    <button
                                        onClick={() => { onClose(); navigate('/menu'); }}
                                        className="mt-8 px-8 py-3 rounded-2xl text-white font-semibold shadow-md"
                                        style={{ background: P.accent }}
                                    >
                                        Khám phá thực đơn
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <AnimatePresence>
                                        {displayItems.map((item) => (
                                            <CartItemRow
                                                key={item.menuItemId}
                                                item={item}
                                                onUpdate={updateQuantity}
                                                onRemove={removeItem}
                                                loading={loading}
                                            />
                                        ))}
                                    </AnimatePresence>

                                    {/* Gợi ý */}
                                    {suggested.length > 0 && (
                                        <div className="pt-6 pb-4">
                                            <p className="uppercase text-xs font-bold tracking-widest mb-4" style={{ color: P.sub }}>
                                                Gợi ý cho bạn
                                            </p>
                                            <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
                                                {suggested.map((s) => (
                                                    <button
                                                        key={s.id}
                                                        onClick={() => { onClose(); navigate('/menu'); }}
                                                        className="shrink-0 flex flex-col items-center gap-2 w-[78px] group"
                                                    >
                                                        <div className="w-[70px] h-[70px] rounded-2xl overflow-hidden shadow-sm transition-all group-hover:shadow-md"
                                                            style={{ background: P.accentLight }}>
                                                            {s.image ? (
                                                                <img src={s.image} alt={s.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center">
                                                                    <ShoppingBag size={26} color={P.sub} />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <p className="text-xs font-medium text-center leading-tight line-clamp-2" style={{ color: P.text }}>
                                                            {s.name}
                                                        </p>
                                                        {s.price && (
                                                            <p className="text-[10px] font-bold" style={{ color: P.accent }}>
                                                                +{new Intl.NumberFormat('vi-VN').format(s.price)}đ
                                                            </p>
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Footer */}
                        {displayItems.length > 0 && (
                            <div className="px-6 py-6" style={{ background: P.card, borderTop: `1px solid ${P.border}` }}>
                                <div className="space-y-2 mb-6">
                                    <div className="flex justify-between text-[15px]" style={{ color: P.sub }}>
                                        <span>Tạm tính</span>
                                        <span className="font-semibold" style={{ color: P.text }}>{formatPrice(numericSubtotal)}</span>
                                    </div>
                                    {/* <div className="flex justify-between text-[15px]" style={{ color: P.sub }}>
                                        <span>Giảm giá</span>
                                        <span className="font-semibold text-emerald-600">-0đ</span>
                                    </div> */}

                                    <div className="flex justify-between pt-3 border-t" style={{ borderColor: P.dashed }}>
                                        <span className="font-bold text-base" style={{ color: P.text }}>Tổng cộng</span>
                                        <span className="text-2xl font-bold" style={{ color: P.accent }}>
                                            {formatPrice(total)}
                                        </span>
                                    </div>
                                </div>

                                <motion.button
                                    whileHover={{ scale: 1.015 }}
                                    whileTap={{ scale: 0.985 }}
                                    onClick={handleGoToCart}
                                    disabled={loading}
                                    className="w-full py-4 rounded-2xl text-white font-bold text-base shadow-lg flex items-center justify-center gap-2 transition-all"
                                    style={{ background: P.cta, boxShadow: P.shadow }}
                                >
                                    Xem giỏ hàng đầy đủ
                                    <ArrowRight size={18} />
                                </motion.button>

                                <button
                                    onClick={() => { onClose(); navigate('/menu'); }}
                                    className="w-full mt-4 py-3 text-sm font-medium transition hover:text-pink-600"
                                    style={{ color: P.sub }}
                                >
                                    Tiếp tục chọn món
                                </button>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default CartPanel;
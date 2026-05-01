import React from 'react';
import { Trash2 } from 'lucide-react';

const CartItemRow = ({
    item,
    onUpdateQuantity,
    onRemove,
    formatPrice,
    disabled = false,
    selected = true,
    onToggleSelect,
    loadingItem = false,
}) => {
    return (
        <div className={`flex flex-wrap items-center gap-y-4 py-5 border-b border-gray-100 last:border-b-0 group hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors ${!selected ? 'opacity-60' : ''}`}>
            {/* Row 1: Checkbox, Image, Info */}
            <div className="flex items-center gap-4 w-full">
                <div className="flex-shrink-0">
                    <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => onToggleSelect && onToggleSelect(item.menuItemId)}
                        className="w-5 h-5 rounded-md border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer accent-red-600"
                        aria-label={`Chọn ${item.name}`}
                    />
                </div>

                <div className="flex-shrink-0">
                    {item.image ? (
                        <img
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover shadow-sm"
                            onError={(e) => (e.target.src = 'https://placehold.co/80x80?text=🍽️')}
                        />
                    ) : (
                        <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-2xl">
                            🍽️
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800 text-sm leading-tight">{item.name}</h3>
                    {item.description && (
                        <p className="text-xs text-gray-400 mt-0.5 truncate">{item.description}</p>
                    )}
                    <p className="text-red-600 font-bold text-sm mt-1">
                        {formatPrice(item.unitPrice)}
                    </p>
                </div>
            </div>

            {/* Row 2: Quantity, Subtotal, Remove */}
            <div className="flex items-center justify-between w-full pl-[calc(20px+1rem+64px+1rem)]">
                <div className="flex items-center border border-gray-200 rounded-full overflow-hidden">
                    <button
                        onClick={() => onUpdateQuantity(item.menuItemId, item.quantity - 1)}
                        disabled={disabled || loadingItem}
                        className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Giảm số lượng"
                    >
                        {loadingItem ? (
                            <span className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin inline-block" />
                        ) : '−'}
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-gray-800">{item.quantity}</span>
                    <button
                        onClick={() => onUpdateQuantity(item.menuItemId, item.quantity + 1)}
                        disabled={disabled || loadingItem}
                        className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Tăng số lượng"
                    >
                        {loadingItem ? (
                            <span className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin inline-block" />
                        ) : '+'}
                    </button>
                </div>

                <div className="flex items-center gap-4">
                    <span className="font-bold text-gray-800 text-sm">
                        {formatPrice(item.subtotal || item.unitPrice * item.quantity)}
                    </span>
                    <button
                        onClick={() => onRemove(item.menuItemId)}
                        disabled={disabled || loadingItem}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full disabled:opacity-40"
                        aria-label="Xóa món"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CartItemRow;

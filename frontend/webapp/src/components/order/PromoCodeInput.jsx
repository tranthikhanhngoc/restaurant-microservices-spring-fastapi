import React from 'react';

const PromoCodeInput = ({ promoCode, onPromoChange, onApply, appliedDiscount = 0, loading = false }) => {
    return (
        <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                Promo Code
            </label>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => onPromoChange(e.target.value.toUpperCase())}
                    placeholder="FLAVOR10"
                    className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all font-mono tracking-wider"
                    disabled={loading}
                />
                <button
                    onClick={onApply}
                    disabled={!promoCode || loading}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                    {loading ? '...' : 'Apply'}
                </button>
            </div>
            {appliedDiscount > 0 && (
                <p className="text-xs text-red-600 mt-1.5 font-medium">
                    ✓ Promo applied! You save {appliedDiscount}%
                </p>
            )}
        </div>
    );
};

export default PromoCodeInput;

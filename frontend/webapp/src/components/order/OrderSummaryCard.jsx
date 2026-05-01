import React from 'react';
import { ArrowRight } from 'lucide-react';

const OrderSummaryCard = ({
    subtotal = 0,
    deliveryFee = 0,
    taxes = 0,
    discount = 0,
    total = 0,
    formatPrice,
    ctaLabel = 'Proceed to Checkout',
    ctaAction,
    ctaDisabled = false,
    ctaLoading = false,
    children,
    footerContent,
}) => {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h2 className="text-lg font-bold text-gray-800 mb-5">Tóm tắt đơn hàng</h2>

            <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                    <span className="text-gray-500">Tạm tính</span>
                    <span className="font-semibold text-gray-800">{formatPrice(subtotal)}</span>
                </div>
                {deliveryFee > 0 && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">Phí giao hàng</span>
                        <span className="font-semibold text-gray-800">{formatPrice(deliveryFee)}</span>
                    </div>
                )}
                {taxes > 0 && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">Thuế VAT (10%)</span>
                        <span className="font-semibold text-gray-800">{formatPrice(taxes)}</span>
                    </div>
                )}
                {discount > 0 && (
                    <div className="flex justify-between text-red-600">
                        <span>Giảm giá</span>
                        <span className="font-semibold">-{formatPrice(discount)}</span>
                    </div>
                )}
            </div>

            {/* Promo code slot and extra children */}
            {children && <div className="mt-4 pt-4 border-t border-gray-100">{children}</div>}

            {/* Total */}
            <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-900 text-base">Tổng cộng</span>
                    <span className="text-2xl font-black text-red-600">{formatPrice(total)}</span>
                </div>
            </div>

            {/* CTA Button */}
            <button
                onClick={ctaAction}
                disabled={ctaDisabled || ctaLoading}
                className="w-full mt-5 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center justify-center gap-2"
            >
                {ctaLoading ? (
                    <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                        Processing...
                    </>
                ) : (
                    <>
                        {ctaLabel}
                        <ArrowRight className="w-4 h-4" />
                    </>
                )}
            </button>

            {/* Footer content (delivery estimate, trust badges, etc.) */}
            {footerContent && <div className="mt-4">{footerContent}</div>}
        </div>
    );
};

export default OrderSummaryCard;

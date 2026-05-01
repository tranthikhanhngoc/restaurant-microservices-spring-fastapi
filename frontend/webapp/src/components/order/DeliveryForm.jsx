import React from 'react';

const DeliveryForm = ({ deliveryInfo, onChange }) => {
    const handleChange = (field) => (e) => {
        onChange({ ...deliveryInfo, [field]: e.target.value });
    };

    const inputClass =
        'w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-sm bg-white';

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2">
                <span className="w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-sm font-black">
                    1
                </span>
                Delivery Information
            </h2>
            <p className="text-gray-400 text-xs mb-5 ml-10">
                Please provide your delivery details to complete the order.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="text-sm font-semibold text-gray-700 mb-1.5 block">
                        Full Name <span className="text-red-400">*</span>
                    </label>
                    <input
                        type="text"
                        value={deliveryInfo.recipientName}
                        onChange={handleChange('recipientName')}
                        className={inputClass}
                        placeholder="e.g. Alex Johnson"
                    />
                </div>
                <div>
                    <label className="text-sm font-semibold text-gray-700 mb-1.5 block">
                        Phone Number <span className="text-red-400">*</span>
                    </label>
                    <div className="flex gap-2">
                        <span className="flex items-center px-3 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500 whitespace-nowrap">
                            +84
                        </span>
                        <input
                            type="tel"
                            value={deliveryInfo.phoneNumber}
                            onChange={handleChange('phoneNumber')}
                            className={inputClass}
                            placeholder="000 000 000"
                        />
                    </div>
                </div>
                <div className="md:col-span-2">
                    <label className="text-sm font-semibold text-gray-700 mb-1.5 block">
                        Delivery Address <span className="text-red-400">*</span>
                    </label>
                    <input
                        type="text"
                        value={deliveryInfo.street}
                        onChange={handleChange('street')}
                        className={inputClass}
                        placeholder="Street name, District, City"
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="text-sm font-semibold text-gray-700 mb-1.5 block">
                        Order Notes <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                        value={deliveryInfo.note || ''}
                        onChange={handleChange('note')}
                        className={`${inputClass} resize-none`}
                        rows={2}
                        placeholder="Specific instructions for delivery"
                    />
                </div>
            </div>
        </div>
    );
};

export default DeliveryForm;

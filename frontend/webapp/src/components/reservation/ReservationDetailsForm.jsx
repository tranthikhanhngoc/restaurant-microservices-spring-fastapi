import React from 'react';
import { Calendar, Clock, Users, MapPin } from 'lucide-react';

const ReservationDetailsForm = ({ formData, updateForm, handleCheckAvailability, loading, areas }) => {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-3 bg-gray-50/50">
                <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-xs font-black shrink-0 shadow-sm">1</span>
                <h3 className="font-serif font-black text-gray-900 text-lg tracking-tight">Thời gian & Số lượng</h3>
            </div>
            <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Ngày tháng */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" /> Ngày đặt bàn <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="date"
                            min={new Date().toLocaleDateString('en-CA')}
                            value={formData.reservationDate}
                            onChange={(e) => updateForm({ reservationDate: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                        />
                    </div>
                    {/* Giờ đến */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" /> Giờ đến <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="time"
                            value={formData.startTime}
                            onChange={(e) => updateForm({ startTime: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                        />
                    </div>
                    {/* Số khách */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" /> Số hành khách <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="50"
                            value={formData.guestCount}
                            onChange={(e) => updateForm({ guestCount: parseInt(e.target.value) || 1 })}
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                        />
                    </div>
                    {/* Khu vực */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" /> Khu vực <span className="text-gray-400 font-normal">(Tuỳ chọn)</span>
                        </label>
                        <select
                            value={formData.areaId}
                            onChange={(e) => updateForm({ areaId: e.target.value })}
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white appearance-none"
                        >
                            <option value="all">Tất cả khu vực</option>
                            {areas.map(a => (
                                <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="mt-6">
                    <button
                        type="button"
                        onClick={handleCheckAvailability}
                        disabled={loading}
                        className="w-full sm:w-auto px-8 py-3.5 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-75 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent flex-shrink-0 rounded-full animate-spin" />
                        ) : (
                            <Calendar className="w-5 h-5" />
                        )}
                        KIỂM TRA BÀN TRỐNG
                    </button>
                    <p className="mt-2 text-xs text-gray-500 italic">
                        * Bàn trống sẽ hiển thị bên dưới ngay khi kiểm tra xong!
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ReservationDetailsForm;

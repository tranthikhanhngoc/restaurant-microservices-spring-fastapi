import React from 'react';
import { User, Phone, Mail, FileText } from 'lucide-react';

const CustomerInfoForm = ({ formData, updateForm }) => {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mt-6">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-3 bg-gray-50/50">
                <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-xs font-black shrink-0 shadow-sm">3</span>
                <h3 className="font-serif font-black text-gray-900 text-lg tracking-tight">Thông tin người đặt</h3>
            </div>
            <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Tên khách hàng */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5" /> Họ và tên <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.customerName}
                            onChange={(e) => updateForm({ customerName: e.target.value })}
                            placeholder="Vd: Nguyễn Văn Quân"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                            required
                        />
                    </div>
                    {/* Số điện thoại */}
                    <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5" /> Số điện thoại <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="tel"
                            value={formData.customerPhone}
                            onChange={(e) => updateForm({ customerPhone: e.target.value })}
                            placeholder="Vd: 0987654321"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                            required
                        />
                    </div>
                    {/* Email */}
                    <div className="md:col-span-2">
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5" /> Email liên hệ <span className="text-gray-400 font-normal">(Tuỳ chọn nhưng khuyên dùng)</span>
                        </label>
                        <input
                            type="email"
                            value={formData.customerEmail}
                            onChange={(e) => updateForm({ customerEmail: e.target.value })}
                            placeholder="Vd: nguyenquan@gmail.com"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                        />
                    </div>
                    {/* Ghi chú */}
                    <div className="md:col-span-2">
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" /> Ghi chú đặc biệt <span className="text-gray-400 font-normal">(Tuỳ chọn)</span>
                        </label>
                        <textarea
                            value={formData.specialRequests}
                            onChange={(e) => updateForm({ specialRequests: e.target.value })}
                            placeholder="Bạn có muốn đặt trước món, ghế trẻ em, trang trí sinh nhật, v.v không?"
                            rows="3"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomerInfoForm;

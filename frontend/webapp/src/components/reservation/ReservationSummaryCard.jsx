import React from 'react';
import { LayoutGrid, Calendar, Clock, Users, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const ReservationSummaryCard = ({ formData, selectedTable, loadingSubmit, onSubmit }) => {
    
    const isValid = formData.customerName?.trim() && formData.customerPhone?.trim() && formData.tableId;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
            <div className="px-6 py-5 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
                <h3 className="font-serif font-black text-white text-lg tracking-tight">Thông tin đặt bàn</h3>
                <span className="text-[10px] bg-red-600 text-white px-2.5 py-1 rounded font-black uppercase tracking-widest shadow-sm">Xác nhận</span>
            </div>
            
            <div className="p-6">
                {/* 1. Thông tin thời gian */}
                <div className="mb-6 space-y-4">
                    <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-3">
                        <span className="text-gray-500 flex items-center gap-2"><Calendar className="w-4 h-4" /> Ngày đón</span>
                        <span className="font-bold text-gray-800">
                            {formData.reservationDate 
                                ? new Date(formData.reservationDate).toLocaleDateString('vi-VN') 
                                : 'Chưa chọn'}
                        </span>
                    </div>
                    
                    <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-3">
                        <span className="text-gray-500 flex items-center gap-2"><Clock className="w-4 h-4" /> Giờ đến</span>
                        <span className="font-bold text-gray-800">{formData.startTime || 'Chưa chọn'}</span>
                    </div>

                    <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-3">
                        <span className="text-gray-500 flex items-center gap-2"><Users className="w-4 h-4" /> Khách dự kiến</span>
                        <span className="font-bold text-gray-800">{formData.guestCount} người</span>
                    </div>
                    
                    <div className="flex justify-between items-center text-sm pb-2">
                        <span className="text-gray-500 flex items-center gap-2"><LayoutGrid className="w-4 h-4" /> Bàn đã chọn</span>
                        <span className={`font-bold ${selectedTable ? 'text-red-600' : 'text-gray-400'}`}>
                            {selectedTable ? `Bàn ${selectedTable.name}` : '(Chưa chọn bàn)'}
                        </span>
                    </div>
                </div>

                {/* 2. Fee / Cost (If we had deposits, it would go here) */}
                <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-semibold text-gray-600">Phí đặt bàn:</span>
                        <span className="text-lg font-black text-gray-900">MIỄN PHÍ</span>
                    </div>
                    <p className="text-[10px] text-gray-400">Bạn sẽ thanh toán món ăn trực tiếp khi thưởng thức tại nhà hàng.</p>
                </div>

                {/* Submit button */}
                <button
                    disabled={!isValid || loadingSubmit}
                    onClick={onSubmit}
                    className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                >
                    {loadingSubmit ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ĐANG XỬ LÝ...
                        </>
                    ) : (
                        <>
                            XÁC NHẬN ĐẶT BÀN
                            <ArrowRight className="w-5 h-5" />
                        </>
                    )}
                </button>
                
                {!isValid && (
                    <p className="text-center text-[11px] text-red-500 mt-3 font-semibold">
                        * Vui lòng điền đủ tên, số điện thoại và chọn 1 bàn.
                    </p>
                )}
            </div>
        </div>
    );
};

export default ReservationSummaryCard;

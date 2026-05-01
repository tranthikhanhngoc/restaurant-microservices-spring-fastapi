import React from 'react';
import { LayoutGrid, Users, CheckCircle, XCircle } from 'lucide-react';

const TableSelection = ({ allTables, availableTables, formData, updateForm, errorMsg }) => {
    if (!allTables || allTables.length === 0) {
        if (errorMsg) {
            return (
                <div className="bg-white rounded-2xl shadow-sm border border-red-100 overflow-hidden mt-6">
                    <div className="p-6 text-center">
                        <p className="text-red-500 font-medium mb-1">{errorMsg}</p>
                        <p className="text-sm text-gray-400">Vui lòng thay đổi khung giờ hoặc khu vực.</p>
                    </div>
                </div>
            );
        }
        return null; 
    }

    const availableIds = new Set((availableTables || []).map(t => t.id));

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mt-6">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-3 bg-gray-50/50">
                <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-xs font-black shrink-0 shadow-sm">2</span>
                    <h3 className="font-serif font-black text-gray-900 text-lg tracking-tight">Chọn Bàn</h3>
                </div>
                {availableTables && (
                    <span className="text-[11px] font-bold bg-white text-emerald-600 px-3 py-1.5 rounded-full border border-emerald-100 flex gap-1.5 items-center shadow-sm">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Có {availableTables.length} bàn khả dụng
                    </span>
                )}
            </div>
            
            <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {(availableTables || allTables).map(t => {
                        const isSelected = formData.tableId === t.id;
                        const isAvailable = availableIds.has(t.id) || !availableTables;
                        const isCapacityOk = (t.maxCapacity || t.capacity || 4) >= formData.guestCount;

                        return (
                            <div 
                                key={t.id}
                                onClick={() => isAvailable && updateForm({ tableId: t.id })}
                                className={`
                                    rounded-2xl border-2 p-3 flex flex-col items-center justify-center gap-2 transition-all 
                                    ${isAvailable 
                                        ? 'cursor-pointer hover:-translate-y-1 hover:shadow-md' 
                                        : 'opacity-60 cursor-not-allowed bg-gray-50'
                                    }
                                    ${isSelected 
                                        ? 'border-red-500 bg-red-50/50 shadow-sm' 
                                        : isAvailable ? 'border-gray-100 hover:border-red-200 bg-white' : 'border-gray-200'
                                    }
                                `}
                            >
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                    isSelected ? 'bg-red-500 text-white' : 
                                    isAvailable ? 'bg-gray-100 text-gray-500' : 'bg-gray-200 text-gray-400'
                                }`}>
                                    {isAvailable ? <LayoutGrid className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                                </div>
                                <div className="text-center">
                                    <p className={`font-black text-[13px] ${
                                        isSelected ? 'text-red-600' : 
                                        isAvailable ? 'text-gray-800' : 'text-gray-400'
                                    }`}>
                                        Bàn {t.name}
                                    </p>
                                    <p className={`text-[10px] font-semibold flex items-center justify-center gap-1 mt-0.5 ${
                                        isSelected ? 'text-red-500' : 
                                        isAvailable ? 'text-gray-400' : 'text-gray-300'
                                    }`}>
                                        <Users className="w-3 h-3" /> {(t.maxCapacity || t.capacity)} khách
                                    </p>
                                    {!isAvailable && (
                                        <span className="text-[9px] uppercase font-black tracking-tighter text-gray-400 block mt-1">
                                            {!isCapacityOk ? 'Sức chứa nhỏ' : 'Đã có khách'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                
                {allTables.length > 0 && !formData.tableId && availableTables && availableTables.length > 0 && (
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                        <p className="text-xs flex gap-2 items-center text-amber-700 font-medium">
                            <span>⚠️</span> Vui lòng chọn 1 bàn màu trắng (Trống) từ danh sách phía trên.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TableSelection;

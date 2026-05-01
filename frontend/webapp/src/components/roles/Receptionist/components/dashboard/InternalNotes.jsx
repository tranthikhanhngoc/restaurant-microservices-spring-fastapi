import React from 'react';
import { StickyNote, Edit3 } from 'lucide-react';
import { internalNotes } from '../../data/mockData';

// Component InternalNotes - Hiển thị danh sách ghi chú nội bộ (dành cho nhân viên/quản lý), thêm chức năng được thì thêm sau
const InternalNotes = () => {
    return (
        // Container chính - card trắng bo góc, có shadow nhẹ và viền
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            {/* Phần header: tiêu đề + nút chỉnh sửa */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    {/* Icon ghi chú */}
                    <StickyNote className="w-5 h-5 text-gray-500" />
                    <h3 className="font-semibold text-gray-800">Ghi chú nội bộ</h3>
                </div>

                {/* Nút chỉnh sửa (hiện tại chưa có chức năng, chỉ là UI) */}
                <button 
                    className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Chỉnh sửa ghi chú"
                >
                    <Edit3 className="w-4 h-4 text-gray-400" />
                </button>
            </div>

            {/* Danh sách các ghi chú */}
            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                {internalNotes.map((note) => (
                    // Mỗi ghi chú là một khối riêng, có viền màu trái để phân loại
                    <div
                        key={note.id}
                        // borderColor và bgColor được truyền từ dữ liệu mock (ví dụ: border-red-500 bg-red-50)
                        className={`p-3 rounded-lg border-l-4 ${note.borderColor} ${note.bgColor} transition-all hover:shadow-sm`}
                    >
                        {/* Nội dung ghi chú chính */}
                        <p className="text-sm text-gray-700 leading-relaxed">
                            {note.content}
                        </p>

                        {/* Thông tin người tạo + thời gian (nếu có) */}
                        <p className="text-xs text-gray-400 mt-2">
                            Ghi chú bởi: <span className="font-medium">{note.author}</span>
                            {note.timestamp && ` • ${note.timestamp}`}
                        </p>
                    </div>
                ))}

                {/* Hiển thị khi không có ghi chú (tùy chọn) */}
                {internalNotes.length === 0 && (
                    <div className="text-center py-8 text-gray-400 text-sm">
                        Chưa có ghi chú nội bộ nào
                    </div>
                )}
            </div>
        </div>
    );
};

export default InternalNotes;
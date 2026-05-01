import React, { useState } from 'react';
import { Plus, Shapes, Square, Circle, RectangleHorizontal, Wine, Edit2, Trash2, ChevronRight } from 'lucide-react';
import AddTableTypeModal from './AddTableTypeModal';
import EditTableTypeModal from './EditTableTypeModal';

const TableTypeManager = ({ tableTypes, tables, onAddType, onEditType, onDeleteType, navigate }) => {
    // 1. State quản lý modal thêm / sửa loại bàn
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedType, setSelectedType] = useState(null);

    // Icon map
    const iconMap = {
        'square': Square,
        'circle': Circle,
        'rectangle-horizontal': RectangleHorizontal,
        'wine': Wine
    };

    // 2. Xử lý chỉnh sửa
    const handleEdit = (type) => {
        if (navigate) {
            navigate(`/admin/tables/types/edit/${type.id}`);
        } else {
            setSelectedType(type);
            setIsEditModalOpen(true);
        }
    };

    // 3. Xác nhận trước khi xóa loại bàn
    const handleDelete = (type) => {
        if (window.confirm(`Bạn có chắc muốn xóa loại bàn "${type.name}"?`)) {
            onDeleteType(type.id);
        }
    };

    // 4. Đếm số bàn đang sử dụng loại này
    const getTableCountByType = (typeId) => {
        const matchingTables = tables.filter(table => table.categoryId === typeId);
        const firstTypeId = tableTypes.length > 0 ? tableTypes[0].id : null;
        if (typeId === firstTypeId) {
            const tablesWithoutCategory = tables.filter(table => !table.categoryId);
            return matchingTables.length + tablesWithoutCategory.length;
        }
        return matchingTables.length;
    };

    return (
        <div className="bg-white rounded-2xl border-2 border-gray-100 p-5">
            {/* Header nhỏ gọn */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-admin-primary-100 to-admin-primary-200 rounded-xl flex items-center justify-center">
                        <Shapes className="w-5 h-5 text-admin-primary-600" />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-800">Loại bàn</h3>
                        <p className="text-xs text-gray-500">{tableTypes.length} loại • {tables.length} bàn</p>
                    </div>
                </div>
                <button
                    onClick={() => navigate ? navigate('/admin/tables/types/add') : setIsAddModalOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-admin-primary-50 hover:bg-admin-primary-100 text-admin-primary-600 rounded-lg text-sm font-semibold transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    Thêm
                </button>
            </div>

            {/* Danh sách loại bàn - dạng horizontal chips */}
            {tableTypes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {tableTypes.map((type) => {
                        const Icon = iconMap[type.icon] || Square;
                        const count = getTableCountByType(type.id);

                        return (
                            <div
                                key={type.id}
                                className="group flex items-center gap-3 px-4 py-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-all cursor-pointer border border-transparent hover:border-gray-200"
                                style={{ borderLeftWidth: '3px', borderLeftColor: type.color }}
                            >
                                {/* Icon */}
                                <div
                                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: `${type.color}20` }}
                                >
                                    <Icon className="w-4 h-4" style={{ color: type.color }} />
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-gray-800 text-sm truncate">{type.name}</div>
                                    <div className="text-xs text-gray-500">
                                        {count} bàn • {type.defaultCapacity} người
                                    </div>
                                </div>

                                {/* Actions - hiện khi hover */}
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleEdit(type); }}
                                        className="p-1.5 rounded-md hover:bg-white text-gray-400 hover:text-admin-primary-600 transition-colors"
                                    >
                                        <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDelete(type); }}
                                        className="p-1.5 rounded-md hover:bg-white text-gray-400 hover:text-red-500 transition-colors"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="bg-gray-50 rounded-xl p-6 text-center">
                    <Shapes className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">Chưa có loại bàn nào</p>
                </div>
            )}

            {/* Modals */}
            <AddTableTypeModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={onAddType}
            />
            <EditTableTypeModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSave={onEditType}
                tableType={selectedType}
            />
        </div>
    );
};

export default TableTypeManager;
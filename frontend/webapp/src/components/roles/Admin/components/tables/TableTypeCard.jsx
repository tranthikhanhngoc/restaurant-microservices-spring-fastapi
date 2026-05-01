import React from 'react';
import { Square, Circle, RectangleHorizontal, Wine, Edit2, Trash2 } from 'lucide-react';

const TableTypeCard = ({ type, onEdit, onDelete, tableCount }) => {
    const iconMap = {
        'square': Square,
        'circle': Circle,
        'rectangle-horizontal': RectangleHorizontal,
        'wine': Wine
    };

    const Icon = iconMap[type.icon] || Square;

    return (
        <div
            className="bg-white rounded-xl p-6 border-2 border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all group"
            style={{
                borderLeftWidth: '4px',
                borderLeftColor: type.color
            }}
        >
            <div className="flex items-start justify-between mb-4">
                <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform"
                    style={{ backgroundColor: `${type.color}20` }}
                >
                    <Icon className="w-7 h-7" style={{ color: type.color }} />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={() => onEdit(type)}
                        className="p-2 rounded-lg bg-admin-secondary-50 hover:bg-admin-secondary-100 text-admin-secondary-600 transition-colors"
                    >
                        <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onDelete(type)}
                        className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <h3 className="text-lg font-bold text-gray-800 mb-2">{type.name}</h3>
            <p className="text-sm text-gray-500 mb-4 line-clamp-2">{type.description}</p>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: type.color }}></div>
                    <span className="text-sm text-gray-600">
                        <span className="font-semibold text-gray-800">{tableCount || 0}</span> bàn
                    </span>
                </div>
                <div className="text-sm text-gray-500">
                    Sức chứa: <span className="font-semibold text-gray-800">{type.defaultCapacity}</span>
                </div>
            </div>
        </div>
    );
};

export default TableTypeCard;

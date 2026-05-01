import React from 'react';
import TableCard from './TableCard';

const TableGrid = ({ tables, onEdit, onReserve }) => {
    if (tables.length === 0) {
        return (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100">
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <div className="w-8 h-8 bg-gray-300 rounded-lg"></div>
                </div>
                <p className="text-gray-500">Không tìm thấy bàn nào</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {tables.map((table) => (
                <TableCard
                    key={table.id}
                    table={table}
                    onEdit={onEdit}
                    onReserve={onReserve}
                />
            ))}
        </div>
    );
};

export default TableGrid;

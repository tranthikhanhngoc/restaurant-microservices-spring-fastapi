import React from 'react';
import { FaHistory } from 'react-icons/fa';
import { HiArrowRight } from 'react-icons/hi'; // Thêm icon này cho nút "Xem tất cả" (từ react-icons/hi)

const HistoryItem = ({ item }) => (
  <div className="flex items-start gap-3 py-3.5 border-b border-gray-100 last:border-0 group hover:bg-gray-50/50 transition-colors duration-150">
    <span className="w-2.5 h-2.5 mt-1.5 rounded-full bg-green-500 flex-shrink-0 ring-1 ring-green-200" />
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-gray-800 truncate leading-snug">
        {item.name}
      </p>
      <p className="text-xs text-gray-500 mt-1 leading-relaxed">
        Bàn {item.table} • SL: {item.qty} • Hoàn thành: {item.finishedAt}
      </p>
    </div>
    <span className="text-xs text-gray-500 font-medium flex-shrink-0 mt-1">
      {item.time}
    </span>
  </div>
);

const HistoryPanel = ({ history, onViewAll }) => {
  return (
    <div className="bg-white rounded-2xl shadow-md px-5 sm:px-6 py-6 font-['Be_Vietnam_Pro','Inter',system-ui,sans-serif]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2.5">
          <FaHistory className="text-admin-primary-500 text-xl" />
          Lịch sử món đã nấu
        </h2>
      </div>

      {history?.length > 0 ? (
        <>
          <div className="space-y-1 mb-5">
            {history.map((item, idx) => (
              <HistoryItem key={idx} item={item} />
            ))}
          </div>

          <button
            onClick={onViewAll}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-admin-primary-600 hover:text-admin-primary-700 active:text-admin-primary-800 transition-colors duration-150"
          >
            Xem tất cả lịch sử
            <HiArrowRight className="text-base" />
          </button>
        </>
      ) : (
        <div className="text-center py-10 text-gray-400">
          <FaHistory className="mx-auto text-4xl mb-3 opacity-50" />
          <p className="text-sm font-medium">Chưa có lịch sử hôm nay</p>
          <p className="text-xs mt-1">Các món hoàn thành sẽ hiển thị ở đây</p>
        </div>
      )}
    </div>
  );
};

export default HistoryPanel;
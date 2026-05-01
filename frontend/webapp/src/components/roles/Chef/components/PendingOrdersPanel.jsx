import React from 'react';
import { FaClock, FaUsers } from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';

// Badge ưu tiên
const PriorityBadge = ({ priority }) => {
  if (!priority) return null;
  return (
    <span className="ml-2 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-admin-primary-50 text-admin-primary-600 border border-admin-primary-200">
      Ưu tiên cao
    </span>
  );
};

// Row từng món
const OrderItemRow = ({ item }) => (
  <div className="flex items-start justify-between py-2.5 border-b border-gray-100 last:border-0">
    <div className="flex-1 pr-3">
      <p className="text-sm font-medium text-gray-800 leading-snug">
        <span className="text-gray-400 mr-1.5 font-normal">{item.quantity}x</span>
        {item.name}
      </p>
      {item.note && (
        <p className="text-xs text-red-500 mt-1 leading-relaxed italic">
          Ghi chú: {item.note}
        </p>
      )}
    </div>
    <span className="text-xs font-medium text-orange-600 uppercase tracking-wide flex-shrink-0 mt-1">
      Chờ nấu
    </span>
  </div>
);

// Card từng đơn đang chờ
const PendingOrderCard = ({ order, onAccept }) => {
  const isHighPriority = order.priority;

  return (
    <div className="bg-white rounded-2xl shadow-md px-5 sm:px-6 py-5 mb-5 hover:shadow-lg transition-shadow duration-200 font-['Be_Vietnam_Pro','Inter',system-ui,sans-serif]">
      {/* Header đơn */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-white text-base shadow-sm"
            style={{
              background: isHighPriority
                ? 'linear-gradient(135deg, #e91e63, #f06292)'
                : 'linear-gradient(135deg, #4b5563, #6b7280)',
            }}
          >
            {order.tableCode}
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-base flex items-center flex-wrap gap-1.5">
              Bàn {order.tableNumber} • #{order.orderNumber}
              <PriorityBadge priority={isHighPriority} />
            </p>
            <p className="text-xs text-gray-500 flex items-center gap-2 mt-1">
              <FaClock className="text-gray-400 text-sm" />
              {order.time}
              <FaUsers className="text-gray-400 text-sm ml-1" />
              {order.guests} khách
            </p>
          </div>
        </div>

        <button
          onClick={() => onAccept?.(order.id)}
          className="px-5 py-2.5 rounded-full text-white font-medium text-sm shadow-md hover:shadow-lg hover:opacity-95 active:opacity-90 transition-all duration-200 whitespace-nowrap"
          style={{
            background: isHighPriority
              ? 'linear-gradient(135deg, #e91e63, #f06292)'
              : 'linear-gradient(135deg, #6b7280, #9ca3af)',
          }}
        >
          Nhận nấu cả đơn
        </button>
      </div>

      {/* Danh sách món */}
      <div className="space-y-1">
        {order.items?.map((item, idx) => (
          <OrderItemRow key={idx} item={item} />
        ))}
      </div>
    </div>
  );
};

// Panel chính: Đơn hàng đang chờ
const PendingOrdersPanel = ({ orders, onAccept }) => {
  const newCount = orders?.filter((o) => o.isNew).length ?? 0;

  return (
    <div className="font-['Be_Vietnam_Pro','Inter',system-ui,sans-serif]">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2.5">
          <MdTableRestaurant className="text-gray-600 text-xl" />
          Đơn hàng đang chờ
        </h2>
        {newCount > 0 && (
          <span
            className="px-3.5 py-1 rounded-full text-xs font-semibold"
            style={{ background: '#fce8f3', color: '#e91e63' }}
          >
            {newCount} đơn mới
          </span>
        )}
      </div>

      {orders?.length > 0 ? (
        orders.map((order) => (
          <PendingOrderCard key={order.id} order={order} onAccept={onAccept} />
        ))
      ) : (
        <div className="text-center py-12 text-gray-400 bg-gray-50/50 rounded-2xl">
          <MdTableRestaurant className="mx-auto text-5xl mb-3 opacity-50" />
          <p className="text-base font-medium">Chưa có đơn hàng nào đang chờ</p>
          <p className="text-sm mt-2">Đơn mới sẽ xuất hiện ở đây ngay khi khách đặt</p>
        </div>
      )}
    </div>
  );
};

export default PendingOrdersPanel;
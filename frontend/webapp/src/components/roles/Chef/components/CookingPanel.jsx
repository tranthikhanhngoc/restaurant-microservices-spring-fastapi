import React from 'react';
import { FaClock, FaFire, FaCheckCircle } from 'react-icons/fa';
import { IoClose } from 'react-icons/io5';


const CookingItemRow = ({ item, onComplete }) => {
  const done = item.status === 'done';
  return (
    <div
      className={`flex items-center justify-between py-3.5 border-b border-gray-100 last:border-0 transition-opacity duration-300 ${done ? 'opacity-50' : ''
        }`}
    >
      <p
        className={`text-sm font-medium leading-relaxed ${done ? 'line-through text-gray-400' : 'text-gray-700'
          }`}
      >
        <span className={`text-xs mr-2 font-semibold ${done ? 'text-gray-400' : 'text-gray-500'}`}>
          {item.quantity}x
        </span>
        {item.name}
      </p>
      {done ? (
        <FaCheckCircle className="text-green-500 text-xl flex-shrink-0" />
      ) : (
        <button
          onClick={() => onComplete?.(item.id)}
          className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 active:bg-gray-200 transition-all duration-150 flex-shrink-0"
          title="Hoàn thành món"
        >
          <IoClose size={18} />
        </button>
      )}
    </div>
  );
};

const CookingPanel = ({ cookingOrder, onCompleteItem, onCompleteOrder }) => {
  const pendingItems = cookingOrder?.items?.filter((i) => i.status !== 'done') ?? [];
  const count = pendingItems.length;

  return (
    <div
      className="rounded-3xl shadow-sm px-5 sm:px-6 py-5 mb-6 border border-admin-primary-100"
      style={{ background: 'linear-gradient(160deg, #fff7fa 0%, #fff 60%)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2.5 font-serif">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-base shadow-md flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #f06292, #e91e63)' }}
          >
            <FaFire />
          </span>
          Đang chế biến
        </h2>
        <span
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold"
          style={{ background: '#fce8f3', color: '#e91e63' }}
        >
          {count} món đang làm
        </span>
      </div>

      {cookingOrder ? (
        <>
          {/* Thông tin đơn */}
          <div className="flex items-center gap-3 mb-1 pb-4 border-b border-admin-primary-50">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-white text-base shadow"
              style={{ background: 'linear-gradient(135deg, #ff9800, #ffb74d)' }}
            >
              {cookingOrder.tableCode}
            </div>
            <div>
              <p className="font-bold text-slate-800 text-base">Đơn #{cookingOrder.orderNumber}</p>
              <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                <FaClock size={11} />
                Đã nhận: {cookingOrder.receivedAgo}
              </p>
            </div>
          </div>

          {/* Danh sách món */}
          <div className="mb-5 mt-1">
            {cookingOrder.items?.map((item, idx) => (
              <CookingItemRow key={idx} item={item} onComplete={onCompleteItem} />
            ))}
          </div>

          {/* Nút hành động */}
          {pendingItems.length > 0 && (
            <button
              onClick={() => onCompleteItem?.(pendingItems[0]?.id)}
              className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm shadow-md hover:shadow-lg hover:opacity-95 active:scale-[0.98] transition-all duration-200 mb-3"
              style={{ background: 'linear-gradient(135deg, #ff9800 0%, #ffb74d 100%)' }}
            >
              Hoàn tất món tiếp theo
            </button>
          )}

          <button
            onClick={() => onCompleteOrder?.(cookingOrder.id)}
            className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm shadow-md hover:shadow-lg hover:opacity-95 active:scale-[0.98] transition-all duration-200"
            style={{ background: 'linear-gradient(135deg, #e91e63 0%, #f48fb1 100%)' }}
          >
            Hoàn tất toàn bộ đơn
          </button>
        </>
      ) : (
        <div className="text-center py-10 text-gray-400">
          <FaFire className="mx-auto text-4xl mb-3 opacity-30 text-admin-primary-300" />
          <p className="text-sm font-medium text-gray-400">Chưa có đơn nào đang chế biến</p>
          <p className="text-xs mt-1 text-gray-300">Đơn mới sẽ xuất hiện ở đây</p>
        </div>
      )}
    </div>
  );
};

export default CookingPanel;
import React from 'react';

const AreaCard = ({ area }) => {

    return (
        // Card chính - kích thước cố định, bo góc, hover có hiệu ứng
        <div className="relative w-48 h-32 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer group">
            {/* Ảnh nền khu vực - chiếm toàn bộ card */}
            <img
                src={area.image}
                alt={area.name}
                // Ảnh cover toàn bộ, zoom nhẹ khi hover
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
            />

            {/* Lớp phủ gradient tối từ dưới lên - giúp chữ dễ đọc trên ảnh */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

            {/* Badge VIP - chỉ hiển thị nếu khu vực là VIP */}
            {area.isVip && (
                <div className="absolute top-2 left-2 px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-amber-500 rounded text-xs font-bold text-white shadow-lg">
                    VIP
                </div>
            )}

            {/* Phần nội dung text nằm ở dưới cùng card */}
            <div className="absolute bottom-0 left-0 right-0 p-3">
                {/* Tên khu vực (ví dụ: "Khu VIP", "Khu Sân Vườn", "Khu Trong Nhà") */}
                <h4 className="font-semibold text-white text-sm mb-1">
                    {area.name}
                </h4>

                {/* Thông tin số bàn & số bàn trống hiện tại */}
                <p className="text-xs text-white/80">
                    {area.tables} bàn • {area.available} trống
                </p>
            </div>
        </div>
    );
};

export default AreaCard;
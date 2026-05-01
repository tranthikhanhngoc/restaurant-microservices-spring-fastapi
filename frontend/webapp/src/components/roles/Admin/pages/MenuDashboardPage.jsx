import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    PlusCircle,
    List,
    Search,
    ChefHat,
    Trash2,
    Star,
    MessageSquareQuote
} from 'lucide-react';

const MenuDashboardPage = () => {
    const navigate = useNavigate();

    // Danh sách các chức năng con
    const menuActions = [
        {
            title: "Thêm Món Mới",
            description: "Tạo món ăn mới, tải ảnh lên và thiết lập giá bán.",
            icon: PlusCircle,
            path: "/admin/menu/manager", // Dẫn đến trang quản lý chung (mặc định tab thêm)
            color: "bg-emerald-100 text-emerald-600",
            borderColor: "border-emerald-200"
        },
        {
            title: "Danh Sách Món Ăn",
            description: "Xem toàn bộ thực đơn. Thực hiện Sửa hoặc Xóa món tại đây.",
            icon: List,
            path: "/admin/menu/list", // Dẫn đến trang quản lý chung
            color: "bg-admin-secondary-100 text-admin-secondary-600",
            borderColor: "border-admin-secondary-200"
        },
        // Bạn có thể mở rộng thêm các chức năng khác sau này
        /*
        {
            title: "Quản Lý Danh Mục",
            description: "Thêm sửa xóa loại món (Khai vị, Món chính...)",
            icon: ChefHat,
            path: "/admin/menu/categories", 
            color: "bg-orange-100 text-orange-600",
            borderColor: "border-orange-200"
        }
        */
    ];

    return (
        <div className="space-y-6">
            {/* Header với nút Back */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-4">
                <button
                    onClick={() => navigate('/admin')}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-6 h-6 text-gray-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Quản Lý Thực Đơn</h1>
                    <p className="text-sm text-gray-500">Chọn chức năng bạn muốn thực hiện</p>
                </div>
            </div>

            {/* Grid các chức năng */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto w-full">
                {menuActions.map((action, index) => (
                    <button
                        key={index}
                        onClick={() => navigate(action.path)}
                        className={`p-6 bg-white rounded-2xl border-2 ${action.borderColor} shadow-sm hover:shadow-md transition-all text-left group`}
                    >
                        <div className={`w-14 h-14 ${action.color} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                            <action.icon className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{action.title}</h3>
                        <p className="text-sm text-gray-500">{action.description}</p>
                    </button>
                ))}
            </div>

            {/* Note hướng dẫn */}
            <div className="bg-admin-secondary-50 border border-admin-secondary-100 rounded-xl p-4 flex gap-3">
                <div className="mt-1">
                    <ChefHat className="w-5 h-5 text-admin-secondary-500" />
                </div>
                <div>
                    <h4 className="font-bold text-admin-secondary-800 text-sm">Lưu ý về chức năng Sửa/Xóa</h4>
                    <p className="text-sm text-admin-secondary-600 mt-1">
                        Để <strong>Sửa</strong> hoặc <strong>Xóa</strong> một món ăn, vui lòng truy cập vào mục "Danh Sách Món Ăn", tìm món cần thao tác và chọn biểu tượng bút chì (Sửa) hoặc thùng rác (Xóa) tương ứng trên dòng đó.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default MenuDashboardPage;
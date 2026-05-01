import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Users, 
    UserPlus, 
    Calendar, 
    DollarSign 
} from 'lucide-react';

const StaffManagementPage = () => {
    const navigate = useNavigate();

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-800">Trung tâm Nhân sự</h1>
                <p className="text-gray-500">Chọn chức năng để bắt đầu quản lý</p>
            </div>

            {/* Grid 4 Chức năng */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                
                {/* 1. Xem danh sách */}
                <button 
                    onClick={() => navigate('/admin/staff/list')}
                    className="group p-8 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-admin-secondary-200 transition-all text-left flex items-start gap-6"
                >
                    <div className="p-4 bg-admin-secondary-50 text-admin-secondary-600 rounded-xl group-hover:scale-110 transition-transform">
                        <Users className="w-8 h-8" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Danh sách nhân viên</h3>
                        <p className="text-gray-500">Xem toàn bộ hồ sơ, tìm kiếm và xóa nhân viên.</p>
                    </div>
                </button>

                {/* 2. Thêm nhân viên */}
                <button 
                    onClick={() => navigate('/admin/staff/add')}
                    className="group p-8 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-emerald-200 transition-all text-left flex items-start gap-6"
                >
                    <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl group-hover:scale-110 transition-transform">
                        <UserPlus className="w-8 h-8" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Thêm nhân viên mới</h3>
                        <p className="text-gray-500">Tạo tài khoản đăng nhập và cấp quyền truy cập.</p>
                    </div>
                </button>

                {/* 3. Ca làm việc */}
                <button 
                    onClick={() => navigate('/admin/staff/schedules')}
                    className="group p-8 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-orange-200 transition-all text-left flex items-start gap-6"
                >
                    <div className="p-4 bg-orange-50 text-orange-600 rounded-xl group-hover:scale-110 transition-transform">
                        <Calendar className="w-8 h-8" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Quản lý Ca làm</h3>
                        <p className="text-gray-500">Sắp xếp lịch làm việc và phân công nhân sự.</p>
                    </div>
                </button>

                {/* 4. Bảng lương */}
                <button 
                    onClick={() => navigate('/admin/staff/payroll')}
                    className="group p-8 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-purple-200 transition-all text-left flex items-start gap-6"
                >
                    <div className="p-4 bg-purple-50 text-purple-600 rounded-xl group-hover:scale-110 transition-transform">
                        <DollarSign className="w-8 h-8" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Bảng lương</h3>
                        <p className="text-gray-500">Tính toán lương thưởng và xuất báo cáo.</p>
                    </div>
                </button>
            </div>
        </div>
    );
};

export default StaffManagementPage;
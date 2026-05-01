import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    LayoutDashboard, 
    Grid3X3, 
    Users, 
    BarChart3, 
    UtensilsCrossed, 
    Layers, 
    Settings, 
    FileText,
    MessageSquareQuote
} from 'lucide-react';
import { statsData } from '../data/mockData';

const DashboardPage = () => {
    const navigate = useNavigate();

    // 1. Dữ liệu thống kê nhanh (quick stats)
    const quickStats = [
        {
            label: 'Tổng số bàn',
            value: statsData.totalTables,
            icon: Grid3X3,
            bgColor: 'bg-admin-primary-50',
            iconColor: 'text-admin-primary-600'
        },
        {
            label: 'Khu vực',
            value: statsData.totalAreas,
            icon: LayoutDashboard,
            bgColor: 'bg-admin-secondary-50',
            iconColor: 'text-admin-secondary-600'
        },
        {
            label: 'Nhân viên',
            value: statsData.totalStaff,
            icon: Users,
            bgColor: 'bg-green-50',
            iconColor: 'text-green-600'
        },
        {
            label: 'Bàn đang dùng',
            value: statsData.inUse,
            icon: BarChart3,
            bgColor: 'bg-red-50',
            iconColor: 'text-red-600'
        }
    ];

    return (
        <div className="space-y-6">
            {/* 2. Welcome section */}
            <div className="bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 rounded-2xl p-8 text-white shadow-lg">
                <h1 className="text-3xl font-bold mb-2">Chào mừng đến với Admin Dashboard</h1>
                <p className="opacity-90">Hệ thống quản lý nhà hàng thông minh. Theo dõi và điều hành mọi hoạt động tại đây.</p>
            </div>

            {/* 3. Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {quickStats.map((stat, index) => (
                    <div key={index} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                        <div className={`p-3 ${stat.bgColor} rounded-xl`}>
                            <stat.icon className={`w-6 h-6 ${stat.iconColor}`} />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
                            <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* 4. Thao tác nhanh (Quick Actions) */}
            <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                <h2 className="text-xl font-bold text-gray-800 mb-6">Thao tác nhanh</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    
                    {/* NÚT QUẢN LÝ THỰC ĐƠN - MỚI BỔ SUNG */}
                    <button 
                        onClick={() => navigate('/admin/menu')}
                        className="p-6 bg-orange-50 hover:bg-orange-100 rounded-2xl text-left transition-all border border-orange-100 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <UtensilsCrossed className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Quản lý thực đơn</h3>
    <p className="text-sm text-gray-600">Trung tâm quản lý món ăn, danh mục và giá cả.</p>
                    </button>

                    {/* Quản lý bàn */}
                    <button 
                        onClick={() => navigate('/admin/tables')}
                        className="p-6 bg-admin-primary-50 hover:bg-admin-primary-100 rounded-2xl text-left transition-all border border-admin-primary-100 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-admin-primary-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Grid3X3 className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Quản lý bàn</h3>
                        <p className="text-sm text-gray-600">Quản lý sơ đồ bàn, trạng thái và đặt bàn trực tuyến.</p>
                    </button>

                    {/* Quản lý khu vực */}
                    <button 
                        onClick={() => navigate('/admin/areas')}
                        className="p-6 bg-admin-secondary-50 hover:bg-admin-secondary-100 rounded-2xl text-left transition-all border border-admin-secondary-100 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-admin-secondary-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Layers className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Quản lý khu vực</h3>
                        <p className="text-sm text-gray-600">Phân chia sảnh chính, phòng VIP và khu vực ngoài trời.</p>
                    </button>

                    {/* Quản lý nhân viên */}
                    <button 
                        onClick={() => navigate('/admin/staff/list')}
                        className="p-6 bg-green-50 hover:bg-green-100 rounded-2xl text-left transition-all border border-green-100 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Users className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Quản lý nhân viên</h3>
                        <p className="text-sm text-gray-600">Theo dõi hồ sơ, phân quyền và lịch làm việc của nhân viên.</p>
                    </button>

                    {/* Báo cáo thống kê */}
                    <button 
                        onClick={() => navigate('/admin/reports')}
                        className="p-6 bg-purple-50 hover:bg-purple-100 rounded-2xl text-left transition-all border border-purple-100 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <FileText className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Báo cáo & Thống kê</h3>
                        <p className="text-sm text-gray-600">Xem doanh thu, hiệu suất và phân tích tăng trưởng.</p>
                    </button>
                    
                    {/* Quản lý đánh giá */}
                    <button 
                        onClick={() => navigate('/admin/reviews')}
                        className="p-6 bg-cyan-50 hover:bg-cyan-100 rounded-2xl text-left transition-all border border-cyan-100 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-cyan-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <MessageSquareQuote className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Quản lý đánh giá</h3>
                        <p className="text-sm text-gray-600">Theo dõi và phản hồi các nhận xét từ khách hàng.</p>
                    </button>

                    {/* Cài đặt hệ thống */}
                    <button 
                        onClick={() => navigate('/admin/settings')}
                        className="p-6 bg-gray-50 hover:bg-gray-100 rounded-2xl text-left transition-all border border-gray-200 group shadow-sm hover:shadow-md"
                    >
                        <div className="w-12 h-12 bg-gray-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <Settings className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Cài đặt</h3>
                        <p className="text-sm text-gray-600">Cấu hình thông tin nhà hàng và tham số hệ thống.</p>
                    </button>

                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
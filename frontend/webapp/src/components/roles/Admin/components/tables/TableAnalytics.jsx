import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title, PointElement, LineElement, RadialLinearScale } from 'chart.js';
import { Doughnut, Bar, PolarArea, Line } from 'react-chartjs-2';
import { TrendingUp, Users, MapPin, BarChart3 } from 'lucide-react';

// 1. Đăng ký tất cả thành phần Chart.js cần dùng (chỉ cần 1 lần toàn app)
ChartJS.register(
    ArcElement, Tooltip, Legend,
    CategoryScale, LinearScale, BarElement, Title,
    PointElement, LineElement, RadialLinearScale
);

const TableAnalytics = ({ stats, tables, weeklyData }) => {
    // 2. Dữ liệu Doughnut - Trạng thái bàn (Sẵn sàng / Đang dùng / Đã đặt / Dọn dẹp)
    const statusData = {
        labels: ['Trống', 'Đang dùng', 'Đã đặt'],
        datasets: [{
            data: [stats.available, stats.inUse, stats.reserved],
            backgroundColor: [
                'rgba(34, 211, 238, 0.8)',   // admin-primary-400
                'rgba(6, 182, 212, 0.8)',    // admin-primary-500
                'rgba(8, 145, 178, 0.8)',    // admin-primary-600
            ],
            borderColor: [
                'rgb(34, 211, 238)',
                'rgb(6, 182, 212)',
                'rgb(8, 145, 178)',
            ],
            borderWidth: 2,
        }],
    };


    // 4. Dữ liệu PolarArea - Phân bố theo sức chứa
    const capacityData = {
        labels: ['2 chỗ', '4 chỗ', '6 chỗ', '8+ chỗ'],
        datasets: [{
            data: [
                tables.filter(t => t.capacity === 2).length,
                tables.filter(t => t.capacity === 4).length,
                tables.filter(t => t.capacity === 6).length,
                tables.filter(t => t.capacity >= 8).length,
            ],
            backgroundColor: [
                'rgba(245, 158, 11, 0.8)',
                'rgba(59, 130, 246, 0.8)',
                'rgba(139, 92, 246, 0.8)',
                'rgba(236, 72, 153, 0.8)',
            ],
            borderColor: [
                'rgb(245, 158, 11)',
                'rgb(59, 130, 246)',
                'rgb(139, 92, 246)',
                'rgb(236, 72, 153)',
            ],
            borderWidth: 2,
        }],
    };

    // 5. Cấu hình chung cho các biểu đồ (responsive + legend dưới)
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    padding: 15,
                    font: { size: 12, family: "'Inter', sans-serif" },
                    usePointStyle: true,
                    pointStyle: 'circle',
                },
            },
        },
    };

    // 6. Options riêng cho Line chart (xu hướng tuần) - Đã bị loại bỏ
    // 7. Options riêng cho Bar chart - Đã bị loại bỏ

    return (
        // 8. Container chính - gradient nền nhẹ, bo góc lớn, padding
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl border-2 border-gray-100 p-6">
            {/* 9. Tiêu đề section + decorative dot */}
            <div className="flex items-center gap-2 mb-6">
                <div className="w-2 h-2 bg-gradient-to-r from-admin-primary-300 to-admin-primary-400 rounded-full"></div>
                <h2 className="text-2xl font-bold text-gray-800">Phân tích & Thống kê</h2>
            </div>

            {/* 10. Grid 2 cột trên desktop, 1 cột mobile */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Doughnut - Trạng thái bàn */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="w-5 h-5 text-admin-primary-500" />
                        <h3 className="text-lg font-semibold text-gray-800">Trạng thái bàn</h3>
                    </div>
                    <div className="h-[280px]">
                        <Doughnut data={statusData} options={chartOptions} />
                    </div>
                </div>


                {/* PolarArea - Phân bố sức chứa */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all">
                    <div className="flex items-center gap-2 mb-4">
                        <Users className="w-5 h-5 text-admin-primary-500" />
                        <h3 className="text-lg font-semibold text-gray-800">Phân bố sức chứa</h3>
                    </div>
                    <div className="h-[280px]">
                        <PolarArea data={capacityData} options={chartOptions} />
                    </div>
                </div>


            </div>
        </div>
    );
};

export default TableAnalytics;
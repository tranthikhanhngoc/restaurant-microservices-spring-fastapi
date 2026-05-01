import React from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { TrendingUp, DollarSign, Users, ShoppingBag } from 'lucide-react';

// Đăng ký tất cả các thành phần cần thiết của Chart.js (bắt buộc trước khi dùng)
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

// Component 1: Biểu đồ đường - Doanh thu theo tuần (so sánh tuần này & tuần trước)
const RevenueChart = () => {
    const data = {
        labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], // Thứ Hai → Chủ Nhật
        datasets: [
            {
                label: 'Tuần này',
                data: [4500000, 5200000, 4800000, 6100000, 7200000, 8500000, 6800000],
                borderColor: '#06b6d4',           // Màu đường chính (hồng đậm)
                backgroundColor: 'rgba(217, 70, 239, 0.1)', // Màu fill nhẹ
                borderWidth: 3,
                fill: true,                       // Tô màu dưới đường
                tension: 0.4,                     // Độ cong của đường
                pointRadius: 4,
                pointBackgroundColor: '#06b6d4',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 6,
            },
            {
                label: 'Tuần trước',
                data: [3800000, 4200000, 4100000, 5200000, 6100000, 7200000, 5900000],
                borderColor: '#FCC2FC',           // Màu đường phụ (hồng nhạt)
                backgroundColor: 'rgba(252, 194, 252, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0,                   // Không hiển thị điểm
                borderDash: [5, 5],               // Đường nét đứt
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                align: 'end',
                labels: {
                    usePointStyle: true,
                    pointStyle: 'circle',
                    padding: 20,
                    font: { size: 12 }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                titleColor: '#1f2937',
                bodyColor: '#6b7280',
                borderColor: '#e5e7eb',
                borderWidth: 1,
                padding: 12,
                displayColors: true,
                callbacks: {
                    label: (context) => {
                        return ` ${context.dataset.label}: ${new Intl.NumberFormat('vi-VN').format(context.raw)}đ`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#9ca3af', font: { size: 12 } }
            },
            y: {
                grid: { color: '#f3f4f6' },
                ticks: {
                    color: '#9ca3af',
                    font: { size: 11 },
                    callback: (value) => `${(value / 1000000).toFixed(1)}M` // Hiển thị đơn vị triệu này muốn chỉnh thì chrỉnh ở đây
                }
            }
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Doanh thu theo tuần</h3>
                    <p className="text-sm text-gray-500 mt-1">So sánh với tuần trước</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-600 rounded-full text-sm font-medium">
                    <TrendingUp className="w-4 h-4" />
                    <span>+12.5%</span>
                </div>
            </div>
            <div className="h-64">
                <Line data={data} options={options} />
            </div>
        </div>
    );
};

// Component 2: Biểu đồ cột - Số đơn hàng theo khung giờ trong ngày
const OrdersChart = () => {
    const data = {
        labels: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
        datasets: [
            {
                label: 'Đơn hàng',
                data: [8, 15, 35, 22, 18, 42, 55, 28],
                // Tạo gradient từ dưới lên (hồng nhạt → hồng đậm)
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const { ctx, chartArea } = chart;
                    if (!chartArea) return '#FCC2FC';
                    const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
                    gradient.addColorStop(0, '#FCC2FC');
                    gradient.addColorStop(1, '#06b6d4');
                    return gradient;
                },
                borderRadius: 8,
                borderSkipped: false,
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                titleColor: '#1f2937',
                bodyColor: '#6b7280',
                borderColor: '#e5e7eb',
                borderWidth: 1,
                padding: 12,
                displayColors: false,
                callbacks: {
                    label: (context) => `${context.raw} đơn hàng`
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#9ca3af', font: { size: 11 } }
            },
            y: {
                grid: { color: '#f3f4f6' },
                ticks: { color: '#9ca3af', font: { size: 11 } }
            }
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Đơn hàng theo giờ</h3>
                    <p className="text-sm text-gray-500 mt-1">Hôm nay</p>
                </div>
                <div className="p-2 bg-admin-primary-100 rounded-xl">
                    <ShoppingBag className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
            <div className="h-48">
                <Bar data={data} options={options} />
            </div>
        </div>
    );
};

// Component 3: Biểu đồ Doughnut - Tỷ lệ phương thức thanh toán
const PaymentMethodsChart = () => {
    const data = {
        labels: ['Tiền mặt', 'Chuyển khoản', 'Thẻ', 'Ví điện tử'],
        datasets: [
            {
                data: [35, 40, 15, 10],
                backgroundColor: [
                    '#06b6d4',
                    '#FCC2FC',
                    '#06b6d4',
                    '#22d3ee',
                ],
                borderWidth: 0,
                hoverOffset: 8, // Phóng to khi hover
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%', // Tạo lỗ ở giữa (doughnut)
        plugins: {
            legend: {
                position: 'right',
                labels: {
                    usePointStyle: true,
                    pointStyle: 'circle',
                    padding: 15,
                    font: { size: 12 },
                    color: '#6b7280'
                }
            },
            tooltip: {
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                titleColor: '#1f2937',
                bodyColor: '#6b7280',
                borderColor: '#e5e7eb',
                borderWidth: 1,
                padding: 12,
                callbacks: {
                    label: (context) => ` ${context.label}: ${context.raw}%`
                }
            }
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800">Phương thức thanh toán</h3>
                    <p className="text-sm text-gray-500 mt-1">Tháng này</p>
                </div>
                <div className="p-2 bg-admin-primary-100 rounded-xl">
                    <DollarSign className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
            <div className="h-48 flex items-center justify-center">
                <Doughnut data={data} options={options} />
            </div>
        </div>
    );
};

// Component 4: Mini biểu đồ đường - Thống kê khách hàng mới
const CustomerStatsChart = () => {
    const data = {
        labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
        datasets: [
            {
                label: 'Khách hàng mới',
                data: [12, 19, 15, 22, 28, 35, 25],
                borderColor: '#06b6d4',
                backgroundColor: 'rgba(217, 70, 239, 0.2)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0, // Không hiển thị điểm để gọn
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: { enabled: false } // Tắt tooltip để đơn giản
        },
        scales: {
            x: { display: false }, // Ẩn trục X
            y: { display: false }  // Ẩn trục Y
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-sm font-medium text-gray-500">Khách hàng mới</h3>
                    <p className="text-2xl font-bold text-gray-800 mt-1">156</p>
                </div>
                <div className="p-2 bg-admin-primary-100 rounded-xl">
                    <Users className="w-5 h-5 text-admin-primary-400" />
                </div>
            </div>
            <div className="h-16">
                <Line data={data} options={options} />
            </div>
            <div className="flex items-center gap-2 mt-2 text-sm">
                <span className="text-green-500 font-medium">+18%</span>
                <span className="text-gray-400">so với tuần trước</span>
            </div>
        </div>
    );
};

// Component chính - Tổng hợp tất cả các biểu đồ
const ChartsSection = () => {
    return (
        <div className="space-y-6">
            {/* Biểu đồ doanh thu lớn nhất */}
            <RevenueChart />

            {/* Grid 3 biểu đồ nhỏ hơn */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <OrdersChart />
                <PaymentMethodsChart />
                <CustomerStatsChart />
            </div>
        </div>
    );
};

export default ChartsSection;
export { RevenueChart, OrdersChart, PaymentMethodsChart, CustomerStatsChart };
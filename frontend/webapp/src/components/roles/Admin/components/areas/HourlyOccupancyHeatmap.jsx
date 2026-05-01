import React from 'react';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';

// 1. Đăng ký các module cần thiết cho biểu đồ đường (Line chart) + vùng fill
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

// 2. Palette màu cố định (cycle nếu nhiều hơn 5 khu vực)
const colors = [
    { border: 'rgb(34, 197, 94)',   bg: 'rgba(34, 197, 94, 0.1)'  },   // xanh lá
    { border: 'rgb(249, 115, 22)',  bg: 'rgba(249, 115, 22, 0.1)' },   // cam
    { border: 'rgb(59, 130, 246)',  bg: 'rgba(59, 130, 246, 0.1)' },   // xanh dương
    { border: 'rgb(147, 51, 234)',  bg: 'rgba(147, 51, 234, 0.1)' },   // tím
    { border: 'rgb(236, 72, 153)',  bg: 'rgba(236, 72, 153, 0.1)' },   // hồng
];

const HourlyOccupancyChart = ({ areas: areasProp, hourlyData: hourlyDataProp }) => {
    // 3. Xử lý prop an toàn: fallback về rỗng nếu undefined/null
    const areas = areasProp || [];
    const hourlyData = hourlyDataProp || null;

    // 4. Danh sách giờ cố định (trục X) - có thể thay bằng prop nếu cần
    const hours = ['6AM', '8AM', '10AM', '12PM', '2PM', '4PM', '6PM', '8PM', '10PM'];

    // 5. Tạo datasets động từ dữ liệu thật hoặc dùng placeholder
    const datasets = areas.length > 0 && hourlyData
        ? areas.map((area, index) => ({
            label: area.name,
            data: hours.map(hour => hourlyData[hour]?.[area.id] || 0), // lấy % lấp đầy theo giờ & id khu vực
            borderColor: colors[index % colors.length].border,
            backgroundColor: colors[index % colors.length].bg,
            tension: 0.4,                                   // độ cong đường mượt
            fill: true,                                     // tô vùng dưới đường
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: colors[index % colors.length].border,
            borderWidth: 2,
        }))
        : [
            // 6. Placeholder dữ liệu giả lập (2 khu vực mẫu)
            {
                label: 'Tầng trệt',
                data: [20, 55, 80, 100, 75, 55, 85, 100, 45],
                borderColor: 'rgb(34, 197, 94)',
                backgroundColor: 'rgba(34, 197, 94, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: 'rgb(34, 197, 94)',
                borderWidth: 2,
            },
            {
                label: 'Sân thượng',
                data: [10, 25, 50, 75, 55, 40, 70, 85, 30],
                borderColor: 'rgb(249, 115, 22)',
                backgroundColor: 'rgba(249, 115, 22, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: 'rgb(249, 115, 22)',
                borderWidth: 2,
            },
        ];

    // 7. Cấu trúc dữ liệu biểu đồ
    const data = {
        labels: hours,          // trục X: các mốc giờ
        datasets,
    };

    // 8. Cấu hình options - tối ưu cho line chart theo giờ
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',              // tooltip hiển thị tất cả điểm cùng giờ
            intersect: false,           // hover không cần chính xác điểm
        },
        plugins: {
            legend: {
                display: true,
                position: 'top',
                labels: {
                    usePointStyle: true,
                    padding: 20,
                    font: { size: 12, weight: '600' }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)', // tooltip nền tối
                titleFont: { size: 13, weight: '600' },
                bodyFont: { size: 12 },
                padding: 12,
                callbacks: {
                    label: (context) => `${context.dataset.label}: ${context.parsed.y}%`
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    callback: value => value + '%',
                    stepSize: 25,
                    font: { size: 11 }
                },
                grid: { color: 'rgba(0, 0, 0, 0.05)' }
            },
            x: {
                grid: { display: false },
                ticks: {
                    font: { size: 11, weight: '500' }
                }
            }
        },
    };

    return (
        // 9. Container với chiều cao cố định (h-72 ≈ 288px)
        <div className="h-72">
            <Line data={data} options={options} />
        </div>
    );
};

export default HourlyOccupancyChart;
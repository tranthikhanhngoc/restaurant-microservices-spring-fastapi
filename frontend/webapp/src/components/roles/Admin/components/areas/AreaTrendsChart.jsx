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

// 1. Đăng ký các module cần thiết cho biểu đồ đường (Line chart) + fill area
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

// 2. Palette màu cố định cho từng khu vực (cycle nếu > 5 khu vực)
const colors = [
    { border: 'rgb(34, 197, 94)',   bg: 'rgba(34, 197, 94, 0.1)'  },   // xanh lá
    { border: 'rgb(249, 115, 22)',  bg: 'rgba(249, 115, 22, 0.1)' },   // cam
    { border: 'rgb(59, 130, 246)',  bg: 'rgba(59, 130, 246, 0.1)' },   // xanh dương
    { border: 'rgb(147, 51, 234)',  bg: 'rgba(147, 51, 234, 0.1)' },   // tím
    { border: 'rgb(236, 72, 153)',  bg: 'rgba(236, 72, 153, 0.1)' },   // hồng
];

const AreaTrendsChart = ({ areas: areasProp, trends: trendsProp }) => {
    // 3. Xử lý prop an toàn: fallback về mảng rỗng nếu undefined/null
    const areas = areasProp || [];
    const trends = trendsProp || [];

    // 4. Trích xuất labels (thời gian) từ trends hoặc placeholder
    const labels = trends.length > 0
        ? trends.map(t => t.label)
        : ['2 ngày trước', 'Hôm qua', 'Hôm nay'];

    // 5. Tạo datasets động (mỗi khu vực là 1 đường)
    const datasets = areas.length > 0 && trends.length > 0
        ? areas.map((area, index) => ({
            label: area.name,                               // tên khu vực (legend)
            data: trends.map(t => t.areaOccupancy?.[area.id] || 0), // lấy % lấp đầy theo id khu vực
            borderColor: colors[index % colors.length].border,
            backgroundColor: colors[index % colors.length].bg,
            tension: 0.4,                                   // độ cong đường (mượt)
            fill: true,                                     // tô màu vùng dưới đường
            pointRadius: 5,                                 // kích thước điểm
            pointHoverRadius: 7,                            // to hơn khi hover
        }))
        : [
            // 6. Placeholder khi chưa có dữ liệu thật
            {
                label: 'Tầng trệt',
                data: [75, 80, 85],
                borderColor: 'rgb(34, 197, 94)',
                backgroundColor: 'rgba(34, 197, 94, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 5,
                pointHoverRadius: 7,
            },
            {
                label: 'Sân thượng',
                data: [55, 58, 60],
                borderColor: 'rgb(249, 115, 22)',
                backgroundColor: 'rgba(249, 115, 22, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 5,
                pointHoverRadius: 7,
            },
        ];

    // 7. Cấu trúc dữ liệu biểu đồ
    const data = {
        labels,
        datasets,
    };

    // 8. Cấu hình options - line chart với fill area
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',
                labels: {
                    usePointStyle: true,      // dùng hình tròn thay vì đường
                    padding: 15,
                    font: { size: 11, weight: '600' }
                }
            },
            tooltip: {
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
                    callback: value => value + '%'   // hiển thị % trên trục Y
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)',   // lưới rất nhạt
                }
            },
            x: {
                grid: {
                    display: false,                 // ẩn lưới dọc
                }
            }
        },
    };

    return (
        // 9. Container với chiều cao cố định để chart responsive
        <div className="h-64">
            <Line data={data} options={options} />
        </div>
    );
};

export default AreaTrendsChart;
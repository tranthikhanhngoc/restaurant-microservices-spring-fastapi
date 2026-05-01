import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';

// 1. Đăng ký các module cần thiết cho biểu đồ cột (Bar chart) - chỉ cần 1 lần toàn app
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

const OccupancyComparisonChart = ({ areas: areasProp, occupancyData: occupancyDataProp }) => {
    // 2. Xử lý prop an toàn: fallback về rỗng / null nếu undefined
    const areas = areasProp || [];
    const occupancyData = occupancyDataProp || null;

    // 3. Trích xuất tên khu vực (labels) từ prop hoặc placeholder
    const areaNames = areas.length > 0 
        ? areas.map(a => a.name) 
        : ['Tầng trệt', 'Sân thượng', 'Phòng VIP 1'];

    // 4. Trích xuất dữ liệu % lấp đầy cho 3 mốc thời gian (hôm nay, hôm qua, tuần trước)
    const todayData = areas.length > 0 && occupancyData?.today
        ? areas.map(a => occupancyData.today[a.id] || 0)
        : [85, 60, 95];

    const yesterdayData = areas.length > 0 && occupancyData?.yesterday
        ? areas.map(a => occupancyData.yesterday[a.id] || 0)
        : [80, 58, 92];

    const lastWeekData = areas.length > 0 && occupancyData?.lastWeek
        ? areas.map(a => occupancyData.lastWeek[a.id] || 0)
        : [75, 55, 88];

    // 5. Cấu trúc dữ liệu biểu đồ (grouped bar - 3 cột cho mỗi khu vực)
    const data = {
        labels: areaNames,                    // trục X: tên các khu vực
        datasets: [
            {
                label: 'Hôm nay',
                data: todayData,
                backgroundColor: 'rgba(34, 197, 94, 0.9)',   // xanh lá đậm
                borderColor: 'rgb(34, 197, 94)',
                borderWidth: 1,
                borderRadius: 6,
                barPercentage: 0.7,               // độ rộng thanh so với khoảng cách
                categoryPercentage: 0.8,          // khoảng cách giữa các nhóm
            },
            {
                label: 'Hôm qua',
                data: yesterdayData,
                backgroundColor: 'rgba(59, 130, 246, 0.9)',  // xanh dương
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 1,
                borderRadius: 6,
                barPercentage: 0.7,
                categoryPercentage: 0.8,
            },
            {
                label: 'Tuần trước',
                data: lastWeekData,
                backgroundColor: 'rgba(147, 51, 234, 0.9)',  // tím
                borderColor: 'rgb(147, 51, 234)',
                borderWidth: 1,
                borderRadius: 6,
                barPercentage: 0.7,
                categoryPercentage: 0.8,
            },
        ],
    };

    // 6. Cấu hình options - grouped bar chart
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',                    // legend ở trên
                labels: {
                    usePointStyle: true,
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
                    callback: value => value + '%',
                    stepSize: 20,
                },
                grid: { color: 'rgba(0, 0, 0, 0.05)' }
            },
            x: {
                grid: { display: false }            // ẩn lưới dọc
            }
        },
    };

    return (
        // 7. Container với chiều cao cố định để chart responsive
        <div className="h-64">
            <Bar data={data} options={options} />
        </div>
    );
};

export default OccupancyComparisonChart;
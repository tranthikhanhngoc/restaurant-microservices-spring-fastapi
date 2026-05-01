import React from 'react';
import { Radar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
} from 'chart.js';

// Đăng ký chart components
ChartJS.register(
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
);


// Tạo màu cố định cho từng area để dễ phân biệt
const colors = [
    { bg: 'rgba(34, 197, 94, 0.2)', border: 'rgb(34, 197, 94)' },
    { bg: 'rgba(249, 115, 22, 0.2)', border: 'rgb(249, 115, 22)' },
    { bg: 'rgba(59, 130, 246, 0.2)', border: 'rgb(59, 130, 246)' },
    { bg: 'rgba(147, 51, 234, 0.2)', border: 'rgb(147, 51, 234)' },
    { bg: 'rgba(236, 72, 153, 0.2)', border: 'rgb(236, 72, 153)' },
];

const AreaComparisonRadarChart = ({ radarData: radarDataProp }) => {
    // Xử lý dữ liệu đầu vào (fallback về mảng rỗng nếu prop undefined/null)
    const radarData = radarDataProp || [];

    // data cho biểu đồ
    const datasets = radarData.length > 0
        ? radarData.map((area, index) => ({
            label: area.areaName,
            data: [area.occupancy, area.revenue, area.customerRating, area.peakHours, area.tableTurnover],
            backgroundColor: colors[index % colors.length].bg,
            borderColor: colors[index % colors.length].border,
            borderWidth: 2,
            pointBackgroundColor: colors[index % colors.length].border,
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: colors[index % colors.length].border,
        }))
        : [
            // Dữ liệu giả lập nếu không có dữ liệu đầu vào
            {
                label: 'Tầng trệt',
                data: [85, 78, 90, 75, 82],
                backgroundColor: 'rgba(34, 197, 94, 0.2)',
                borderColor: 'rgb(34, 197, 94)',
                borderWidth: 2,
                pointBackgroundColor: 'rgb(34, 197, 94)',
                pointBorderColor: '#fff',
            },
            {
                label: 'Sân thượng',
                data: [60, 65, 85, 55, 70],
                backgroundColor: 'rgba(249, 115, 22, 0.2)',
                borderColor: 'rgb(249, 115, 22)',
                borderWidth: 2,
                pointBackgroundColor: 'rgb(249, 115, 22)',
                pointBorderColor: '#fff',
            },
        ];
// dữ liệu biểu đồ
    const data = {
        labels: ['Tỷ lệ lấp đầy', 'Doanh thu', 'Đánh giá KH', 'Giờ cao điểm', 'Vòng quay bàn'],
        datasets: datasets,
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'bottom',
                labels: {
                    usePointStyle: true,
                    padding: 15,
                    font: {
                        size: 11,
                        weight: '600'
                    }
                }
            },
            tooltip: {
                callbacks: {
                    label: function (context) {
                        return `${context.dataset.label}: ${context.raw}%`;
                    }
                }
            }
        },
        scales: {
            r: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    stepSize: 20,
                    font: {
                        size: 10
                    },
                    callback: function (value) {
                        return value + '%';
                    }
                },
                pointLabels: {
                    font: {
                        size: 11,
                        weight: '500'
                    }
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.08)',
                },
                angleLines: {
                    color: 'rgba(0, 0, 0, 0.08)',
                }
            }
        },
    };

    return (
        <div className="h-72">
            <Radar data={data} options={options} />
        </div>
    );
};

export default AreaComparisonRadarChart;

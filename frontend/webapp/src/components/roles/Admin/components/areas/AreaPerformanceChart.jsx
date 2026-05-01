import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend
} from 'chart.js';

// 1. Đăng ký các thành phần cần thiết cho biểu đồ Doughnut (chỉ cần 1 lần toàn app)
ChartJS.register(ArcElement, Tooltip, Legend);

const AreaPerformanceChart = ({ percentage = 95 }) => {
    // 2. Dữ liệu biểu đồ Doughnut
    const data = {
        labels: ['Sử dụng', 'Trống'],                     // nhãn (không hiển thị vì legend ẩn)
        datasets: [
            {
                data: [percentage, 100 - percentage],      // giá trị: % sử dụng + phần còn lại
                backgroundColor: [
                    'rgb(34, 197, 94)',    // xanh lá - phần hoạt động/sử dụng
                    'rgb(147, 51, 234)',   // tím - phần trống/không hoạt động
                ],
                borderColor: [
                    'rgb(34, 197, 94)',
                    'rgb(147, 51, 234)',
                ],
                borderWidth: 0,                            // không viền giữa các phần
                cutout: '75%',                             // độ dày vòng tròn (75% → khá dày, đẹp)
            },
        ],
    };

    // 3. Cấu hình options - tối giản, tập trung vào hiển thị %
    const options = {
        responsive: true,
        maintainAspectRatio: true,          // giữ tỷ lệ (thường là 1:1 cho doughnut)
        plugins: {
            legend: {
                display: false,             // ẩn legend (vì chỉ 2 phần, đã rõ ràng)
            },
            tooltip: {
                enabled: true,              // bật tooltip khi hover (hiển thị giá trị)
            },
        },
        // Có thể thêm cutoutPercentage nếu muốn tùy chỉnh động, nhưng ở đây dùng cutout trong data
    };

    return (
        // 4. Wrapper relative để overlay text % lên giữa biểu đồ
        <div className="relative">
            {/* Biểu đồ Doughnut chính */}
            <Doughnut data={data} options={options} />

            {/* 5. Text overlay chính giữa - hiển thị % + nhãn */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                    <div className="text-4xl font-bold text-gray-800 dark:text-white">
                        {percentage}%
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Hoạt động
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AreaPerformanceChart;
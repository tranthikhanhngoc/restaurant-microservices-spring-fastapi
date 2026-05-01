import React, { useState, useEffect, useMemo } from 'react';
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
import { orderAPI } from '../../../../../services/orderAPI';
import { tablesAPI } from '../../../../../services/tableAPI';
import { Loader2 } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Bảng màu cho khu vực — mỗi khu vực 1 màu riêng biệt
const AREA_COLORS = [
    { bg: 'rgba(34, 197, 94, 0.75)', border: 'rgb(34, 197, 94)' },      // Xanh lá
    { bg: 'rgba(59, 130, 246, 0.75)', border: 'rgb(59, 130, 246)' },     // Xanh dương
    { bg: 'rgba(168, 85, 247, 0.75)', border: 'rgb(168, 85, 247)' },     // Tím
    { bg: 'rgba(249, 115, 22, 0.75)', border: 'rgb(249, 115, 22)' },     // Cam
    { bg: 'rgba(236, 72, 153, 0.75)', border: 'rgb(236, 72, 153)' },     // Hồng
    { bg: 'rgba(20, 184, 166, 0.75)', border: 'rgb(20, 184, 166)' },     // Teal
    { bg: 'rgba(245, 158, 11, 0.75)', border: 'rgb(245, 158, 11)' },     // Vàng cam
    { bg: 'rgba(99, 102, 241, 0.75)', border: 'rgb(99, 102, 241)' },     // Indigo
];

/**
 * AreaRevenueChart
 * 
 * - Lấy toàn bộ đơn DINE_IN từ order-service
 * - Map tableId → areaId qua table-service
 * - Nhóm doanh thu (pricing.totalAmount) theo khu vực
 * - Hiển thị biểu đồ cột nhóm (grouped bar) so sánh giữa các khu vực
 * - Cho phép chọn khoảng thời gian: Ngày / Tuần / Tháng
 */
const AreaRevenueChart = ({ areas = [] }) => {
    const [loading, setLoading] = useState(true);
    const [orders, setOrders] = useState([]);
    const [tableMap, setTableMap] = useState({});             // tableId → areaId
    const [period, setPeriod] = useState('month');            // mặc định 'month' để có nhiều dữ liệu hơn

    // Fetch đơn DINE_IN + bàn để map tableId → areaId
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                const [dineInRes, allTables] = await Promise.all([
                    orderAPI.getOrdersByType ? orderAPI.getOrdersByType('DINE_IN') : fetchDineInOrders(),
                    tablesAPI.getAll()
                ]);

                // Xử lý response wrapper: { data: [...] } hoặc trực tiếp [...]
                const dineInOrders = Array.isArray(dineInRes)
                    ? dineInRes
                    : (dineInRes?.data || []);

                setOrders(dineInOrders);

                // Build map: tableId → areaId
                const tMap = {};
                allTables.forEach(t => {
                    tMap[t.id] = t.areaId;
                });
                setTableMap(tMap);

            } catch (err) {
                console.error('AreaRevenueChart: Error fetching data', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // Fallback nếu orderAPI chưa có getOrdersByType (đã có sẵn rồi, giữ cho an toàn)
    const fetchDineInOrders = async () => {
        const res = await orderAPI.getOrdersByType('DINE_IN');
        return res?.data || res || [];
    };

    // Tính labels theo period
    const getTimeLabels = (period) => {
        const now = new Date();
        if (period === 'day') {
            // 7 ngày gần nhất
            const labels = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(d.getDate() - i);
                labels.push(d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }));
            }
            return labels;
        }
        if (period === 'week') {
            // 4 tuần gần nhất
            return ['Tuần T-3', 'Tuần T-2', 'Tuần trước', 'Tuần này'];
        }
        // month — 6 tháng gần nhất
        const labels = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            labels.push(d.toLocaleDateString('vi-VN', { month: 'short', year: 'numeric' }));
        }
        return labels;
    };

    // Kiểm tra 1 đơn thuộc bucket thời gian nào
    const getTimeBucket = (orderDate, period) => {
        const now = new Date();
        const d = new Date(orderDate);

        if (period === 'day') {
            return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
        }

        if (period === 'week') {
            const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
            const weekIndex = Math.floor(diffDays / 7);
            if (weekIndex === 0) return 'Tuần này';
            if (weekIndex === 1) return 'Tuần trước';
            if (weekIndex === 2) return 'Tuần T-2';
            if (weekIndex === 3) return 'Tuần T-3';
            return null; // ngoài phạm vi
        }

        // month
        return d.toLocaleDateString('vi-VN', { month: 'short', year: 'numeric' });
    };

    // Lọc đơn theo phạm vi thời gian
    const filterOrdersByPeriod = (orders, period) => {
        const now = new Date();

        if (period === 'day') {
            const cutoff = new Date(now);
            cutoff.setDate(cutoff.getDate() - 7);
            return orders.filter(o => new Date(o.createdAt) >= cutoff);
        }

        if (period === 'week') {
            const cutoff = new Date(now);
            cutoff.setDate(cutoff.getDate() - 28);
            return orders.filter(o => new Date(o.createdAt) >= cutoff);
        }

        // month — 6 tháng
        const cutoff = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return orders.filter(o => new Date(o.createdAt) >= cutoff);
    };

    // Chỉ đếm đơn đã thanh toán
    const isPaid = (o) => {
        const oStatus = (o.orderStatus || '').toUpperCase();
        const pStatus = (o.paymentStatus || '').toUpperCase();
        return ['PAID', 'CLOSED', 'COMPLETED'].includes(oStatus) || pStatus === 'PAID';
    };

    // Tính chartData
    const chartData = useMemo(() => {
        if (areas.length === 0 || orders.length === 0) return null;

        const labels = getTimeLabels(period);
        const filteredOrders = filterOrdersByPeriod(orders, period);

        // Chỉ lấy đơn đã thanh toán + có tableId
        const validOrders = filteredOrders.filter(o =>
            isPaid(o) &&
            o.restaurantDetails?.tableId &&
            tableMap[o.restaurantDetails.tableId]
        );

        // Mỗi khu vực => 1 dataset (1 màu riêng). Dữ liệu: mảng doanh thu theo từng label time
        const datasets = areas.map((area, idx) => {
            const color = AREA_COLORS[idx % AREA_COLORS.length];

            // Tính doanh thu theo từng time bucket
            const data = labels.map(label => {
                const areaOrders = validOrders.filter(o => {
                    const areaId = tableMap[o.restaurantDetails.tableId];
                    const bucket = getTimeBucket(o.createdAt, period);
                    return areaId === area.id && bucket === label;
                });

                // Tổng totalAmount (đã là number hoặc string)
                const total = areaOrders.reduce((sum, o) => {
                    const amount = parseFloat(o.pricing?.totalAmount || o.pricing?.subtotal || 0);
                    return sum + amount;
                }, 0);

                return total;
            });

            return {
                label: area.name,
                data,
                backgroundColor: color.bg,
                borderColor: color.border,
                borderWidth: 1,
                borderRadius: 6,
                barPercentage: 0.8,
                categoryPercentage: 0.7,
            };
        });

        return { labels, datasets };
    }, [areas, orders, tableMap, period]);

    // Chart options — grouped bar (không stacked)
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false,
        },
        plugins: {
            legend: {
                display: true,
                position: 'top',
                labels: {
                    usePointStyle: true,
                    pointStyle: 'rectRounded',
                    padding: 16,
                    font: { size: 11, weight: '600' }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(17, 24, 39, 0.9)',
                titleFont: { size: 12, weight: '600' },
                bodyFont: { size: 11 },
                padding: 12,
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: 1,
                cornerRadius: 8,
                callbacks: {
                    label: (context) => {
                        const value = context.parsed.y;
                        if (value >= 1000000) {
                            return `${context.dataset.label}: ${(value / 1000000).toFixed(1)} triệu VNĐ`;
                        }
                        if (value >= 1000) {
                            return `${context.dataset.label}: ${(value / 1000).toFixed(0)}K VNĐ`;
                        }
                        return `${context.dataset.label}: ${value.toLocaleString('vi-VN')} VNĐ`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: {
                    font: { size: 11, weight: '500' },
                    color: '#6b7280'
                }
            },
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(0, 0, 0, 0.04)',
                    drawBorder: false,
                },
                ticks: {
                    font: { size: 11 },
                    color: '#9ca3af',
                    callback: (value) => {
                        if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M';
                        if (value >= 1000) return (value / 1000).toFixed(0) + 'K';
                        return value;
                    }
                }
            },
        },
    };

    // Kiểm tra dữ liệu rỗng
    const hasData = chartData && chartData.datasets.some(ds => ds.data.some(v => v > 0));

    return (
        <div>
            {/* Tab chọn khoảng thời gian */}
            <div className="flex items-center gap-1.5 mb-4">
                {[
                    { key: 'day', label: 'Ngày' },
                    { key: 'week', label: 'Tuần' },
                    { key: 'month', label: 'Tháng' }
                ].map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setPeriod(key)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            period === key
                                ? 'bg-purple-500 text-white shadow-md shadow-purple-200'
                                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* Chart */}
            <div className="h-72">
                {loading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                    </div>
                ) : !hasData ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <svg className="w-12 h-12 mb-2 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        <p className="text-sm font-medium">Chưa có dữ liệu doanh thu</p>
                        <p className="text-xs mt-1">Đơn DINE_IN đã thanh toán sẽ hiển thị ở đây</p>
                    </div>
                ) : (
                    <Bar data={chartData} options={options} />
                )}
            </div>
        </div>
    );
};

export default AreaRevenueChart;
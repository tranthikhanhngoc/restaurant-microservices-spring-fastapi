import React, { useState, useEffect, useCallback } from 'react';
import { orderAPI } from '../../../../services/orderAPI';
import { Utensils, Timer, Award, CheckCircle2 } from 'lucide-react';
import { toast } from '../../../../utils/toast';
import { startOfDay, endOfDay, isWithinInterval, startOfMonth } from 'date-fns';
import DailyStatusTable from '../../../shared/DailyStatusTable';

const ChefReportsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateFilter, setDateFilter] = useState('TODAY');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const userStr = localStorage.getItem('user');
            if (!userStr) return;
            const user = JSON.parse(userStr);
            const chefId = user.userId || user.id || user.sub;
            if (!chefId) return;

            // Fetch all orders from relevant statuses
            const statuses = [
                'OPENING', 'PAYMENT_WAITING', 'PAID', 'CLOSED',
                'PREPARING', 'READY_FOR_DELIVERY', 'READY_AT_COUNTER',
                'ASSIGNING', 'PICKING_UP', 'SHIPPING', 'DELIVERED',
                'COMPLETED', 'CANCELLED', 'CONFIRMED_BY_RECEPTION'
            ];

            const results = await Promise.allSettled(
                statuses.map(status => orderAPI.getOrdersByStatus(status))
            );

            const extract = (res) => (res.status === 'fulfilled' ? (res.value?.data || res.value || []) : []);
            let merged = results.flatMap(extract);

            // Dedup
            const seen = new Set();
            merged = merged.filter(o => {
                if (seen.has(o.id)) return false;
                seen.add(o.id);
                return true;
            });

            // Date filtering boundaries
            const now = new Date();
            let startD = startOfDay(now);
            let endD = endOfDay(now);
            if (dateFilter === 'THIS_MONTH') {
                startD = startOfMonth(now);
            }
            const isAll = dateFilter === 'ALL';
            const interval = isAll ? null : { start: startD, end: endD };

            const COOKED_STATUSES = new Set(['COOKING', 'READY', 'SERVING', 'COMPLETED', 'CANCELLED']);
            const FLAT_DONE_STATUSES = new Set([
                'READY_FOR_DELIVERY', 'READY_AT_COUNTER', 'ASSIGNING', 'PICKING_UP', 'SHIPPING', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'PAID', 'CLOSED'
            ]);

            let totalItems = 0;
            let cookedOrdersCount = 0;
            const dishCounts = {}; // { dishName: count }
            const ordersParticipated = new Set();

            merged.forEach(o => {
                // 1. Process Dine-in Rounds
                if (Array.isArray(o.orderRounds) && o.orderRounds.length > 0) {
                    o.orderRounds.forEach(round => {
                        // Filter by Chef and Status
                        const handledByThisChef = round.chef && (round.chef.id === chefId || round.chef.userId === chefId);
                        if (!handledByThisChef || !COOKED_STATUSES.has(round.status)) return;

                        // Filter by Date
                        const date = new Date(round.readyAt || round.completedAt || round.cookingAt || round.createdAt);
                        if (!isAll && !isWithinInterval(date, interval)) return;

                        // Tally items
                        (round.items || []).forEach(item => {
                            if (item.itemStatus === 'CANCELLED') return;
                            const qty = item.quantity || 1;
                            totalItems += qty;
                            dishCounts[item.name] = (dishCounts[item.name] || 0) + qty;
                        });
                        ordersParticipated.add(o.id);
                    });
                }
                // 2. Process Delivery/Takeaway
                else if (Array.isArray(o.items) && o.items.length > 0) {
                    // For flattened orders, we check if the order reached a "done" state for the kitchen
                    if (!FLAT_DONE_STATUSES.has(o.orderStatus)) return;

                    // Note: In flattened orders, there might not be a specific chefId per item if it's not round-based,
                    // but usually, if the chef is viewing history, they handle these too.
                    // If your backend assigns a chef to the whole flat order, check it here.
                    // For now, matching history logic: if no rounds, we show it if status is reached.
                    
                    const date = new Date(o.updatedAt || o.createdAt);
                    if (!isAll && !isWithinInterval(date, interval)) return;

                    (o.items || []).forEach(item => {
                        if (item.itemStatus === 'CANCELLED') return;
                        const qty = item.quantity || 1;
                        totalItems += qty;
                        dishCounts[item.name] = (dishCounts[item.name] || 0) + qty;
                    });
                    ordersParticipated.add(o.id);
                }
            });

            const sortedDishes = Object.entries(dishCounts)
                .map(([name, quantity]) => ({ name, quantity }))
                .sort((a, b) => b.quantity - a.quantity);

            setData({
                totalItemsCooked: totalItems,
                totalCompletedOrders: ordersParticipated.size,
                mostCookedDishName: sortedDishes[0]?.name || "N/A",
                mostCookedDishQuantity: sortedDishes[0]?.quantity || 0,
                itemsCooked: sortedDishes
            });
        } catch (error) {
            console.error('Error calculating chef stats:', error);
            toast.error("Không thể tổng hợp báo cáo hiệu suất");
        } finally {
            setLoading(false);
        }
    }, [dateFilter]);

    useEffect(() => {
        fetchData();
    }, [dateFilter]);

    if (loading && !data) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-admin-primary-500"></div>
            </div>
        );
    }

    const reportRows = [
        {
            icon: Utensils,
            label: "Tổng món nấu xong",
            value: data?.totalItemsCooked || 0,
            unit: "món",
            description: "Tổng số lượng món ăn đã hoàn thành và đánh dấu 'Sẵn sàng phục vụ'",
            colorClass: "bg-blue-50 text-blue-600"
        },
        {
            icon: CheckCircle2,
            label: "Đơn đã hoàn thành",
            value: data?.totalCompletedOrders || 0,
            unit: "đơn",
            description: "Số lượng đơn hàng bạn đã tham gia thực hiện chế biến thành công",
            colorClass: "bg-indigo-50 text-indigo-600"
        },
        {
            icon: Award,
            label: "Món làm nhiều nhất",
            value: data?.mostCookedDishName || "N/A",
            unit: `(${data?.mostCookedDishQuantity || 0} lần)`,
            description: "Tên món ăn bạn đã chuẩn bị nhiều nhất trong khoảng thời gian này",
            colorClass: "bg-green-50 text-green-600",
            valueClass: "text-green-700"
        },
        {
            icon: Timer,
            label: "Hiệu suất chế biến",
            value: (data?.totalItemsCooked > 0) ? (data.totalItemsCooked / 8).toFixed(1) : 0,
            unit: "món/giờ",
            description: "Ước tính số lượng món hoàn thành trung bình mỗi giờ làm việc",
            colorClass: "bg-orange-50 text-orange-600"
        }
    ];

    return (
        <div className="space-y-6">
            {/* Header Filters */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-500">Thời gian:</span>
                    <select 
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="bg-white border border-gray-200 text-gray-700 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-admin-primary-500 shadow-sm transition-all cursor-pointer"
                    >
                        <option value="TODAY">Hôm nay</option>
                        <option value="THIS_MONTH">Tháng này</option>
                        <option value="ALL">Tất cả</option>
                    </select>
                </div>
            </div>

            {/* Main Daily Stats Table */}
            <DailyStatusTable 
                rows={reportRows} 
                title="Báo cáo hiệu năng chế biến"
                subtitle="Thống kê dựa trên sản lượng món ăn hoàn thành và tốc độ xử lý"
                footerNote="Sản lượng chế biến là chỉ số chính để đánh giá khối lượng công việc. Hãy đảm bảo cập nhật trạng thái 'Sẵn sàng' ngay khi nấu xong."
                footerIcon={Utensils}
            />

            {/* Detailed Items Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-800">Chi tiết sản lượng món</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-orange-50/50 text-gray-600 text-sm">
                            <tr>
                                <th className="p-4 font-semibold">Tên Món</th>
                                <th className="p-4 font-semibold text-right">Số lượng cung cấp</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {data?.itemsCooked && data.itemsCooked.length > 0 ? (
                                data.itemsCooked.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                                        <td className="p-4 text-gray-800 font-medium">{item.name}</td>
                                        <td className="p-4 text-right">
                                            <span className="inline-block bg-orange-100 text-orange-700 px-3 py-1 rounded-lg font-bold">
                                                {item.quantity}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="2" className="p-8 text-center text-gray-500">
                                        Chưa có dữ liệu nấu trong thời gian này
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ChefReportsPage;

import React, { useState, useEffect, useCallback } from 'react';
import { orderAPI } from '../../../../services/orderAPI';
import { ShoppingBag, Users, Award, TrendingUp } from 'lucide-react';
import { toast } from '../../../../utils/toast';
import { startOfDay, endOfDay, isWithinInterval, startOfMonth } from 'date-fns';
import DailyStatusTable from '../../../shared/DailyStatusTable';

const WaiterReportsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateFilter, setDateFilter] = useState('TODAY');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const userStr = localStorage.getItem('user');
            if (!userStr) return;
            const user = JSON.parse(userStr);
            const waiterId = user.userId || user.id || user.sub;
            if (!waiterId) return;

            // Fetch orders from statuses where waiters might have participated
            const statuses = [
                'OPENING', 'PAYMENT_WAITING', 'PAID', 'CLOSED',
                'PREPARING', 'READY_FOR_DELIVERY', 'READY_AT_COUNTER',
                'SHIPPING', 'DELIVERED', 'COMPLETED'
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

            const SERVED_STATUSES = new Set(['CONFIRMED', 'READY', 'SERVING', 'COMPLETED', 'PAID', 'CLOSED']);

            let totalItems = 0;
            let totalRevenue = 0;
            const dishCounts = {};
            let handledRoundsCount = 0;

            const isMatch = (val, targetId) => {
                if (!val) return false;
                if (typeof val === 'object') {
                    const sid = val.id || val.userId || val.sub || val.clerkId;
                    return String(sid) == String(targetId);
                }
                return String(val) == String(targetId);
            };

            merged.forEach(o => {
                const type = (o.orderType || '').toUpperCase();
                if (type === 'DINE_IN' && Array.isArray(o.orderRounds)) {
                    o.orderRounds.forEach(round => {
                        // Waiter performance is tracked via confirmedBy (for turns) and servedBy (for items)
                        const handledByThisWaiter = isMatch(round.confirmedBy, waiterId) || 
                                                  isMatch(round.servedBy, waiterId) ||
                                                  isMatch(round.waiter, waiterId) || 
                                                  isMatch(round.servingStaff, waiterId) ||
                                                  isMatch(round.processedBy, waiterId);
                        
                        const rStatus = (round.status || '').toUpperCase();
                        if (!handledByThisWaiter || !SERVED_STATUSES.has(rStatus)) return;

                        const date = new Date(round.completedAt || round.readyAt || round.confirmedAt || round.updatedAt || round.createdAt);
                        if (!isAll && !isWithinInterval(date, interval)) return;

                        handledRoundsCount++;
                        (round.items || []).forEach(item => {
                            if ((item.itemStatus || '').toUpperCase() === 'CANCELLED') return;
                            const price = Number(item.price || item.unitPrice || 0);
                            const qty = Number(item.quantity || 1);
                            totalItems += qty;
                            totalRevenue += price * qty;
                            dishCounts[item.name] = (dishCounts[item.name] || 0) + qty;
                        });
                    });
                }
            });

            const sortedDishes = Object.entries(dishCounts)
                .map(([name, quantity]) => ({ name, quantity }))
                .sort((a, b) => b.quantity - a.quantity);

            setData({
                totalItemsServed: totalItems,
                totalRoundsServed: handledRoundsCount,
                totalRevenue: totalRevenue,
                itemsServed: sortedDishes
            });
        } catch (error) {
            console.error('Error calculating waiter stats:', error);
            toast.error("Không thể tổng hợp báo cáo phục vụ");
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
            icon: ShoppingBag,
            label: "Tổng món phục vụ",
            value: data?.totalItemsServed || 0,
            unit: "món",
            description: "Số lượng đĩa món ăn/đồ uống đã mang ra phục vụ tại bàn",
            colorClass: "bg-blue-50 text-blue-600"
        },
        {
            icon: Award,
            label: "Lượt gọi món",
            value: data?.totalRoundsServed || 0,
            unit: "lượt",
            description: "Số lượt order món bạn đã xác nhận cho khách",
            colorClass: "bg-indigo-50 text-indigo-600"
        },
        {
            icon: TrendingUp,
            label: "Doanh thu mang lại",
            value: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(data?.totalRevenue || 0),
            description: "Tổng giá trị thành tiền của các món bạn đã phục vụ",
            colorClass: "bg-green-50 text-green-600",
            valueClass: "text-green-700"
        },
        {
            icon: Users,
            label: "Hiệu suất phục vụ",
            value: (data?.totalItemsServed > 0 && data?.totalRoundsServed > 0) 
                    ? (data.totalItemsServed / data.totalRoundsServed).toFixed(1) 
                    : 0,
            unit: "món/lượt",
            description: "Trung bình số món phục vụ được trên mỗi lượt gọi món",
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
                title="Báo cáo hiệu suất cá nhân"
                subtitle="Dữ liệu được thống kê dựa trên lượt phục vụ và món ăn bạn đã chuẩn bị"
                footerNote="Số liệu này là căn cứ để tính thưởng hiệu suất cuối tháng. Vui lòng đảm bảo bạn luôn xác nhận món ngay khi phục vụ xong."
                footerIcon={Award}
            />

            {/* Detailed Items Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-800">Chi tiết món đã phục vụ</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 text-gray-600 text-sm">
                            <tr>
                                <th className="p-4 font-semibold">Tên Món</th>
                                <th className="p-4 font-semibold text-right">Số lượng</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {data?.itemsServed && data.itemsServed.length > 0 ? (
                                data.itemsServed.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                        <td className="p-4 text-gray-800 font-medium">{item.name}</td>
                                        <td className="p-4 text-right">
                                            <span className="inline-block bg-admin-primary-50 text-admin-primary-700 px-3 py-1 rounded-lg font-semibold">
                                                {item.quantity}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="2" className="p-8 text-center text-gray-500">
                                        Chưa có dữ liệu phục vụ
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

export default WaiterReportsPage;

import React, { useState, useEffect, useCallback } from 'react';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import { Truck, CheckCircle2, XCircle, DollarSign, Timer } from 'lucide-react';
import { toast } from '../../../../utils/toast';
import { startOfDay, endOfDay, isWithinInterval, startOfMonth } from 'date-fns';
import DailyStatusTable from '../../../shared/DailyStatusTable';

const ShipperReportsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateFilter, setDateFilter] = useState('TODAY');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const userStr = localStorage.getItem('user');
            if (!userStr) return;
            const user = JSON.parse(userStr);
            const staffId = user.userId || user.id || user.sub;
            if (!staffId) return;

            const isMatch = (val, targetId) => {
                if (!val) return false;
                if (typeof val === 'object') {
                    const sid = val.id || val.userId || val.sub || val.clerkId;
                    return String(sid) == String(targetId);
                }
                return String(val) == String(targetId);
            };

            const res = await shippingRestAPI.getHistoryByDriver(staffId);
            const raw = res?.data?.data || res?.data || res || [];

            // Date filtering boundaries
            const now = new Date();
            let startD = startOfDay(now);
            let endD = endOfDay(now);
            if (dateFilter === 'THIS_MONTH') {
                startD = startOfMonth(now);
            }
            const isAll = dateFilter === 'ALL';
            const interval = isAll ? null : { start: startD, end: endD };

            let deliveredCount = 0;
            let failedCount = 0;
            let totalFees = 0;
            let totalCod = 0;
            let totalDurationMs = 0;
            let ordersWithDuration = 0;

            raw.forEach(o => {
                const date = new Date(o.updatedAt || o.createdAt);
                if (!isAll && !isWithinInterval(date, interval)) return;

                const status = (o.status || '').toUpperCase();
                if (status === 'DELIVERED' || status === 'COMPLETED' || status === 'SUCCESS') {
                    deliveredCount++;
                    totalFees += Number(o.shippingFee || 0);
                    totalCod += Number(o.codAmount || 0);

                    // Calculate duration if possible
                    if (o.createdAt && o.updatedAt) {
                        const start = new Date(o.createdAt);
                        const end = new Date(o.updatedAt);
                        const diff = end - start;
                        if (diff > 0 && diff < 86400000) { // filter out unrealistic durations > 24h
                            totalDurationMs += diff;
                            ordersWithDuration++;
                        }
                    }
                } else if (status === 'FAILED' || status === 'CANCELLED') {
                    failedCount++;
                }
            });

            const avgMinutes = ordersWithDuration > 0 
                ? Math.round(totalDurationMs / (ordersWithDuration * 60000))
                : 0;

            setData({
                totalOrdersDelivered: deliveredCount,
                totalOrdersFailed: failedCount,
                totalShippingFees: totalFees,
                totalCodCollected: totalCod,
                averageDeliveryMinutes: avgMinutes
            });
        } catch (error) {
            console.error('Error calculating shipper stats:', error);
            toast.error("Không thể tổng hợp báo cáo giao hàng");
        } finally {
            setLoading(false);
        }
    }, [dateFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (loading && !data) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-admin-primary-500"></div>
            </div>
        );
    }

    const reportRows = [
        {
            icon: CheckCircle2,
            label: "Đơn hàng đã giao",
            value: data?.totalOrdersDelivered || 0,
            unit: "đơn",
            description: "Số lượng đơn hàng bạn đã bàn giao thành công đến tay khách",
            colorClass: "bg-green-50 text-green-600"
        },
        {
            icon: XCircle,
            label: "Đơn hàng thất bại",
            value: data?.totalOrdersFailed || 0,
            unit: "đơn",
            description: "Số lượng đơn giao không thành công (hủy đơn, không liên lạc được...)",
            colorClass: "bg-red-50 text-red-600"
        },
        {
            icon: DollarSign,
            label: "Tổng thu nhập (Ship)",
            value: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(data?.totalShippingFees || 0),
            description: "Tổng phí vận chuyển bạn đã tích lũy được (thực nhận)",
            colorClass: "bg-blue-50 text-blue-600",
            valueClass: "text-blue-700"
        },
        {
            icon: DollarSign,
            label: "Tiền thu hộ (COD)",
            value: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(data?.totalCodCollected || 0),
            description: "Tổng tiền mặt bạn đã thu từ khách (cần bàn giao lại cho nhà hàng)",
            colorClass: "bg-orange-50 text-orange-600",
            valueClass: "text-orange-700"
        },
        {
            icon: Timer,
            label: "Thời gian trung bình",
            value: data?.averageDeliveryMinutes || 0,
            unit: "phút/đơn",
            description: "Thời gian trung bình thực tế từ lúc nhận đơn đến khi giao xong",
            colorClass: "bg-indigo-50 text-indigo-600"
        }
    ];

    return (
        <div className="space-y-6">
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

            <DailyStatusTable 
                title="Báo Cáo Hiệu Suất Giao Hàng"
                subtitle="Theo dõi thu nhập và số lượng đơn giao trong ca của shipper"
                rows={reportRows}
                footerNote="Dữ liệu này được đối soát dựa trên các đơn hàng đã chuyển sang trạng thái 'Đã giao hàng' trên ứng dụng của bạn."
                footerIcon={Truck}
            />
        </div>
    );
};

export default ShipperReportsPage;

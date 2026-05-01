import React, { useState, useEffect, useCallback } from 'react';
import { Clock, FileText, DollarSign } from 'lucide-react';
import { tablesAPI } from '../../../../../services/tableAPI';
import { orderAPI } from '../../../../../services/orderAPI';

const StatsSection = () => {
    const [tablesInUse, setTablesInUse] = useState({ current: 0, total: 0, percentage: 0 });
    const [waitingCount, setWaitingCount] = useState(0);
    const [newOrders, setNewOrders] = useState(0);
    const [todayRevenue, setTodayRevenue] = useState(0);

    const fetchStats = useCallback(async () => {
        const [tablesRes, ordersRes] = await Promise.allSettled([
            tablesAPI.getAll(),
            orderAPI.getOrdersByStatus('PENDING_RECEPTION'),
        ]);

        // Bàn đang dùng
        if (tablesRes.status === 'fulfilled') {
            const raw = tablesRes.value;
            const arr = Array.isArray(raw) ? raw : (raw?.data || raw?.content || []);
            const inUse = arr.filter(t => t.status === 'OCCUPIED' || t.status === 'IN_USE').length;
            const total = arr.length || 1;
            setTablesInUse({ current: inUse, total, percentage: Math.round((inUse / total) * 100) });
        }

        // Đặt bàn hôm nay (bỏ requireService vì có thể không có reservationAPI)
        // setWaitingCount(0); // default

        // Đơn mới (PENDING_RECEPTION)
        if (ordersRes.status === 'fulfilled') {
            const orders = ordersRes.value?.data || ordersRes.value || [];
            const arr = Array.isArray(orders) ? orders : [];
            setNewOrders(arr.length);
        }

        // Doanh thu hôm nay: lấy từ orders PAID hôm nay 
        try {
            const paidRes = await orderAPI.getOrdersByStatus('PAID');
            const paidOrders = paidRes?.data || paidRes || [];
            const arr = Array.isArray(paidOrders) ? paidOrders : [];
            const today = new Date().setHours(0, 0, 0, 0);
            const revenue = arr
                .filter(o => new Date(o.updatedAt || o.createdAt).setHours(0, 0, 0, 0) === today)
                .reduce((sum, o) => sum + parseFloat(o.pricing?.totalAmount || o.totalAmount || 0), 0);
            setTodayRevenue(revenue);
        } catch {}
    }, []);

    useEffect(() => {
        fetchStats();
        const iv = setInterval(fetchStats, 15000);
        return () => clearInterval(iv);
    }, [fetchStats]);

    const progressDots = Array.from({ length: 10 }, (_, i) => i < Math.round(newOrders / Math.max(1, newOrders) * 10));

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

            {/* 1. Bàn đang sử dụng */}
            <div className="bg-white rounded-2xl shadow-sm border border-admin-primary-100 p-5">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-medium leading-tight">Bàn đang sử dụng</p>
                        <div className="flex items-baseline gap-1 mt-1">
                            <span className="text-3xl font-extrabold text-admin-primary-600">{tablesInUse.current}</span>
                            <span className="text-base text-gray-400 font-medium">/{tablesInUse.total}</span>
                        </div>
                        <p className="text-xs text-admin-primary-500 font-medium mt-1">{tablesInUse.percentage}% công suất</p>
                    </div>
                    <div className="relative w-12 h-12 flex-shrink-0">
                        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                            <circle cx="24" cy="24" r="20" stroke="#cffafe" strokeWidth="4" fill="none" />
                            <circle cx="24" cy="24" r="20" stroke="#06b6d4" strokeWidth="4" fill="none"
                                strokeDasharray={`${tablesInUse.percentage * 1.257} 125.7`} strokeLinecap="round" />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-admin-primary-700">
                            {tablesInUse.percentage}%
                        </span>
                    </div>
                </div>
            </div>

            {/* 2. Khách chờ Check-in */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-medium leading-tight">Khách chờ Check-in</p>
                        <p className="text-3xl font-extrabold mt-1 text-amber-500">{waitingCount}</p>
                        <p className="text-xs text-gray-400 mt-1">đặt bàn hôm nay</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-amber-500 bg-amber-50 flex-shrink-0">
                        <Clock className="w-5 h-5" />
                    </div>
                </div>
            </div>

            {/* 3. Đơn mới */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 font-medium leading-tight">Đơn đặt mới</p>
                        <p className="text-3xl font-extrabold mt-1 text-violet-600">{newOrders}</p>
                        <div className="mt-2 flex gap-1">
                            {Array.from({ length: 10 }, (_, i) => (
                                <div key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.min(10, newOrders) ? 'bg-violet-500' : 'bg-gray-200'}`} />
                            ))}
                        </div>
                    </div>
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-violet-600 bg-violet-50 flex-shrink-0 ml-2">
                        <FileText className="w-5 h-5" />
                    </div>
                </div>
            </div>

            {/* 4. Doanh thu tạm tính */}
            <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-xs text-gray-500 font-medium leading-tight">Doanh thu hôm nay</p>
                        <p className="text-2xl font-extrabold mt-1 text-emerald-600 leading-tight">
                            {todayRevenue > 0 ? `${todayRevenue.toLocaleString('vi-VN')}₫` : '—'}
                        </p>
                        <p className="text-xs text-emerald-500 font-medium mt-1">từ đơn đã thanh toán</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-emerald-600 bg-emerald-50 flex-shrink-0">
                        <DollarSign className="w-5 h-5" />
                    </div>
                </div>
            </div>

        </div>
    );
};

export default StatsSection;
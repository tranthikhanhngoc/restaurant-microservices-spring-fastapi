import React, { useState, useEffect, useCallback } from 'react';
import paymentAPI from '../../../../services/paymentAPI';
import { orderAPI } from '../../../../services/orderAPI';
import { reservationsAPI } from '../../../../services/reservationAPI';
import chatAPI from '../../../../services/chatsocketAPI';
import { DollarSign, FileText, CheckCircle2, XCircle, MessageSquare, Truck } from 'lucide-react';
import { toast } from '../../../../utils/toast';
import { startOfDay, endOfDay, isWithinInterval, startOfMonth } from 'date-fns';
import DailyStatusTable from '../../../shared/DailyStatusTable';

const ReceptionistReportsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateFilter, setDateFilter] = useState('TODAY');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const userStr = localStorage.getItem('user');
            if (!userStr) return;
            const user = JSON.parse(userStr);
            const myId = String(user.userId || user.id || user.sub);
            if (!myId || myId === 'undefined') return;

            // 0. Helper: Resilient ID matching
            const isMe = (val) => {
                if (!val) return false;
                let sid = '';
                if (typeof val === 'object') {
                    sid = String(val.id || val.userId || val.sub || val.clerkId || '');
                } else {
                    sid = String(val);
                }
                // Match either exact ID or ID without potential 'user_' prefix
                return sid === myId || sid.replace('user_', '') === myId.replace('user_', '');
            };

            // 1. Fetch from multiple sources
            const [paymentsRes, reservationsRes, ordersRes, chatRes] = await Promise.allSettled([
                paymentAPI.getAllPayments(),
                reservationsAPI.getAll(),
                orderAPI.getAllOrders(),
                chatAPI.conversations.getAll()
            ]);

            const rawPayments = paymentsRes.status === 'fulfilled' ? (paymentsRes.value?.data || paymentsRes.value || []) : [];
            const rawReservations = reservationsRes.status === 'fulfilled' ? (reservationsRes.value?.data || reservationsRes.value || []) : [];
            const rawOrders = ordersRes.status === 'fulfilled' ? (ordersRes.value?.data || ordersRes.value || []) : [];
            const threads = chatRes.status === 'fulfilled' ? (chatRes.value || []) : [];

            // 2. Date filtering boundaries
            const now = new Date();
            let startD = startOfDay(now);
            let endD = endOfDay(now);
            if (dateFilter === 'THIS_MONTH') startD = startOfMonth(now);
            const isAll = dateFilter === 'ALL';
            const interval = isAll ? null : { start: startD, end: endD };

            const isDateMatch = (dateStr) => {
                if (isAll) return true;
                if (!dateStr) return false;
                const d = new Date(dateStr);
                return !isNaN(d.getTime()) && isWithinInterval(d, interval);
            };

            // 3. Process Orders First (Source of Truth for IDs)
            let onlineConfirmations = 0;
            let shipperHandovers = 0;
            let posTurns = 0;
            let createdOrders = 0;
            let canceledOrders = 0;
            let servicedTurns = 0;
            
            // Map to track order to staff links for payment fallback
            const orderToStaffMap = new Map();

            rawOrders.forEach(o => {
                const date = o.updatedAt || o.createdAt;
                const matchesDate = isDateMatch(date);

                const type = (o.orderType || o.restaurantDetails?.type || o.type || '').toUpperCase();
                const status = (o.orderStatus || '').toUpperCase();

                // Detailed involvement detection
                const rd = o.restaurantDetails || {};
                const confirmedByMe = isMe(rd.receptionistId) || isMe(rd.confirmedBy) || isMe(rd.receptionistStaffId);
                const assignedToMe = isMe(o.staffId) || isMe(o.receptionistId) || isMe(rd.receptionistId);
                const handedOverByMe = isMe(rd.handedOverBy) || isMe(rd.assignedShipperBy);
                const cancelledByMe = isMe(rd.cancelledBy) || (status === 'CANCELLED' && isMe(o.updatedBy));
                
                // Active involvement check: if I handled this order in any significant way
                const wasIInvolved = confirmedByMe || assignedToMe || handedOverByMe || cancelledByMe;

                if (matchesDate && wasIInvolved) {
                    // Update fallback map for payment attribution
                    orderToStaffMap.set(o.id || o._id, true);
                    servicedTurns++;

                    // Metric categorization based on OrderType (Align with serving pages)
                    if (type === 'DELIVERY' || type === 'ONLINE' || (type === '' && (o.source === 'WEB' || o.source === 'APP'))) {
                        // Online Confirmations (Web/App)
                        if (status !== 'PENDING_RECEPTION') {
                            onlineConfirmations++;
                        }
                    } else if (type === 'TAKEAWAY' || (type === '' && o.source === 'TAKEAWAY')) {
                        // Đơn tạo tại quầy (Takeaway)
                        createdOrders++;
                    } else if (type === 'DINE_IN' || (type === '' && o.source === 'IN_RESTAURANT')) {
                        // Phục vụ tại quầy (Dine-in turns)
                        posTurns++;
                    }

                    // Metric: Shipper Handover
                    const isShipped = ['SHIPPING', 'DELIVERING', 'COMPLETED', 'DELIVERED'].includes(status);
                    if (isShipped && (handedOverByMe || confirmedByMe) && rd.shipperId) {
                        shipperHandovers++;
                    }

                    // Metric: Cancellations
                    if (status === 'CANCELLED' && cancelledByMe) {
                        canceledOrders++;
                    }
                }
            });

            // 4. Process Payments (Revenue & Settlement)
            let ordersHandled = 0;
            let revenueHandled = 0;

            rawPayments.forEach(p => {
                if (!isDateMatch(p.createdAt || p.paymentDate || p.updatedAt)) return;

                const status = (p.status || '').toUpperCase();
                if (status === 'SUCCESS' || status === 'PAID' || status === 'COMPLETED') {
                    const processedByMe = isMe(p.staffId) || isMe(p.processedBy) || isMe(p.cashierId);
                    const orderInvolved = orderToStaffMap.has(p.orderId);

                    // If I processed payment OR if I was the primary receptionist for the order and payment has no staff
                    if (processedByMe || (orderInvolved && !p.staffId)) {
                        ordersHandled++;
                        revenueHandled += Number(p.amount || 0);
                    }
                }
            });

            // 5. Process Reservations
            let checkIns = 0;
            rawReservations.forEach(res => {
                if (!isDateMatch(res.createdAt || res.updatedAt || res.reservationDate)) return;
                
                const checkedInByMe = isMe(res.staffId) || isMe(res.processedBy) || isMe(res.confirmedBy) || 
                                     isMe(res.receptionistId) || isMe(res.checkedInBy) || isMe(res.arrivedBy);
                const status = (res.status || '').toUpperCase();
                
                if (checkedInByMe && (status === 'COMPLETED' || status === 'CONFIRMED' || status === 'ARRIVED' || status === 'SEATED')) {
                    checkIns++;
                }
            });

            // 6. Chat interactions
            let chatsHandled = 0;
            threads.forEach(t => {
                const date = t.updatedAt || t.lastMessageAt || Date.now();
                if (!isDateMatch(date)) return;

                if (isMe(t.assignedStaffId) || isMe(t.lastMessage?.senderId)) {
                    chatsHandled++;
                }
            });

            const avgValue = ordersHandled > 0 ? (revenueHandled / ordersHandled) : 0;

            setData({
                totalServicedTurns: servicedTurns,
                onlineConfirmations,
                posTurns,
                totalCheckIns: checkIns,
                totalCreatedOrders: createdOrders,
                totalOrdersHandled: ordersHandled,
                totalCanceledOrders: canceledOrders,
                totalRevenueHandled: revenueHandled,
                averageOrderValue: avgValue,
                shipperHandovers,
                chatsHandled
            });
        } catch (error) {
            console.error('Error calculating receptionist stats:', error);
            toast.error("Không thể tổng hợp báo cáo lễ tân");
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
            icon: FileText,
            label: "Xác nhận Đơn Online",
            value: data?.onlineConfirmations || 0,
            unit: "đơn",
            description: "Số đơn hàng từ Website/App bạn đã tiếp nhận và xác nhận thành công",
            colorClass: "bg-sky-50 text-sky-600"
        },
        {
            icon: Truck,
            label: "Bàn giao Shipper",
            value: data?.shipperHandovers || 0,
            unit: "lượt",
            description: "Số đơn hàng bạn đã hoàn tất chuẩn bị và bàn giao cho Shipper",
            colorClass: "bg-orange-50 text-orange-600"
        },
        {
            icon: MessageSquare,
            label: "Hỗ trợ khách hàng",
            value: data?.chatsHandled || 0,
            unit: "khách",
            description: "Số lượng khách hàng bạn đã tương tác qua kênh Chat trực tuyến",
            colorClass: "bg-violet-50 text-violet-600"
        },
        {
            icon: FileText,
            label: "Phục vụ tại quầy",
            value: data?.posTurns || 0,
            unit: "lượt",
            description: "Các thao tác mở bàn, gọi món trực tiếp cho khách tại quán",
            colorClass: "bg-amber-50 text-amber-600"
        },
        {
            icon: CheckCircle2,
            label: "Check-in khách",
            value: data?.totalCheckIns || 0,
            unit: "khách",
            description: "Số lượng khách đặt bàn trước đã được hỗ trợ nhận bàn",
            colorClass: "bg-indigo-50 text-indigo-600"
        },
        {
            icon: DollarSign,
            label: "Đơn tạo tại quầy",
            value: data?.totalCreatedOrders || 0,
            unit: "đơn",
            description: "Số đơn mang đi / dùng tại quán được lập thủ công mới",
            colorClass: "bg-green-50 text-green-600"
        },
        {
            icon: DollarSign,
            label: "Đơn đã xử lý TT",
            value: data?.totalOrdersHandled || 0,
            unit: "biên lai",
            description: "Số hóa đơn đã xử lý thu tiền mặt hoặc chuyển khoản xong",
            colorClass: "bg-admin-primary-50 text-admin-primary-600",
            valueClass: "text-admin-primary-600"
        },
        {
            icon: XCircle,
            label: "Đơn đã hủy",
            value: data?.totalCanceledOrders || 0,
            unit: "đơn",
            description: "Số lượng đơn hàng bạn đã thực hiện hủy",
            colorClass: "bg-red-50 text-red-600"
        },
        {
            icon: DollarSign,
            label: "TỔNG DOANH THU XỬ LÝ",
            value: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(data?.totalRevenueHandled || 0),
            description: "Tổng số tiền từ các hóa đơn bạn đã thu tiền thành công",
            colorClass: "bg-admin-primary-100 text-admin-primary-800",
            valueClass: "text-admin-primary-700 text-xl"
        },
        {
            icon: DollarSign,
            label: "GIÁ TRỊ ĐƠN TRUNG BÌNH (AOV)",
            value: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(data?.averageOrderValue || 0),
            description: "Giá trị trung bình của mỗi hóa đơn bạn đã xử lý thành công",
            colorClass: "bg-emerald-100 text-emerald-800",
            valueClass: "text-emerald-700 font-bold"
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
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
                title="Báo Cáo Hiệu Suất Lễ Tân"
                subtitle="Bảng tính chi tiết lượt phục vụ, doanh thu và giao dịch"
                rows={reportRows}
                footerNote="Bảng tính này phản ánh hiệu suất dựa trên các giao dịch thực tế bạn đã tạo hoặc xử lý thanh toán trên hệ thống. Vui lòng đối soát kĩ với khối lượng tiền mặt giao ca."
                footerIcon={FileText}
            />
        </div>
    );
};

export default ReceptionistReportsPage;

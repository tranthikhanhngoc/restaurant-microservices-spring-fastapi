import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { FaFire, FaCheckCircle, FaClock, FaUtensils, FaSync, FaBan } from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';
import { orderAPI } from '../../../../services/orderAPI';
import { toast } from '../../../../utils/toast';
import Swal from 'sweetalert2';

// ─── SVG Progress Ring ────────────────────────────────────────────────────────
const ProgressRing = ({ pct, color, size = 140, stroke = 12 }) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c - (pct / 100) * c, cx = size / 2;
    return (
        <svg width={size} height={size}>
            <circle cx={cx} cy={cx} r={r} fill="none" stroke="#f3f4f6" strokeWidth={stroke} />
            <circle cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth={stroke}
                strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
                transform={`rotate(-90 ${cx} ${cx})`} style={{ transition: 'stroke-dashoffset .6s ease' }} />
            <text x={cx} y={cx - 7} textAnchor="middle" fontSize="26" fontWeight="bold" fill="#1f2937">{pct}%</text>
            <text x={cx} y={cx + 14} textAnchor="middle" fontSize="10" fill="#9ca3af">hoàn thành</text>
        </svg>
    );
};

// Flatten tất cả COOKING rounds từ mọi loại đơn có order_rounds
const flattenCookingRounds = (orders) => {
    const result = [];
    orders.forEach(order => {
        // Ưu tiên order_rounds cho bất kỳ loại đơn nào (DINE_IN, DELIVERY, TAKEAWAY)
        if (order.orderRounds && order.orderRounds.length > 0) {
            order.orderRounds
                .filter(r => r.status === 'COOKING')
                .forEach(round => {
                    result.push({
                        key: `${order.id}-r${round.roundId}`,
                        orderId: order.id,
                        roundId: round.roundId,
                        orderCode: order.orderCode,
                        tableId: order.restaurantDetails?.tableId ?? null,
                        orderType: order.orderType,
                        items: (round.items || []).map(item => ({
                            id: item.menuItemId,
                            name: item.name,
                            quantity: item.quantity,
                            note: item.note || '',
                            status: item.itemStatus === 'READY' ? 'done'
                                  : item.itemStatus === 'CANCELLED' ? 'cancelled'
                                  : 'cooking',
                        })),
                        receivedAt: round.createdAt
                            ? new Date(round.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                            : '—',
                    });
                });
        } else if (order.orderStatus === 'PREPARING' && order.items?.length > 0) {
            // Fallback: đơn không có rounds (cũ / flat items)
            result.push({
                key: order.id,
                orderId: order.id,
                roundId: null,
                orderCode: order.orderCode,
                tableId: null,
                orderType: order.orderType,
                items: (order.items || []).map(item => ({
                    id: item.menuItemId,
                    name: item.name,
                    quantity: item.quantity,
                    note: item.note || '',
                    status: item.itemStatus === 'READY' ? 'done'
                          : item.itemStatus === 'CANCELLED' ? 'cancelled'
                          : 'cooking',
                })),
                receivedAt: order.createdAt
                    ? new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    : '—',
            });
        }
    });
    return result;
};

// ─── Trang chính ──────────────────────────────────────────────────────────────
const ProcessingOrderPage = () => {
    const [cookingRounds, setCookingRounds] = useState([]);
    const [selectedKey, setSelectedKey] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);

    const { user } = useUser();
    const staffId = user?.id || 'unknown-chef';
    const staffName = user?.fullName || user?.firstName || '';

    const fetchCookingOrders = useCallback(async () => {
        try {
            const res = await orderAPI.getKitchenOrders();
            const data = res?.data ?? res ?? [];
            const orders = Array.isArray(data) ? data : [];
            const rounds = flattenCookingRounds(orders);
            setCookingRounds(rounds);
            if (rounds.length > 0 && !selectedKey) {
                setSelectedKey(rounds[0].key);
            }
        } catch (err) {
            console.error('Failed to fetch cooking orders:', err);
        } finally {
            setLoading(false);
        }
    }, [selectedKey]);

    useEffect(() => {
        fetchCookingOrders();
        const interval = setInterval(fetchCookingOrders, 15000);
        return () => clearInterval(interval);
    }, [fetchCookingOrders]);

    const currentRound = cookingRounds.find(r => r.key === selectedKey) || cookingRounds[0];

    // Items theo trạng thái (loại cancelled khỏi active)
    const activeItems = currentRound?.items?.filter(i => i.status !== 'cancelled') ?? [];
    const done        = activeItems.filter(i => i.status === 'done').length;
    const total       = activeItems.length;
    const pending     = activeItems.filter(i => i.status !== 'done');
    const pct         = total ? Math.round((done / total) * 100) : 0;

    // Đánh dấu món xong (local only)
    const completeItem = (itemId) => {
        setCookingRounds(prev => prev.map(r =>
            r.key === selectedKey
                ? { ...r, items: r.items.map(i => i.id === itemId ? { ...i, status: 'done' } : i) }
                : r
        ));
    };

    /* Lý do từ chối */
    const REJECT_REASONS = {
        het_nguyen_lieu:    'Hết nguyên liệu',
        khong_du_dieu_kien: 'Không đủ điều kiện nấu',
        thiet_bi_su_co:     'Thiết bị sự cố',
        khac:               'Lý do khác',
    };

    /* Từ chối từng món — cập nhật DB ngay lập tức */
    const rejectItem = async (item) => {
        const { value: reasonKey, isConfirmed } = await Swal.fire({
            title: 'Từ chối món này',
            html: `<p style="font-size:13px;color:#6b7280;margin-bottom:8px">Món: <strong>${item.name}</strong> (x${item.quantity})</p>
                   <p style="font-size:13px;color:#6b7280">Chọn lý do từ chối:</p>`,
            input: 'select',
            inputOptions: REJECT_REASONS,
            inputPlaceholder: 'Chọn lý do...',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Xác nhận từ chối',
            cancelButtonText: 'Quay lại',
            inputValidator: (v) => !v ? 'Vui lòng chọn lý do!' : null,
        });
        if (!isConfirmed || !reasonKey) return;

        const reasonLabel = REJECT_REASONS[reasonKey];

        // Optimistic: cập nhật UI ngay
        setCookingRounds(prev => prev.map(r =>
            r.key === selectedKey
                ? { ...r, items: r.items.map(i =>
                    i.id === item.id
                        ? { ...i, status: 'cancelled', cancelReason: reasonLabel }
                        : i
                  )}
                : r
        ));

        // Gọi API lưu vào DB (nếu có roundId)
        if (currentRound?.roundId !== null && currentRound?.roundId !== undefined) {
            try {
                const res = await orderAPI.cancelRoundItem(
                    currentRound.orderId,
                    currentRound.roundId,
                    item.id,
                    reasonLabel,
                    staffId
                );
                // Nếu backend tự hủy cả đơn/lượt → xóa khỏi danh sách
                const updatedRound = res?.data?.orderRounds?.find(r => r.roundId === currentRound.roundId);
                if (!updatedRound || updatedRound.status === 'CANCELLED') {
                    // Kiểm tra nếu tất cả items trong round đều cancelled thì xóa khỏi list
                    const allNowCancelled = currentRound.items.every(
                        i => i.id === item.id ? true : i.status === 'cancelled'
                    );
                    if (allNowCancelled) {
                        setCookingRounds(prev => {
                            const next = prev.filter(r => r.key !== currentRound.key);
                            setSelectedKey(next[0]?.key ?? null);
                            return next;
                        });
                    }
                }
            } catch (err) {
                console.error('Failed to cancel item in DB:', err);
                // Rollback local nếu API lỗi
                fetchCookingOrders();
                toast.error(err?.response?.data?.message || 'Lỗi khi từ chối món. Thử lại.');
                return;
            }
        }

        Swal.fire({
            toast: true, position: 'top-end', icon: 'warning',
            title: `Đã bỏ món: ${item.name}`,
            text: reasonLabel,
            showConfirmButton: false, timer: 2500,
        });
    };

    const completeAll = async () => {
        if (!currentRound) return;

        // Nếu TẤT CẢ món bị từ chối → hủy lượt
        const allCancelled = currentRound.items.every(i => i.status === 'cancelled');
        const reasons = [...new Set(
            currentRound.items.map(i => i.cancelReason).filter(Boolean)
        )].join(', ');

        setActionLoading(currentRound.key);
        try {
            if (allCancelled) {
                if (currentRound.roundId !== null) {
                    await orderAPI.updateRoundStatus(
                        currentRound.orderId, currentRound.roundId,
                        'CANCELLED', staffId, `[Bếp từ chối] ${reasons}`
                    );
                } else {
                    await orderAPI.cancelOrder(currentRound.orderId, `[Bếp từ chối] ${reasons}`);
                }
            } else {
                if (currentRound.roundId !== null) {
                    await orderAPI.updateRoundStatus(currentRound.orderId, currentRound.roundId, 'READY', staffId, staffName);
                } else {
                    await orderAPI.updateOrderStatus(currentRound.orderId, 'READY_FOR_DELIVERY');
                }
            }
            setCookingRounds(prev => {
                const next = prev.filter(r => r.key !== currentRound.key);
                setSelectedKey(next[0]?.key ?? null);
                return next;
            });
        } catch (err) {
            console.error('Failed to complete round:', err);
            toast.error(err?.response?.data?.message || 'Lỗi khi hoàn tất. Vui lòng thử lại.');
        } finally {
            setActionLoading(null);
        }
    };

    /* ─── Từ chối nấu: bếp báo lý do → round về CANCELLED ─── */
    const rejectRound = async () => {
        if (!currentRound) return;

        const REASONS = {
            'het_nguyen_lieu': 'Hết nguyên liệu',
            'khong_du_dieu_kien': 'Không đủ điều kiện nấu',
            'thiet_bi_su_co': 'Thiết bị sự cố',
            'khac': 'Lý do khác',
        };

        // Bước 1: Chọn lý do
        const { value: reasonKey, isConfirmed } = await Swal.fire({
            title: 'Từ chối nấu món',
            html: `<p style="font-size:13px;color:#6b7280;margin-bottom:12px">
                     Lượt <strong>${currentRound.orderCode}</strong>
                     ${currentRound.roundId !== null ? ` — Lượt ${currentRound.roundId}` : ''}
                   </p>
                   <p style="font-size:13px;color:#6b7280">Chọn lý do từ chối:</p>`,
            input: 'select',
            inputOptions: REASONS,
            inputPlaceholder: 'Chọn lý do...',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Tiếp tục',
            cancelButtonText: 'Quay lại',
            inputValidator: (v) => !v ? 'Vui lòng chọn lý do!' : null,
        });
        if (!isConfirmed || !reasonKey) return;

        const reasonLabel = REASONS[reasonKey];

        // Bước 2: Xác nhận lần cuối
        const { isConfirmed: confirmed } = await Swal.fire({
            title: 'Xác nhận từ chối?',
            html: `<p style="font-size:13px;color:#6b7280">Lý do: <strong>${reasonLabel}</strong><br/>Hành động này không thể hoàn tác.</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Từ chối nấu',
            cancelButtonText: 'Không',
            reverseButtons: true,
        });
        if (!confirmed) return;

        setActionLoading(`reject-${currentRound.key}`);
        try {
            if (currentRound.roundId !== null) {
                // Dine-in: đưa lượt về CANCELLED
                await orderAPI.updateRoundStatus(
                    currentRound.orderId,
                    currentRound.roundId,
                    'CANCELLED',
                    staffId,
                    `[Bếp từ chối] ${reasonLabel}`
                );
            } else {
                // Online order: hủy đơn
                await orderAPI.cancelOrder(currentRound.orderId, `[Bếp từ chối] ${reasonLabel}`);
            }
            // Xóa khỏi danh sách local
            setCookingRounds(prev => {
                const next = prev.filter(r => r.key !== currentRound.key);
                setSelectedKey(next[0]?.key ?? null);
                return next;
            });
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: `Đã từ chối: ${reasonLabel}`,
                showConfirmButton: false,
                timer: 3000,
            });
        } catch (err) {
            console.error('Failed to reject round:', err);
            toast.error(err?.response?.data?.message || 'Lỗi khi từ chối. Vui lòng thử lại.');
        } finally {
            setActionLoading(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-24 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">
                <div className="text-center">
                    <FaSync className="mx-auto text-3xl text-admin-primary-300 animate-spin mb-3" />
                    <p className="text-gray-500 text-sm">Đang tải đơn đang nấu...</p>
                </div>
            </div>
        );
    }

    if (cookingRounds.length === 0) {
        return (
            <div className="flex items-center justify-center py-24 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">
                <div className="text-center">
                    <FaCheckCircle className="mx-auto text-5xl text-green-300 mb-4" />
                    <h2 className="text-xl font-bold text-gray-700 mb-2">Không có đơn đang nấu</h2>
                    <p className="text-gray-400 text-sm">Tất cả đơn đã hoàn tất hoặc chưa có đơn mới.</p>
                    <button onClick={fetchCookingOrders} className="mt-4 flex items-center gap-2 mx-auto px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">
                        <FaSync /> Làm mới
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

            {/* ── Row 1: Selector + Progress ──────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Danh sách đơn đang nấu */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-semibold text-gray-800">Đơn đang nấu ({cookingRounds.length})</h2>
                        <button onClick={fetchCookingOrders} className="text-gray-400 hover:text-admin-primary-500 transition-colors">
                            <FaSync className="text-xs" />
                        </button>
                    </div>
                    <div className="space-y-2">
                        {cookingRounds.map(r => (
                            <button
                                key={r.key}
                                onClick={() => setSelectedKey(r.key)}
                                className={`w-full text-left p-3 rounded-xl border transition-all ${selectedKey === r.key ? 'border-admin-primary-300 bg-admin-primary-50' : 'border-gray-100 hover:bg-gray-50'}`}
                            >
                                <p className="font-semibold text-gray-800 text-sm">{r.orderCode}</p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {r.tableId ? `Bàn ${r.tableId}` : 'Online'} •{' '}
                                    {r.roundId !== null ? `Lượt ${r.roundId}` : 'Toàn đơn'} •{' '}
                                    {r.items.length} món
                                </p>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Progress ring + order info */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col items-center gap-4">
                    <h2 className="text-sm font-semibold text-gray-800 self-start">Tiến độ đơn hiện tại</h2>
                    <ProgressRing pct={pct} color={pct === 100 ? '#22c55e' : '#f472b6'} />

                    {/* Quick info */}
                    <div className="w-full grid grid-cols-2 gap-3 text-sm">
                        {[
                            { label: 'Tổng món', value: total, color: 'text-admin-primary-600', bg: 'bg-admin-primary-50', icon: <FaUtensils className="text-sm" /> },
                            { label: 'Đã xong', value: done, color: 'text-green-600', bg: 'bg-green-50', icon: <FaCheckCircle className="text-sm" /> },
                            { label: 'Còn lại', value: pending.length, color: 'text-amber-600', bg: 'bg-amber-50', icon: <FaFire className="text-sm" /> },
                            { label: 'Nhận lúc', value: currentRound?.receivedAt ?? '—', color: 'text-admin-primary-600', bg: 'bg-admin-primary-50', icon: <FaClock className="text-sm" />, small: true },
                        ].map((s, i) => (
                            <div key={i} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl ${s.bg}`}>
                                <span className={s.color}>{s.icon}</span>
                                <div>
                                    <p className="text-xs text-gray-500">{s.label}</p>
                                    <p className={`font-bold ${s.small ? 'text-xs leading-tight' : 'text-lg leading-none'} text-gray-800`}>{s.value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Order meta */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-3">
                    <h2 className="text-sm font-semibold text-gray-800">Thông tin đơn</h2>
                    {currentRound && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm">
                                <span className="text-gray-500">Mã đơn:</span>
                                <span className="font-semibold text-gray-800">{currentRound.orderCode}</span>
                            </div>
                            {currentRound.tableId && (
                                <div className="flex items-center gap-2 text-sm">
                                    <MdTableRestaurant className="text-admin-primary-400" />
                                    <span className="font-semibold text-gray-800">Bàn {currentRound.tableId}</span>
                                </div>
                            )}
                            {currentRound.roundId !== null && (
                                <div className="flex items-center gap-2 text-sm">
                                    <span className="text-gray-500">Lượt:</span>
                                    <span className="text-xs bg-admin-primary-100 text-admin-primary-700 px-2 py-0.5 rounded-full font-semibold">Lượt {currentRound.roundId}</span>
                                </div>
                            )}
                        </div>
                    )}
                    <div className="mt-auto pt-3 border-t border-gray-100 flex flex-col gap-2">
                        <div className="bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${pct}%`, background: pct === 100 ? '#22c55e' : '#f472b6' }} />
                        </div>
                        <span className="text-xs text-gray-500 text-right">{done}/{total} món xong</span>
                    </div>
                </div>
            </div>

            {/* ── Row 2: Main order card ───────────────────────────── */}
            {currentRound && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Đang chế biến</h1>
                            <p className="text-sm text-gray-500 mt-1">
                                Đơn {currentRound.orderCode} &nbsp;•&nbsp;
                                {currentRound.tableId ? `Bàn ${currentRound.tableId}` : 'Online'}
                                {currentRound.roundId !== null && ` &nbsp;•&nbsp; Lượt ${currentRound.roundId}`}
                                &nbsp;•&nbsp; Nhận lúc: {currentRound.receivedAt}
                            </p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0 flex-wrap">
                            <button onClick={completeAll}
                                disabled={!!actionLoading}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white shadow-sm transition-all ${
                                    !!actionLoading           ? 'bg-gray-300 cursor-wait'
                                    : activeItems.length === 0 ? 'bg-red-500 hover:bg-red-600'
                                    : pending.length === 0    ? 'bg-admin-primary-500 hover:bg-admin-primary-600'
                                    : 'bg-gray-400 cursor-not-allowed'
                                }`}
                                title={pending.length > 0 ? `Còn ${pending.length} món chưa xử lý` : ''}
                            >
                                <FaCheckCircle />
                                {actionLoading === currentRound.key
                                    ? 'Đang gửi...'
                                    : activeItems.length === 0
                                    ? 'Báo HỦY lượt'
                                    : pending.length === 0
                                    ? 'Hoàn tất — Báo READY'
                                    : `Còn ${pending.length} món chưa xử lý`}
                            </button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    <th className="px-4 py-3">Số lượng</th>
                                    <th className="px-4 py-3">Tên món</th>
                                    <th className="px-4 py-3">Ghi chú</th>
                                    <th className="px-4 py-3">Trạng thái</th>
                                    <th className="px-4 py-3">Hành động</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {currentRound.items.map(item => {
                                    const isDone      = item.status === 'done';
                                    const isCancelled = item.status === 'cancelled';
                                    return (
                                        <tr key={item.id} className={`transition-colors ${
                                            isCancelled ? 'opacity-50 bg-red-50/30'
                                            : isDone    ? 'opacity-60 bg-gray-50/40'
                                            : 'hover:bg-gray-50/60'
                                        }`}>
                                            <td className="px-4 py-3.5">
                                                <span className={`text-lg font-bold ${
                                                    isCancelled ? 'text-red-300 line-through'
                                                    : isDone    ? 'text-gray-400 line-through'
                                                    : 'text-admin-primary-500'
                                                }`}>{item.quantity}×</span>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span className={`font-semibold ${
                                                    isCancelled ? 'text-red-400 line-through'
                                                    : isDone    ? 'text-gray-400 line-through'
                                                    : 'text-gray-900'
                                                }`}>{item.name}</span>
                                                {isCancelled && item.cancelReason && (
                                                    <p className="text-xs text-red-400 mt-0.5 not-italic">{item.cancelReason}</p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 min-w-[200px]">
                                                {item.note ? (
                                                    <div className="bg-orange-50 border border-orange-200 text-orange-800 px-3 py-2 rounded-xl text-xs font-bold w-full shadow-sm flex items-start gap-1.5">
                                                        <FaFire className="flex-shrink-0 mt-0.5 text-orange-500 w-3 h-3" />
                                                        <span className="leading-tight uppercase tracking-wide">{item.note}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-300 italic text-xs">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {isCancelled
                                                    ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200"><FaBan /> Từ chối</span>
                                                    : isDone
                                                    ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200"><FaCheckCircle /> Xong</span>
                                                    : <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200"><FaFire /> Đang nấu</span>}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {isCancelled ? (
                                                    <span className="text-red-300 text-xs">Không nấu</span>
                                                ) : isDone ? (
                                                    <span className="text-gray-400 text-xs">Đã xong</span>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <button onClick={() => completeItem(item.id)}
                                                            className="text-admin-primary-500 hover:text-admin-primary-600 font-medium text-sm hover:underline transition-colors">
                                                            Đánh dấu xong
                                                        </button>
                                                        <span className="text-gray-200">|</span>
                                                        <button onClick={() => rejectItem(item)}
                                                            className="text-red-400 hover:text-red-600 font-medium text-sm hover:underline transition-colors flex items-center gap-1">
                                                            <FaBan className="text-xs" /> Từ chối
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Banner khi hoàn tất */}
                    {pending.length === 0 && (
                        <div className="mt-5 flex items-center gap-3 px-5 py-4 rounded-xl bg-green-50 border border-green-200">
                            <FaCheckCircle className="text-green-500 text-xl flex-shrink-0" />
                            <p className="text-green-700 font-medium text-sm">
                                Tất cả món đã hoàn thành! Bấm "Hoàn tất — Báo READY" để thông báo cho Phục vụ.
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ProcessingOrderPage;
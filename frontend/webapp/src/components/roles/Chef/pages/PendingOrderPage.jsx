import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { FaFire, FaFilter, FaChevronLeft, FaChevronRight, FaUtensils, FaGlobe, FaClock, FaSync } from 'react-icons/fa';
import { MdTableRestaurant } from 'react-icons/md';
import { HiClock } from 'react-icons/hi';
import { orderAPI } from '../../../../services/orderAPI';
import { shippingRestAPI } from '../../../../services/shippingAPI';
import { useNotifications } from '../../../../hooks/useNotifications';
import { toast } from '../../../../utils/toast';

const PAGE_SIZE = 5;

/**
 * Parse a LocalDateTime string from backend (no timezone info) as Vietnam local time.
 * Backend sends "2026-03-16T13:09:25" — treat it as local VN time directly.
 * If string ends with Z it's UTC → convert to VN +07:00.
 */
const parseVNTime = (dtStr) => {
  if (!dtStr) return null;
  // If no timezone suffix, backend is VN local → parse directly
  if (!dtStr.endsWith('Z') && !dtStr.includes('+')) {
    return new Date(dtStr);
  }
  // Has timezone info, parse normally
  return new Date(dtStr);
};

const fmtTime = (dtStr) => {
  const d = parseVNTime(dtStr);
  if (!d || isNaN(d)) return '—';
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
};

// ─── Source badge ─────────────────────────────────────────────────────────────
const SourceBadge = ({ source }) => {
  if (source === 'DINE_IN')
    return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200"><MdTableRestaurant /> Tại bàn</span>;
  if (source === 'DELIVERY' || source === 'WEB_ONLINE')
    return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200"><FaGlobe /> Trên Web</span>;
  return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><FaUtensils /> Mang đi</span>;
};

// Chuyển Order từ API thành dạng flat "lượt" để bếp xử lý
// assignedOrderIds: Set chứa orderId đã có shipper nhận (Shipment >= ASSIGNING)
const flattenKitchenOrders = (orders, assignedOrderIds) => {
  const rows = [];
  orders.forEach((order) => {
    if (order.orderType === 'DINE_IN' && order.orderRounds) {
      order.orderRounds
        .filter(r => r.status === 'CONFIRMED' || r.status === 'COOKING')
        .forEach(round => {
          rows.push({
            id: `${order.id}-r${round.roundId}`,
            orderId: order.id,
            roundId: round.roundId,
            roundStatus: round.status,
            orderCode: order.orderCode,
            source: 'DINE_IN',
            table: order.restaurantDetails?.tableId ? `Bàn ${order.restaurantDetails.tableId}` : '—',
            receivedAt: fmtTime(round.createdAt),
            items: round.items?.length ?? 0,
            priority: round.status === 'CONFIRMED',
          });
        });
    } else if (order.orderStatus === 'CONFIRMED_BY_RECEPTION' || order.orderStatus === 'PREPARING') {
      // Đơn online: DELIVERY phải có shipper, TAKEAWAY hiện luôn
      if (order.orderType === 'DELIVERY' && !assignedOrderIds.has(order.id)) {
        return; // Chưa có shipper nhận → bếp chưa thấy
      }
      const round0 = order.orderRounds?.[0] ?? null;
      rows.push({
        id: order.id,
        orderId: order.id,
        roundId: round0 ? round0.roundId : 1,
        roundStatus: round0 ? round0.status : 'CONFIRMED',
        orderStatus: order.orderStatus,
        orderCode: order.orderCode,
        source: order.orderType,
        table: '—',
        receivedAt: fmtTime(round0?.createdAt || order.createdAt),
        items: round0 ? (round0.items?.length ?? 0) : (order.items?.length ?? 0),
        priority: false,
      });
    }
  });
  return rows;
};

// ─── Trang chính ──────────────────────────────────────────────────────────────
const PendingOrderPage = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSrc, setFilterSrc] = useState('all');
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);
  const lastNotifId = React.useRef(null);

  const { user, isSignedIn } = useUser();
  const { notifications } = useNotifications(user, isSignedIn);
  const staffId = user?.id || 'unknown-chef';
  const staffName = user?.fullName || user?.firstName || '';

  const fetchKitchenOrders = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch kitchen orders + shipments có shipper đã nhận (>= ASSIGNING)
      const [kitchenRes, shipmentsRes] = await Promise.allSettled([
        orderAPI.getKitchenOrders(),
        shippingRestAPI.getPendingShipments(), // IDLE shipments
      ]);
      const data = kitchenRes.status === 'fulfilled' ? (kitchenRes.value?.data ?? kitchenRes.value ?? []) : [];
      const orders = Array.isArray(data) ? data : [];

      // Lấy tất cả shipments đang active (ASSIGNING, PICKING_UP, SHIPPING)
      // Những đơn IDLE nghĩa là chưa có shipper → bếp chưa thấy
      // Ta cần lấy shipments KHÔNG phải IDLE = đã có shipper
      // Cách đơn giản: dùng set orderIds từ pending (IDLE) để loại trừ
      const idleShipments = shipmentsRes.status === 'fulfilled'
        ? (shipmentsRes.value?.data?.data || shipmentsRes.value?.data || [])
        : [];
      const idleOrderIds = new Set(idleShipments.map(s => s.orderId));

      // Đơn DELIVERY có shipment nhưng KHÔNG nằm trong idle = đã có shipper
      // Đơn DELIVERY KHÔNG có shipment (chưa tạo) = lễ tân chưa confirm = bếp chưa thấy
      // → Logic: hiện đơn DELIVERY nếu order KHÔNG nằm trong idleOrderIds VÀ CÓ shipment
      // Đơn giản hơn: fetch ALL non-idle shipments thì tốn thêm call
      // → Cách ít tốn nhất: với backend mới, đơn DELIVERY chỉ tạo shipment khi lễ tân confirm
      //   Sau đó shipper nhận = shipment hết IDLE.
      //   Nên: đơn DELIVERY xuất hiện ở kitchen CHỈ KHI orderId KHÔNG có trong idleOrderIds
      //   VÀ đơn đã ở CONFIRMED_BY_RECEPTION (tức shipment đã tạo, shipper đã nhận)
      
      // Tạo set các orderId đã có shipper nhận (DELIVERY order có shipment nhưng không IDLE)
      // Nhưng ta không biết tất cả shipments. Ta chỉ biết IDLE.
      // Approach: đơn DELIVERY ở kitchen = CONFIRMED_BY_RECEPTION/PREPARING → kiểm tra KHÔNG có IDLE shipment
      //   Nếu orderId trong idleOrderIds = chưa có shipper → ẩn
      //   Nếu orderId KHÔNG trong idleOrderIds = shipper đã nhận hoặc chưa có shipment
      //   Nếu chưa có shipment = lễ tân chưa confirm → đơn không ở CONFIRMED → không xuất hiện
      
      // Build set of assigned orderIds = orders that have a shipment but NOT idle
      const allKitchenOrderIds = new Set(orders.filter(o => o.orderType === 'DELIVERY').map(o => o.id));
      const assignedOrderIds = new Set(
        [...allKitchenOrderIds].filter(id => !idleOrderIds.has(id))
      );

      setRows(flattenKitchenOrders(orders, assignedOrderIds));
    } catch (err) {
      console.error('Failed to fetch kitchen orders:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKitchenOrders();
    const interval = setInterval(fetchKitchenOrders, 30000); // Polling 30s
    return () => clearInterval(interval);
  }, [fetchKitchenOrders]);

  // WebSocket Update
  useEffect(() => {
    if (notifications.length > 0) {
      const latest = notifications[0];
      if ((latest.type === 'NEW_ROUND' || latest.type === 'ORDER_CREATED') && latest.id !== lastNotifId.current) {
        lastNotifId.current = latest.id;
        console.log('🚀 New order/round detected in PendingOrderPage via WebSocket');
        fetchKitchenOrders();
      }
    }
  }, [notifications, fetchKitchenOrders]);

  const handleAccept = async (row) => {
    setActionLoading(row.id);
    try {
      // Cả DINE_IN lẫn online đều dùng round API — online order có roundId=1
      await orderAPI.updateRoundStatus(row.orderId, row.roundId, 'COOKING', staffId, staffName);
      await fetchKitchenOrders();
    } catch (err) {
      console.error('Failed to accept order:', err);
      toast.error(err?.response?.data?.message || 'Lỗi khi nhận đơn. Vui lòng thử lại.');
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = rows.filter(r => filterSrc === 'all' || r.source === filterSrc);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const urgentCount = rows.filter(r => r.roundStatus === 'CONFIRMED' || r.priority).length;

  const pillBase = 'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors cursor-pointer';
  const pillActive = 'border-admin-primary-300 bg-admin-primary-50 text-admin-primary-700 hover:bg-admin-primary-100';
  const pillOff = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';

  return (
    <div className="space-y-6 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">

      {/* ── Row 2: Table card ────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Đơn hàng đang chờ bếp</h1>
            <p className="text-sm text-gray-500 mt-1">
              {rows.length} lượt chờ xử lý •{' '}
              <span className="text-admin-primary-600 font-medium">{urgentCount} cần ưu tiên</span>
            </p>
          </div>
          <button
            onClick={fetchKitchenOrders}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50"
          >
            <FaSync className={loading ? 'animate-spin text-admin-primary-400' : 'text-gray-400'} />
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
            <FaFilter className="text-gray-400" /> Lọc:
          </span>
          {[
            { val: 'all', label: 'Tất cả' },
            { val: 'DINE_IN', label: 'Tại bàn' },
            { val: 'DELIVERY', label: 'Trên Web' },
            { val: 'TAKEAWAY', label: 'Mang đi' },
          ].map(opt => (
            <button key={opt.val} onClick={() => { setFilterSrc(opt.val); setPage(1); }}
              className={`${pillBase} ${filterSrc === opt.val ? pillActive : pillOff}`}>
              {opt.label}
            </button>
          ))}

          <button className={`${pillBase} ${pillOff} ml-auto`}>
            <HiClock className="text-gray-400" /> Chờ lâu nhất ▾
          </button>
          <span className="text-xs text-gray-500">
            Hiển thị <strong className="text-gray-800">{filtered.length}</strong> lượt
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Nguồn</th>
                <th className="px-4 py-3">Bàn / Kênh</th>
                <th className="px-4 py-3">Giờ nhận</th>
                <th className="px-4 py-3">Lượt</th>
                <th className="px-4 py-3">Số món</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-gray-400">
                    <FaSync className="mx-auto text-3xl mb-3 text-admin-primary-200 animate-spin" />
                    <p className="text-base font-medium text-gray-500">Đang tải đơn hàng...</p>
                  </td>
                </tr>
              ) : visible.length > 0 ? visible.map(row => {
                const isUrgent = row.roundStatus === 'CONFIRMED' || row.priority;
                // DINE_IN: dùng roundStatus; Online: dùng orderStatus
                const isCooking = row.roundStatus === 'COOKING' || row.orderStatus === 'PREPARING';
                return (
                  <tr key={row.id} className={`transition-colors ${isUrgent ? 'bg-admin-primary-50/30' : isCooking ? 'bg-orange-50/20' : 'hover:bg-gray-50/60'}`}>
                    <td className="px-4 py-3.5 font-semibold text-gray-700">{row.orderCode}</td>
                    <td className="px-4 py-3.5"><SourceBadge source={row.source} /></td>
                    <td className="px-4 py-3.5 text-gray-600">
                      {row.source === 'DINE_IN'
                        ? <span className="flex items-center gap-1.5"><MdTableRestaurant className="text-admin-primary-400" />{row.table}</span>
                        : <span className="flex items-center gap-1.5"><FaGlobe className="text-orange-400" />Đặt web</span>}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">
                      <span className="flex items-center gap-1.5"><FaClock className="text-gray-400 text-xs" />{row.receivedAt}</span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">
                      {row.roundId !== null ? <span className="text-xs bg-admin-primary-100 text-admin-primary-700 px-2 py-0.5 rounded-full font-semibold">Lượt {row.roundId}</span> : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">{row.items} món</td>
                    <td className="px-4 py-3.5">
                      {isCooking
                        ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200"><FaFire className="text-orange-400" /> Đang nấu</span>
                        : isUrgent
                          ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-admin-primary-50 text-admin-primary-700 border border-admin-primary-200"><FaFire className="text-admin-primary-400" /> Chờ nhận</span>
                          : <span className="text-gray-400 text-xs">Bình thường</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      {!isCooking ? (
                        <button
                          onClick={() => handleAccept(row)}
                          disabled={actionLoading === row.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-admin-primary-500 hover:bg-admin-primary-600 transition-colors shadow-sm active:scale-95 disabled:opacity-50"
                        >
                          {actionLoading === row.id ? 'Đang xử lý...' : 'Nhận nấu'}
                        </button>
                      ) : (
                        <span className="text-xs text-orange-500 font-medium">Đang nấu</span>
                      )}
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-gray-400">
                    <MdTableRestaurant className="mx-auto text-4xl mb-3 text-admin-primary-200 opacity-60" />
                    <p className="text-base font-medium text-gray-500">Chưa có đơn hàng nào đang chờ</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-xs text-gray-500">
              Hiển thị {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length} kết quả
            </span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                <FaChevronLeft size={11} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                <button key={n} onClick={() => setPage(n)}
                  className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border transition-colors ${n === page ? 'bg-admin-primary-500 text-white border-admin-primary-500 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{n}</button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                <FaChevronRight size={11} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingOrderPage;
// src/pages/UserProfile.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, useUser, useClerk } from '@clerk/clerk-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import axios from 'axios';
import Swal from 'sweetalert2';
import { orderAPI } from '../services/orderAPI';
import paymentAPI from '../services/paymentAPI';
import { reservationsAPI } from '../services/reservationAPI';
import ShipperMap from '../components/roles/Shipper/components/ShipperMap';
import 'leaflet/dist/leaflet.css';
import {
  RiUser3Line as User,
  RiPhoneLine as Phone,
  RiMapPin2Line as MapPin,
  RiAddLine as Plus,
  RiLoader4Line as Loader,
  RiWalletLine as Wallet,
  RiVipCrownLine as Crown,
  RiAwardLine as Award,
  RiStarLine as Star,
  RiArchiveDrawerLine as Package,
  RiStore3Line as Store,
  RiHistoryLine as History,
  RiCheckLine as Check,
  RiEdit2Line as Edit,
  RiCloseLine as X,
  RiClipboardLine as Clipboard,
  RiCameraLine as Camera,
  RiLogoutBoxRLine as LogOut,
  RiArrowDownSLine as ChevronDown,
  RiArrowLeftDownLine as ArrowDownLeft,
  RiPrinterLine as Printer,
  RiCalendarEventLine as CalendarEvent,
} from 'react-icons/ri';
import { useTheme } from '../context/ThemeContext';
import { toast } from '../utils/toast';
import CustomerReservations from '../components/profile/CustomerReservations';
import { useNotifications } from '../hooks/useNotifications';
import { notificationNavigator } from '../utils/notificationNavigator';
import { RiNotification3Line } from 'react-icons/ri';

ChartJS.register(ArcElement, Tooltip, Legend);

/* ─── Variants ── */
const vMain = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

/* ─── Field (module-level để tránh bị re-create mỗi render gây mất focus) ── */
const Field = ({ label, value, isEdit, onChange, fallback, isDark }) => (
  <div className="space-y-1">
    <p className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{label}</p>
    {isEdit
      ? <input value={value} onChange={e => onChange(e.target.value)} placeholder={label}
        className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-red-400 transition
              ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-800'}`} />
      : <p className={`px-3 py-2.5 rounded-xl text-sm font-medium ${isDark ? 'bg-gray-800 text-gray-200' : 'bg-gray-50 text-gray-700'}`}>{fallback || 'Chưa cập nhật'}</p>
    }
  </div>
);

/* ─── Membership tiers ── */
const TIERS = [
  { label: 'Đồng', min: 0, max: 5_000_000, color: '#cd7f32', icon: Award },
  { label: 'Bạc', min: 5_000_000, max: 10_000_000, color: '#9ca3af', icon: Star },
  { label: 'Vàng', min: 10_000_000, max: 20_000_000, color: '#f59e0b', icon: Star },
  { label: 'Kim Cương', min: 20_000_000, max: Infinity, color: '#6366f1', icon: Crown },
];
const getTier = (s) => TIERS.findLast(t => s >= t.min) ?? TIERS[0];
const fmtMoney = (n) => (n ?? 0).toLocaleString('vi-VN') + ' ₫';

/* ─── Order statuses (backend enums) ── */
// Nhóm trạng thái hiển thị cho KHÁCH HÀNG (đơn giản hóa)
const CUSTOMER_STATUS_GROUP = {
  PENDING_RECEPTION: 'processing',       // Đang xử lý
  CONFIRMED_BY_RECEPTION: 'processing',  // Đang xử lý (gộp)
  PREPARING: 'preparing',                // Đang chuẩn bị
  READY_FOR_DELIVERY: 'preparing',       // Đang chuẩn bị (gộp)
  PREPARING_FOR_DELIVERY: 'preparing',   // Đang chuẩn bị (gộp)
  SHIPPING: 'shipping',                  // Đang giao
  DELIVERED: 'delivered',                // Đã giao
  COMPLETED: 'completed',               // Hoàn thành
  CANCELLED: 'cancelled',               // Đã hủy
};
const CUSTOMER_GROUP_LABEL = {
  processing: 'Đang xử lý',
  preparing: 'Đang chuẩn bị',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};
const CUSTOMER_GROUP_COLOR = {
  processing: 'bg-amber-100 text-amber-800',
  preparing: 'bg-indigo-100 text-indigo-800',
  shipping: 'bg-fuchsia-100 text-fuchsia-800',
  delivered: 'bg-teal-100 text-teal-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
};
const ORDER_STATUSES_ONLINE = [
  { id: 'all', label: 'Tất cả' },
  { id: 'processing', label: 'Đang xử lý' },
  { id: 'preparing', label: 'Đang chuẩn bị' },
  { id: 'shipping', label: 'Đang giao' },
  { id: 'delivered', label: 'Đã giao' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'cancelled', label: 'Đã hủy' },
];
const ORDER_STATUSES_STORE = [
  { id: 'all', label: 'Tất cả' },
  { id: 'OPENING', label: 'Đang phục vụ' },
  { id: 'PAYMENT_WAITING', label: 'Chờ thanh toán' },
  { id: 'PAID', label: 'Đã thanh toán' },
  { id: 'CLOSED', label: 'Đã đóng bàn' },
  { id: 'CANCELLED', label: 'Đã hủy' },
];
const STATUS_COLOR = {
  PENDING_RECEPTION: 'bg-amber-100 text-amber-800',
  CONFIRMED_BY_RECEPTION: 'bg-blue-100 text-blue-800',
  PREPARING: 'bg-indigo-100 text-indigo-800',
  READY_FOR_DELIVERY: 'bg-violet-100 text-violet-800',
  PREPARING_FOR_DELIVERY: 'bg-purple-100 text-purple-800',
  SHIPPING: 'bg-fuchsia-100 text-fuchsia-800',
  DELIVERED: 'bg-teal-100 text-teal-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-800',
  OPENING: 'bg-cyan-100 text-cyan-800',
  PAYMENT_WAITING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-green-100 text-green-800',
  CLOSED: 'bg-gray-100 text-gray-700',
};
const STATUS_LABEL = {
  PENDING_RECEPTION: 'Chờ xác nhận', CONFIRMED_BY_RECEPTION: 'Đã xác nhận',
  PREPARING: 'Đang chuẩn bị', READY_FOR_DELIVERY: 'Sẵn sàng giao',
  PREPARING_FOR_DELIVERY: 'Đang đóng gói', SHIPPING: 'Đang giao hàng',
  DELIVERED: 'Đã giao', COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy', OPENING: 'Đang phục vụ',
  PAYMENT_WAITING: 'Chờ thanh toán', PAID: 'Đã thanh toán', CLOSED: 'Đã đóng bàn',
};

/* ─── RoundStatus (RoundStatus.java) ── */
const ROUND_STATUS_COLOR = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  COOKING: 'bg-orange-100 text-orange-800',
  READY: 'bg-violet-100 text-violet-800',
  SERVING: 'bg-teal-100 text-teal-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
};
const ROUND_STATUS_LABEL = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  COOKING: 'Bếp đang nấu',
  READY: 'Nấu xong',
  SERVING: 'Đang mang ra',
  COMPLETED: 'Đã phục vụ',
};

/* ─── Nav items ── */
const MAIN_NAV = [
  { id: 'profile', label: 'Hồ sơ', icon: User },
  { id: 'wallet', label: 'Ví', icon: Wallet },
  { id: 'orders', label: 'Đơn hàng', icon: Clipboard },
  { id: 'reservations', label: 'Lịch đặt bàn', icon: CalendarEvent },
  { id: 'notifications', label: 'Thông báo', icon: RiNotification3Line },
  { id: 'membership', label: 'Hạng thành viên', icon: Crown },
];
const ORDERS_SUB = [
  { id: 'online', label: 'Đơn online (WEB)', icon: Package },
  { id: 'store', label: 'Đơn tại quán (QR)', icon: Store },
];

/* ════════ COMPONENT ════════ */
const UserProfile = () => {
  const { getToken, isSignedIn } = useAuth();
  const { user: clerkUser } = useUser();
  const { signOut } = useClerk();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const [ordersExpanded, setOrdersExpanded] = useState(false);
  const [orderType, setOrderType] = useState('online');
  const [orderStatus, setOrderStatus] = useState('all');
  const [editSection, setEditSection] = useState(null);
  const [editPhone, setEditPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipientName: '', phoneNumber: '', street: '', ward: '', district: '', city: '', isDefault: false,
  });
  /* expand lượt gọi món */
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [roundsCache, setRoundsCache] = useState({});
  const [roundsLoading, setRoundsLoading] = useState(false);
  /* Real orders from API */
  const [realOrders, setRealOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  /* Reservations from API */
  const [reservations, setReservations] = useState([]);
  const [reservationsLoading, setReservationsLoading] = useState(false);

  /* Wallet state */
  const [walletInfo, setWalletInfo] = useState({ balance: 0, currency: 'VND' });
  const [walletHistory, setWalletHistory] = useState([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [topupAmount, setTopupAmount] = useState('');

  /* Invoice print state */
  const [invoicePrintingId, setInvoicePrintingId] = useState(null); // orderId đang xử lý
  const [invoiceCache, setInvoiceCache] = useState({});             // { orderId: invoiceData }

  /* Notifications logic */
  const { 
    notifications, 
    unreadCount, 
    handleMarkAsRead, 
    handleMarkAllAsRead 
  } = useNotifications(clerkUser, isSignedIn);

  const rawRole = clerkUser?.publicMetadata?.role?.toUpperCase() || 'CUSTOMER';
  const userRole = rawRole === 'ADMINISTRATOR' ? 'ADMIN' : rawRole;

  /* fetch */
  const refetch = async (token) => {
    const t = token ?? await getToken();
    const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${t}` },
    });
    setProfileData(data);
    setEditPhone(data.phoneNumber || '');
  };
  useEffect(() => {
    (async () => {
      try { setLoading(true); await refetch(); }
      catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []); // eslint-disable-line

  /* Đọc URL params để auto-navigate đến đúng tab (ví dụ: từ trang order success) */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const type = params.get('type');
    
    // Xử lý VNPay callback khi nạp tiền (TOPUP)
    const vnpTxnRef = params.get('vnp_TxnRef');
    const vnpResponseCode = params.get('vnp_ResponseCode');
    if (vnpTxnRef && vnpTxnRef.startsWith('TOPUP_')) {
      setActiveTab('wallet');
      const verifyTopup = async () => {
        try {
          const res = await paymentAPI.vnpayCallback({
            vnpTxnRef,
            vnpResponseCode,
            vnpTransactionNo: params.get('vnp_TransactionNo')
          });
          if (res && res.status === 'SUCCESS') {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Nạp tiền thành công!', showConfirmButton: false, timer: 2500 });
            // Cập nhật lại ví
            const [wInfo, wHist] = await Promise.all([
              paymentAPI.getWallet(clerkUser.id),
              paymentAPI.getWalletHistory(clerkUser.id)
            ]);
            setWalletInfo(wInfo || { balance: 0, currency: 'VND' });
            setWalletHistory(wHist || []);
          } else {
            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'Nạp tiền thất bại hoặc bị hủy.', showConfirmButton: false, timer: 3000 });
          }
        } catch (error) {
          console.error('Lỗi xác nhận nạp tiền VNPay:', error);
          Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'Đã xảy ra lỗi khi xác nhận giao dịch.', showConfirmButton: false, timer: 3000 });
        } finally {
          // Xóa params khỏi URL để không gọi lại
          window.history.replaceState(null, '', location.pathname + '?tab=wallet');
        }
      };
      // Tránh fetch 2 lần trong strict mode/dev
      if (!window.vnpayVerified) {
        window.vnpayVerified = true;
        verifyTopup();
      }
    } else if (tab === 'orders') {
      setActiveTab('orders');
      setOrdersExpanded(true);
      if (type === 'online' || type === 'store') {
        setOrderType(type);
      }
    } else if (tab === 'notifications') {
      setActiveTab('notifications');
    } else if (tab === 'reservations') {
      setActiveTab('reservations');
    }
  }, [location.search, clerkUser?.id]);

  /* ─── Polling: phát hiện đơn hàng mới và thay đổi trạng thái ─── */
  useEffect(() => {
    if (!clerkUser?.id) return;
    let prevOrderMap = null; // { orderId -> statusId }

    const checkOrderChanges = async () => {
      try {
        const t = await getToken();
        const res = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL}/api/orders/customer/${clerkUser.id}`,
          { headers: { Authorization: `Bearer ${t}` } }
        );
        const orders = res.data?.data ?? res.data ?? [];
        if (!Array.isArray(orders)) return;

        const currentMap = {};
        orders.forEach(o => { currentMap[o.id] = o.orderStatus; });

        if (prevOrderMap !== null) {
          // Check for new orders
          const newIds = Object.keys(currentMap).filter(id => !(id in prevOrderMap));
          if (newIds.length > 0) {
            Swal.fire({
              toast: true, position: 'top-end', icon: 'info',
              title: `Bạn có ${newIds.length} đơn hàng mới!`,
              showConfirmButton: false, timer: 4000, timerProgressBar: true,
            });
          }

          // Check for status changes
          Object.keys(currentMap).forEach(id => {
            if (id in prevOrderMap && prevOrderMap[id] !== currentMap[id]) {
              const oldLabel = STATUS_LABEL[prevOrderMap[id]] || prevOrderMap[id];
              const newLabel = STATUS_LABEL[currentMap[id]] || currentMap[id];
              const order = orders.find(o => o.id === id);
              const code = order?.orderCode || id.slice(-8);
              Swal.fire({
                toast: true, position: 'top-end', icon: 'success',
                title: `Đơn ${code}: ${oldLabel} → ${newLabel}`,
                showConfirmButton: false, timer: 5000, timerProgressBar: true,
              });
            }
          });
        }
        prevOrderMap = currentMap;
      } catch { /* silent */ }
    };

    checkOrderChanges();
    // Adaptive polling: faster when viewing orders tab
    const getInterval = () => activeTab === 'orders' ? 15_000 : 60_000;
    let timerId = setInterval(checkOrderChanges, getInterval());

    // Re-schedule on tab change
    return () => clearInterval(timerId);
  }, [clerkUser?.id, getToken, activeTab]);

  /* ─── Fetch real orders for orders tab ─── */
  useEffect(() => {
    if (!clerkUser?.id) return;
    const fetchOrders = async () => {
      setOrdersLoading(true);
      try {
        const res = await orderAPI.getOrdersByCustomer(clerkUser.id);
        const data = res?.data ?? res ?? [];
        if (Array.isArray(data)) {
          const mapped = data.map(o => {
            const allItems = (o.orderRounds ?? []).flatMap(r =>
              (r.items ?? []).map(i => ({
                name: i.name ?? i.menuItemName ?? 'Món',
                quantity: i.quantity ?? 1,
                unitPrice: parseFloat(i.unitPrice ?? i.price ?? 0),
                subtotal: parseFloat(i.unitPrice ?? i.price ?? 0) * (i.quantity ?? 1),
                itemStatus: i.itemStatus ?? 'PENDING_CONFIRM',
                cancelReason: i.cancelReason ?? null,
              }))
            );
            const totalAmount = parseFloat(o.pricing?.totalAmount ?? 0);
            const roundCount = (o.orderRounds ?? []).length;
            return {
              id: o.id,
              orderCode: o.orderCode ?? o.id,
              date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : '',
              dateTime: o.createdAt ? new Date(o.createdAt).toLocaleString('vi-VN') : '',
              items: allItems.length,
              itemDetails: allItems,
              total: totalAmount,
              taxFee: parseFloat(o.pricing?.taxFee ?? 0),
              walletDeduction: parseFloat(o.pricing?.walletDeduction ?? 0),
              subtotal: parseFloat(o.pricing?.subtotal ?? 0),
              shippingFee: parseFloat(o.shippingDetails?.shippingFee ?? o.pricing?.shippingFee ?? 0),
              statusId: o.orderStatus,
              orderType: o.orderType,
              paymentStatus: o.paymentStatus,
              rounds: roundCount,
              refundDetails: o.refundDetails ?? null,
              note: o.note ?? null,
              customerPhone: o.customer?.phone ?? null,
              // GPS tọa độ giao hàng — dùng cho live map
              deliveryGps: o.shippingDetails?.customerLocation ?? o.gpsLocation ?? null,
              deliveryAddress: o.shippingDetails?.deliveryAddress ?? o.deliveryAddress ?? null,
              driverGps: (o.currentLatitude && o.currentLongitude)
                ? { lat: o.currentLatitude, lng: o.currentLongitude }
                : null,
            };
          });
          setRealOrders(mapped);
        }
      } catch (err) {
        console.error('Failed to fetch customer orders:', err);
      } finally {
        setOrdersLoading(false);
      }
    };
    fetchOrders();
    const pollInterval = activeTab === 'orders' ? 15000 : 30000;
    const interval = setInterval(fetchOrders, pollInterval);
    return () => clearInterval(interval);
  }, [clerkUser?.id, activeTab]);

  /* ─── Fetch Reservations ─── */
  useEffect(() => {
    if (!clerkUser?.id || activeTab !== 'reservations') return;
    const fetchReservations = async () => {
      setReservationsLoading(true);
      try {
        const data = await reservationsAPI.getByCustomer(clerkUser.id);
        const sorted = (data || []).sort((a,b) => {
            const dA = a.startTime ? new Date(a.startTime).getTime() : new Date(a.reservationDate).getTime();
            const dB = b.startTime ? new Date(b.startTime).getTime() : new Date(b.reservationDate).getTime();
            return dB - dA; // Mới nhất ở trên
        });
        setReservations(sorted);
      } catch (error) {
         console.error('Lỗi khi tải lịch đặt bàn:', error);
      } finally {
        setReservationsLoading(false);
      }
    };
    fetchReservations();
  }, [clerkUser?.id, activeTab]);

  /* ─── Fetch Wallet data ─── */
  useEffect(() => {
    if (!clerkUser?.id || activeTab !== 'wallet') return;
    const fetchWallet = async () => {
      setWalletLoading(true);
      try {
        const [wInfo, wHist] = await Promise.all([
          paymentAPI.getWallet(clerkUser.id),
          paymentAPI.getWalletHistory(clerkUser.id)
        ]);
        setWalletInfo(wInfo || { balance: 0, currency: 'VND' });
        setWalletHistory(wHist || []);
      } catch (err) {
        console.error('Lỗi khi lấy thông tin ví:', err);
      } finally {
        setWalletLoading(false);
      }
    };
    fetchWallet();
  }, [clerkUser?.id, activeTab]);

  /* derived */
  const displayName = profileData?.username || clerkUser?.fullName || 'Khách hàng';
  const spent = profileData?.totalSpent ?? 0;
  const tier = getTier(spent);
  const TierIcon = tier.icon;
  const walletBal = walletInfo.balance ?? 0;

  const profileCompletion = useMemo(() => {
    if (!profileData) return { percent: 0, missing: 4 };
    const fields = [profileData.username, profileData.email, profileData.phoneNumber, profileData.addresses?.length > 0];
    const filled = fields.filter(Boolean).length;
    return { percent: Math.round((filled / fields.length) * 100), missing: fields.length - filled };
  }, [profileData]);

  /* handlers */
  const handleSavePhone = async () => {
    // Xác nhận trước khi lưu
    const result = await Swal.fire({
      title: 'Xác nhận cập nhật',
      text: `Cập nhật số điện thoại thành "${editPhone}"?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;

    setSaving(true);
    try {
      const t = await getToken();
      await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/users/profile`, { phoneNumber: editPhone }, { headers: { Authorization: `Bearer ${t}` } });
      await refetch(t);
      setEditSection(null);
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Cập nhật thành công!', showConfirmButton: false, timer: 2500 });
    } catch { toast.error('Không thể cập nhật số điện thoại'); }
    finally { setSaving(false); }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    // Xác nhận trước khi lưu
    const result = await Swal.fire({
      title: 'Xác nhận thêm địa chỉ',
      html: `<span class="text-sm text-gray-600">Thêm địa chỉ:<br/><strong>${newAddress.recipientName}</strong> — ${newAddress.street}, ${newAddress.ward}, ${newAddress.district}, ${newAddress.city}</span>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Hủy',
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;

    setSaving(true);
    try {
      const t = await getToken();
      await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/users/profile`, { ...newAddress }, { headers: { Authorization: `Bearer ${t}` } });
      await refetch(t);
      setEditSection(null);
      setNewAddress({ recipientName: '', phoneNumber: '', street: '', ward: '', district: '', city: '', isDefault: false });
      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đã thêm địa chỉ!', showConfirmButton: false, timer: 2500 });
    } catch { toast.error('Không thể thêm địa chỉ'); }
    finally { setSaving(false); }
  };

  /* toggle expand lượt gọi món (DINE_IN) */
  const handleToggleRounds = async (orderId) => {
    if (expandedOrder === orderId) { setExpandedOrder(null); return; }
    setExpandedOrder(orderId);
    if (roundsCache[orderId]) return;           // đã cache rồi
    setRoundsLoading(true);
    try {
      const t = await getToken();
      const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/orders/${orderId}`, { headers: { Authorization: `Bearer ${t}` } });
      const data = res.data?.data ?? res.data;
      setRoundsCache(prev => ({ ...prev, [orderId]: data.orderRounds ?? [] }));
    } catch {
      setRoundsCache(prev => ({ ...prev, [orderId]: [] }));
    } finally { setRoundsLoading(false); }
  };

  const handleLogout = () => signOut().then(() => navigate('/'));

  /* ─── In hóa đơn ─── */
  const handlePrintInvoice = async (o) => {
    const orderId = o.id;
    if (invoicePrintingId === orderId) return; // đang xử lý rồi
    setInvoicePrintingId(orderId);
    try {
      const res = await orderAPI.generateInvoice(orderId);
      const invoice = res?.data ?? res;
      // Cập nhật cache để badge đổi ngay lập tức
      setInvoiceCache(prev => ({ ...prev, [orderId]: invoice }));
      
      let cancelledItems = [];
      if (o.orderType === 'DINE_IN' && roundsCache[orderId]) {
        roundsCache[orderId].forEach(r => {
          (r.items || []).forEach(i => {
            if (i.status === 'CANCELLED') cancelledItems.push({ name: i.name, qty: i.qty || i.quantity, price: i.price ?? i.subtotal });
          });
        });
      } else {
        cancelledItems = (o.itemDetails || []).filter(i => i.itemStatus === 'CANCELLED').map(i => ({ name: i.name, qty: i.quantity, price: i.unitPrice }));
      }
      const extraData = {
        walletDeduction: o.walletDeduction ?? 0,
        refundDetails: o.refundDetails,
        cancelledItems
      };
      
      // Lưu vào sessionStorage để trang in đọc
      sessionStorage.setItem('invoice_print', JSON.stringify({ invoice, extraData }));
      window.open('/invoice-print', '_blank');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Không thể xuất hóa đơn.';
      Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: msg, showConfirmButton: false, timer: 3500 });
    } finally {
      setInvoicePrintingId(null);
    }
  };

  const handleTopupWallet = async () => {
    // Bước 1: Nhập số tiền
    const { value: amount } = await Swal.fire({
      title: 'Nhập số tiền cần nạp',
      input: 'number',
      inputLabel: 'Số tiền (VNĐ)',
      inputPlaceholder: 'VD: 100000',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonText: 'Hủy',
      confirmButtonText: 'Tiếp tục',
      inputValidator: (value) => {
        if (!value || value <= 0) return 'Vui lòng nhập số tiền hợp lệ!'
        if (value < 10000) return 'Số tiền nạp tối thiểu là 10.000đ!'
      }
    });
    if (!amount) return;

    // Bước 2: Chọn phương thức thanh toán
    const { value: method } = await Swal.fire({
      title: 'Chọn phương thức nạp tiền',
      html: `
        <p style="margin-bottom:16px;color:#6b7280;font-size:14px">Số tiền: <b style="color:#ef4444">${Number(amount).toLocaleString('vi-VN')}đ</b></p>
        <div style="display:flex;gap:12px;justify-content:center">
          <label style="cursor:pointer;border:2px solid #e5e7eb;border-radius:12px;padding:16px 24px;text-align:center;transition:all .2s;min-width:120px" id="lbl-vnpay">
            <input type="radio" name="pay-method" value="VNPAY" style="display:none" />
            <div style="font-size:28px;margin-bottom:6px">🏦</div>
            <div style="font-weight:600;font-size:14px">VNPay</div>
            <div style="font-size:11px;color:#9ca3af">Chuyển hướng thanh toán</div>
          </label>
          <label style="cursor:pointer;border:2px solid #e5e7eb;border-radius:12px;padding:16px 24px;text-align:center;transition:all .2s;min-width:120px" id="lbl-sepay">
            <input type="radio" name="pay-method" value="SEPAY" style="display:none" />
            <div style="font-size:28px;margin-bottom:6px">📱</div>
            <div style="font-weight:600;font-size:14px">SePay</div>
            <div style="font-size:11px;color:#9ca3af">Quét mã QR ngân hàng</div>
          </label>
        </div>
      `,
      showCancelButton: true,
      cancelButtonText: 'Hủy',
      confirmButtonText: 'Thanh toán',
      confirmButtonColor: '#ef4444',
      didOpen: () => {
        const labels = document.querySelectorAll('label[id^="lbl-"]');
        labels.forEach(lbl => {
          lbl.addEventListener('click', () => {
            labels.forEach(l => l.style.borderColor = '#e5e7eb');
            lbl.style.borderColor = '#ef4444';
            lbl.querySelector('input').checked = true;
          });
        });
        // Chọn mặc định VNPay
        document.getElementById('lbl-vnpay').click();
      },
      preConfirm: () => {
        const checked = document.querySelector('input[name="pay-method"]:checked');
        if (!checked) { Swal.showValidationMessage('Vui lòng chọn phương thức!'); return false; }
        return checked.value;
      }
    });
    if (!method) return;

    // Bước 3: Thực hiện thanh toán
    try {
      Swal.fire({ title: 'Đang khởi tạo giao dịch...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

      const res = await paymentAPI.topupWallet({
        userId: clerkUser.id,
        amount: Number(amount),
        method: method
      });

      if (method === 'VNPAY') {
        // VNPay: redirect tới trang thanh toán, sau đó sẽ quay về /profile
        if (res && res.paymentUrl) {
          window.location.href = res.paymentUrl;
        } else {
          toast.error('Không lấy được link thanh toán');
          Swal.close();
        }
      } else if (method === 'SEPAY') {
        // SePay: hiển thị mã QR trong dialog và tiến hành Polling
        if (res && res.paymentUrl) {
          // Lưu lại orderId (TOPUP_...) để poll
          const topupOrderId = res.orderId;
          
          let pollInterval;
          await Swal.fire({
            title: 'Quét mã QR để nạp tiền',
            html: `
              <div style="text-align:center">
                <p style="color:#6b7280;font-size:14px;margin-bottom:12px">
                  Số tiền: <b style="color:#ef4444">${Number(amount).toLocaleString('vi-VN')}đ</b>
                </p>
                <img src="${res.paymentUrl}" alt="QR Code" style="max-width:280px;margin:0 auto;border-radius:12px;border:1px solid #e5e7eb" />
                <p style="margin-top:12px;font-size:12px;color:#9ca3af">
                  Mở app ngân hàng và quét mã QR trên.<br/>Vui lòng đợi vài giây máy chủ sẽ tự động xác nhận...
                </p>
              </div>
            `,
            showConfirmButton: false, // Ẩn luôn nút thanh toán thủ công để ngăn thao tác vội
            showCancelButton: true,
            cancelButtonText: 'Đóng/Hủy',
            width: 420,
            didOpen: () => {
              // Bắt đầu polling
              pollInterval = setInterval(async () => {
                try {
                   const paymentStatusRes = await paymentAPI.getPaymentByOrderId(topupOrderId);
                   if (paymentStatusRes && paymentStatusRes.status === 'SUCCESS') {
                      clearInterval(pollInterval);
                      Swal.close();
                      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Nạp tiền thành công!', showConfirmButton: false, timer: 3000 });
                      
                      // Cập nhật lại ví
                      const [wInfo, wHist] = await Promise.all([
                        paymentAPI.getWallet(clerkUser.id),
                        paymentAPI.getWalletHistory(clerkUser.id)
                      ]);
                      setWalletInfo(wInfo || { balance: 0, currency: 'VND' });
                      setWalletHistory(wHist || []);
                   }
                } catch (e) {
                   console.error("Lỗi khi kiểm tra trạng thái SEPAY nạp tiền:", e);
                }
              }, 3000);
            },
            willClose: () => {
              // Dọn dẹp interval nếu user tắt popup trước khi có kết quả
              if (pollInterval) {
                 clearInterval(pollInterval);
              }
            }
          });
        } else {
          toast.error('Không tạo được mã QR');
          Swal.close();
        }
      }
    } catch (error) {
      toast.error('Lỗi khi nạp tiền, vui lòng thử lại sau');
      console.error(error);
      Swal.close();
    }
  };

  /* loading */
  if (loading) return (
    <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-950' : 'bg-gray-50'}`}>
      <div className="flex flex-col items-center gap-3">
        <Loader className="w-10 h-10 animate-spin text-emerald-600" />
        <p className="text-gray-400 text-sm">Đang tải thông tin...</p>
      </div>
    </div>
  );

  /* inner components (after hooks) */
  const ProgressChart = () => {
    const data = {
      datasets: [{ data: [profileCompletion.percent, 100 - profileCompletion.percent], backgroundColor: ['#10b981', isDark ? '#374151' : '#e5e7eb'], borderWidth: 0 }],
    };
    return (
      <div className="relative w-28 h-28 mx-auto">
        <Doughnut data={data} options={{ cutout: '78%', plugins: { legend: { display: false }, tooltip: { enabled: false } }, animation: { duration: 1000 } }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-red-500">{profileCompletion.percent}%</span>
          <span className="text-[10px] text-gray-400">Hoàn thiện</span>
        </div>
      </div>
    );
  };

  /* ══════════════════════════ JSX ══════════════════════════ */
  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-950 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* 3 COLUMN FLEX */}
        <div className="flex gap-5 items-start">

          {/* ══ CỘT 1: SIDEBAR ══ */}
          <aside className={`hidden lg:flex flex-col w-[260px] shrink-0 rounded-3xl border shadow-xl sticky top-6 self-start
            ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
            <div className="p-6 flex flex-col gap-3">

              {/* Avatar + name */}
              <div className={`flex items-center gap-3 pb-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                {clerkUser?.imageUrl
                  ? <img src={clerkUser.imageUrl} alt="" className="w-11 h-11 rounded-full object-cover ring-2 ring-red-100 shrink-0" />
                  : <div className="w-11 h-11 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white font-black text-lg shrink-0">{displayName?.[0]?.toUpperCase()}</div>
                }
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{displayName}</p>
                  <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{profileData?.email}</p>
                </div>
              </div>

              {/* Tier */}
              <div className="px-3 py-2 rounded-xl" style={{ background: `${tier.color}15` }}>
                <div className="flex items-center gap-2">
                  <TierIcon size={14} style={{ color: tier.color }} />
                  <span className="font-bold text-xs" style={{ color: tier.color }}>Hạng {tier.label}</span>
                </div>
              </div>

              <p className={`text-[10px] font-bold uppercase tracking-widest px-1 pt-1 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Điều hướng</p>

              {/* Nav */}
              <nav className="space-y-0.5">
                {MAIN_NAV.map(item => {
                  const active = activeTab === item.id;
                  const isOrders = item.id === 'orders';
                  return (
                    <div key={item.id}>
                      <button
                        onClick={() => {
                          if (isOrders) { setOrdersExpanded(p => !p); setActiveTab('orders'); }
                          else { setActiveTab(item.id); setOrdersExpanded(false); }
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all text-left
                          ${active ? 'bg-red-500 text-white shadow-md' : isDark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-600 hover:bg-red-50'}`}
                      >
                        <div className={`p-1.5 rounded-lg shrink-0 ${active ? 'bg-red-600' : isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                          <item.icon size={16} />
                        </div>
                        <span className="font-medium text-sm flex-1">{item.label}</span>
                        {isOrders && <ChevronDown size={14} className={`shrink-0 transition-transform ${ordersExpanded ? 'rotate-180' : ''} ${active ? 'text-white/70' : 'text-gray-400'}`} />}
                      </button>

                      <AnimatePresence>
                        {isOrders && ordersExpanded && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden ml-4 mt-0.5 space-y-0.5">
                            {ORDERS_SUB.map(sub => {
                              const subActive = orderType === sub.id && activeTab === 'orders';
                              return (
                                <button key={sub.id} onClick={() => { setOrderType(sub.id); setActiveTab('orders'); setOrderStatus('all'); }}
                                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all
                                    ${subActive ? 'bg-red-500 text-white' : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-500 hover:bg-red-50 hover:text-red-600'}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${subActive ? 'bg-white' : 'bg-current opacity-40'}`} />
                                  <sub.icon size={12} />
                                  {sub.label}
                                </button>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </nav>

              <button onClick={handleLogout} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition mt-1
                ${isDark ? 'text-red-400 hover:bg-red-950/30' : 'text-red-500 hover:bg-red-50'}`}>
                <LogOut size={16} /> Đăng xuất
              </button>
            </div>
          </aside>

          {/* ══ CỘT 2: NỘI DUNG ══ */}
          <main className="flex-1 min-w-0 pb-24 lg:pb-6">
            <AnimatePresence mode="wait">

              {/* HỒ SƠ */}
              {activeTab === 'profile' && (
                <motion.div key="profile" variants={vMain} initial="hidden" animate="visible" className="space-y-4">

                  {/* Avatar card */}
                  <div className={`rounded-3xl shadow-xl p-8 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
                      <div className="relative shrink-0">
                        {clerkUser?.imageUrl
                          ? <img src={clerkUser.imageUrl} className="w-28 h-28 rounded-3xl object-cover ring-8 ring-red-500/10" alt="" />
                          : <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white text-4xl font-bold ring-8 ring-red-500/10">{displayName?.[0]?.toUpperCase()}</div>
                        }
                        <button className="absolute bottom-2 right-2 bg-red-500 p-2 rounded-xl shadow-xl">
                          <Camera size={16} className="text-white" />
                        </button>
                      </div>
                      <div className="text-center sm:text-left">
                        <h1 className="text-xl font-bold">{displayName}</h1>
                        <p className={`mt-0.5 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{profileData?.email}</p>
                        <div className="mt-3 flex flex-wrap gap-2 justify-center sm:justify-start">
                          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold">{profileData?.role?.[0]?.replace('ROLE_', '') || 'CUSTOMER'}</span>
                          <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: `${tier.color}20`, color: tier.color }}>Hạng {tier.label}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contact */}
                  <div className={`rounded-3xl shadow-xl p-8 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-bold text-sm flex items-center gap-2"><Phone size={15} className="text-red-500" />Thông tin liên hệ</h2>
                      <button onClick={() => setEditSection(editSection === 'contact' ? null : 'contact')}
                        className={`flex items-center gap-1.5 text-sm font-semibold transition ${editSection === 'contact' ? 'text-gray-500' : 'text-red-500 hover:text-red-600'}`}>
                        {editSection === 'contact' ? <><X size={13} /> Hủy</> : <><Edit size={13} /> Chỉnh sửa</>}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Field label="Số điện thoại" value={editPhone} isEdit={editSection === 'contact'} onChange={setEditPhone} fallback={profileData?.phoneNumber} isDark={isDark} />
                      <Field label="Tên hiển thị" value={displayName} isEdit={false} fallback={displayName} isDark={isDark} />
                    </div>
                    {editSection === 'contact' && (
                      <div className="flex justify-end gap-2 mt-4">
                        <button onClick={() => setEditSection(null)} disabled={saving} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-300 disabled:opacity-50">Hủy</button>
                        <button onClick={handleSavePhone} disabled={saving} className="px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 flex items-center gap-2 disabled:opacity-50">
                          {saving ? <Loader size={13} className="animate-spin" /> : <Check size={13} />} Lưu
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Addresses */}
                  <div className={`rounded-3xl shadow-xl p-8 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-bold text-sm flex items-center gap-2"><MapPin size={15} className="text-red-500" />Sổ địa chỉ</h2>
                      <button onClick={() => setEditSection(editSection === 'address' ? null : 'address')}
                        className={`flex items-center gap-1.5 text-sm font-semibold transition ${editSection === 'address' ? 'text-gray-500' : 'text-red-500 hover:text-red-600'}`}>
                        {editSection === 'address' ? <><X size={13} /> Hủy</> : <><Plus size={13} /> Thêm địa chỉ</>}
                      </button>
                    </div>
                    {profileData?.addresses?.length > 0 && (
                      <div className="space-y-2 mb-3">
                        {profileData.addresses.map((a, i) => (
                          <div key={i} className={`p-3.5 rounded-xl border ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-100 bg-gray-50'}`}>
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-semibold text-sm">{a.recipientName} <span className="font-normal text-xs text-gray-400">· {a.phoneNumber}</span></p>
                                <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{a.street}, {a.ward}, {a.district}, {a.city}</p>
                              </div>
                              {a.isDefault && <span className="shrink-0 ml-2 bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-full font-bold">Mặc định</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {!profileData?.addresses?.length && editSection !== 'address' && (
                      <div className={`text-center py-8 border-2 border-dashed rounded-xl mb-3 ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                        <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-1.5" />
                        <p className="text-sm text-gray-400">Chưa có địa chỉ nào</p>
                      </div>
                    )}
                    <AnimatePresence>
                      {editSection === 'address' && (
                        <motion.form onSubmit={handleAddAddress} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className={`p-4 rounded-xl border mb-3 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                            <p className="font-semibold text-sm mb-3">Thêm địa chỉ mới</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {[
                                { label: 'Tên người nhận', k: 'recipientName' },
                                { label: 'SĐT người nhận', k: 'phoneNumber' },
                                { label: 'Số nhà, đường', k: 'street', full: true },
                                { label: 'Phường / Xã', k: 'ward' },
                                { label: 'Quận / Huyện', k: 'district' },
                                { label: 'Tỉnh / TP', k: 'city', full: true },
                              ].map(({ label, k, full }) => (
                                <div key={k} className={full ? 'sm:col-span-2' : ''}>
                                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</label>
                                  <input required value={newAddress[k]} onChange={e => setNewAddress({ ...newAddress, [k]: e.target.value })}
                                    className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-red-400
                                      ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200 text-gray-800'}`} />
                                </div>
                              ))}
                              <div className="sm:col-span-2 flex items-center gap-2">
                                <input type="checkbox" id="dflt" checked={newAddress.isDefault} onChange={e => setNewAddress({ ...newAddress, isDefault: e.target.checked })} className="w-4 h-4 accent-red-500" />
                                <label htmlFor="dflt" className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Đặt làm địa chỉ mặc định</label>
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setEditSection(null)} disabled={saving} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-300">Hủy</button>
                            <button type="submit" disabled={saving} className="px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 flex items-center gap-2 disabled:opacity-50">
                              {saving ? <Loader size={13} className="animate-spin" /> : <Check size={13} />} Lưu địa chỉ
                            </button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

             {/* VÍ - PHIÊN BẢN HIỆN ĐẠI */}
{activeTab === 'wallet' && (
  <motion.div 
    key="wallet" 
    variants={vMain} 
    initial="hidden" 
    animate="visible" 
    className="space-y-8"
  >
    {/* === BALANCE CARD === */}
    <div className="relative overflow-hidden rounded-3xl shadow-2xl">
      {/* Background gradient + overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-red-600 via-rose-600 to-violet-700" />
      
      {/* Subtle noise/glass effect */}
      <div className="absolute inset-0 bg-[radial-gradient(at_40%_30%,rgba(255,255,255,0.25),transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(at_70%_80%,rgba(255,255,255,0.12),transparent)]" />

      <div className="relative p-10 lg:p-12 text-white">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                <Wallet size={22} />
              </div>
              <div>
                <p className="text-red-100 text-sm font-semibold tracking-widest">SỐ DƯ VÍ</p>
                <p className="text-xs text-red-100/70">Ví điện tử cá nhân</p>
              </div>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-xs text-red-100/70">Chủ tài khoản</p>
            <p className="font-semibold text-white">{displayName}</p>
          </div>
        </div>

        {/* Số dư lớn */}
        <div className="mt-2">
          <p className="text-6xl lg:text-7xl font-black tracking-[-3px] tabular-nums">
            {walletBal.toLocaleString('vi-VN')}
            <span className="text-4xl font-medium text-red-100 ml-1">₫</span>
          </p>
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-6 -top-6 w-32 h-32 border border-white/10 rounded-full" />
        <div className="absolute -left-8 bottom-8 w-24 h-24 border border-white/10 rounded-full" />
      </div>
    </div>

    {/* === ACTION BUTTONS === */}
    <div className="grid grid-cols-2 gap-4">
      <button 
        onClick={handleTopupWallet}
        className={`group relative overflow-hidden rounded-3xl p-6 border transition-all duration-300 active:scale-[0.985]
          ${isDark 
            ? 'bg-gray-900 border-gray-700 hover:border-red-500/50' 
            : 'bg-white border-gray-200 hover:border-red-500/30 hover:shadow-xl'}`}
      >
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <ArrowDownLeft size={28} />
          </div>
          <p className="font-semibold text-base">Nạp tiền</p>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Thêm tiền vào ví</p>
        </div>
      </button>

      <button 
        className={`group relative overflow-hidden rounded-3xl p-6 border transition-all duration-300 active:scale-[0.985]
          ${isDark 
            ? 'bg-gray-900 border-gray-700 hover:border-blue-500/50' 
            : 'bg-white border-gray-200 hover:border-blue-500/30 hover:shadow-xl'}`}
        onClick={() => {
          // Nếu muốn mở tab lịch sử (có thể mở modal hoặc scroll xuống)
          document.getElementById('wallet-history')?.scrollIntoView({ behavior: 'smooth' });
        }}
      >
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <History size={28} />
          </div>
          <p className="font-semibold text-base">Lịch sử</p>
          <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Xem tất cả giao dịch</p>
        </div>
      </button>
    </div>

    {/* === TRANSACTION HISTORY === */}
    <div id="wallet-history" className={`rounded-3xl border p-8 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <History size={20} className={isDark ? 'text-gray-300' : 'text-gray-700'} />
          <h3 className="font-semibold text-lg">Giao dịch gần đây</h3>
        </div>
        {walletHistory.length > 0 && (
          <span className={`text-xs px-3 py-1 rounded-full ${isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
            {walletHistory.length} giao dịch
          </span>
        )}
      </div>

      {walletLoading ? (
        <div className="py-16 flex flex-col items-center justify-center">
          <Loader className="w-9 h-9 animate-spin text-red-500 mb-3" />
          <p className="text-gray-400 text-sm">Đang tải lịch sử...</p>
        </div>
      ) : walletHistory.length > 0 ? (
        <div className="space-y-3">
          {walletHistory.map((tx, index) => {
            const isPositive = tx.amount > 0;
            const isTopup = tx.transactionType === 'TOPUP';
            const isRefund = tx.transactionType === 'REFUND';

            return (
              <motion.div 
                key={tx.id || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className={`flex items-center justify-between p-5 rounded-2xl border transition-all hover:shadow-sm
                  ${isDark ? 'bg-gray-800/60 border-gray-700 hover:border-gray-600' : 'bg-gray-50 border-gray-100 hover:border-gray-200'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0
                    ${isTopup 
                      ? 'bg-emerald-100 text-emerald-600' 
                      : isRefund 
                        ? 'bg-blue-100 text-blue-600' 
                        : 'bg-amber-100 text-amber-600'}`}
                  >
                    {isTopup ? <ArrowDownLeft size={24} /> 
                     : isRefund ? <Check size={24} /> 
                     : <Store size={24} />}
                  </div>

                  <div className="min-w-0">
                    <p className="font-semibold text-base leading-tight">
                      {tx.description || (isTopup ? 'Nạp tiền vào ví' : isRefund ? 'Hoàn tiền đơn hàng' : 'Thanh toán đơn hàng')}
                    </p>
                    <p className={`text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                      {new Date(tx.createdAt).toLocaleString('vi-VN', { 
                        hour: '2-digit', 
                        minute: '2-digit',
                        day: 'numeric',
                        month: 'short'
                      })}
                    </p>
                  </div>
                </div>

                <div className={`font-bold text-lg tabular-nums text-right ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                  {isPositive ? '+' : ''}{tx.amount.toLocaleString('vi-VN')} ₫
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className={`text-center py-20 border-2 border-dashed rounded-3xl ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="mx-auto w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
            <History size={32} className="text-gray-400" />
          </div>
          <p className={`font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Chưa có giao dịch nào</p>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Khi bạn nạp tiền hoặc thanh toán, lịch sử sẽ xuất hiện tại đây</p>
        </div>
      )}
    </div>
  </motion.div>
)}
              {/* ĐƠN HÀNG */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  {/* MOBILE NAV FOR ORDERS_SUB */}
                  <div className="lg:hidden flex overflow-x-auto gap-2 pb-1 hide-scrollbar">
                    {ORDERS_SUB.map(sub => {
                      const subActive = orderType === sub.id;
                      return (
                        <button key={sub.id} onClick={() => { setOrderType(sub.id); setOrderStatus('all'); }}
                          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border
                            ${subActive ? 'bg-red-500 text-white border-red-500 shadow-sm' : isDark ? 'bg-gray-900 text-gray-400 border-gray-800 hover:bg-gray-800' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
                          <sub.icon size={14} />
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                const tabs = orderType === 'online' ? ORDER_STATUSES_ONLINE : ORDER_STATUSES_STORE;
                const allOrds = orderType === 'online'
                  ? realOrders.filter(o => o.orderType === 'DELIVERY' || o.orderType === 'TAKEAWAY')
                  : realOrders.filter(o => o.orderType === 'DINE_IN');
                // Online: filter theo nhóm (CUSTOMER_STATUS_GROUP), Store: filter theo exact status
                const filtered = orderStatus === 'all'
                  ? allOrds
                  : orderType === 'online'
                    ? allOrds.filter(o => CUSTOMER_STATUS_GROUP[o.statusId] === orderStatus)
                    : allOrds.filter(o => o.statusId === orderStatus);
                return (
                  <motion.div key={`orders-${orderType}`} variants={vMain} initial="hidden" animate="visible"
                    className={`rounded-3xl shadow-xl border overflow-hidden ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>

                    <div className={`flex items-center gap-3 px-5 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                      {orderType === 'online' ? <Package size={18} className="text-red-500" /> : <Store size={18} className="text-red-500" />}
                      <div>
                        <h2 className="font-black text-sm">{orderType === 'online' ? 'Đơn online' : 'Đơn tại quán'}</h2>
                        <p className={`text-[11px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{orderType === 'online' ? 'Nguồn: WEB_ONLINE' : 'Nguồn: IN_RESTAURANT'}</p>
                      </div>
                      <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>{filtered.length} đơn</span>
                    </div>

                    <div className={`border-b overflow-x-auto ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                      <div className="flex min-w-max">
                        {tabs.map(s => {
                          const sel = orderStatus === s.id;
                          return (
                            <button key={s.id} onClick={() => setOrderStatus(s.id)}
                              className={`relative px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors
                                ${sel ? 'text-red-500' : isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                              {s.label}
                              {sel && <motion.span layoutId={`u-${orderType}`} className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500 rounded-full" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <AnimatePresence mode="popLayout">
                      {ordersLoading && filtered.length === 0
                        ? <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
                          <Loader className="w-8 h-8 animate-spin text-red-400 mx-auto mb-2" />
                          <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Đang tải đơn hàng...</p>
                        </motion.div>
                        : filtered.length === 0
                          ? <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-12">
                            <Package className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Không có đơn hàng nào</p>
                          </motion.div>
                          : filtered.map((o, i) => {
                            const isExpanded = expandedOrder === o.id;
                            const rounds = roundsCache[o.id] ?? [];
                            const isStore = orderType === 'store';
                            return (
                              <motion.div key={o.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ delay: i * 0.04 }}
                                className={`${i < filtered.length - 1 ? isDark ? 'border-b border-gray-800' : 'border-b border-gray-100' : ''}`}>

                                {/* ── Row chính ── */}
                                <div className={`flex items-center justify-between px-5 py-3.5 transition ${isDark ? 'hover:bg-gray-800/60' : 'hover:bg-gray-50'}`}>
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                                      {isStore ? <Store size={15} className="text-red-400" /> : <Package size={15} className="text-red-500" />}
                                    </div>
                                    <div>
                                      <p className="font-bold text-sm">{o.orderCode || o.id}</p>
                                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                        {o.date} · {o.items} món
                                        {isStore && o.rounds && <span className="ml-1.5 font-medium text-red-500">{o.rounds} lượt</span>}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <p className={`font-black text-sm ${isDark ? 'text-red-400' : 'text-red-500'}`}>{o.total.toLocaleString('vi-VN')}đ</p>
                                    {/* Status badge: online dùng nhóm + tooltip, store dùng exact */}
                                    {!isStore ? (
                                      <span className="relative group cursor-default">
                                        <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${CUSTOMER_GROUP_COLOR[CUSTOMER_STATUS_GROUP[o.statusId]] || STATUS_COLOR[o.statusId] || 'bg-gray-100 text-gray-600'}`}>
                                          {CUSTOMER_GROUP_LABEL[CUSTOMER_STATUS_GROUP[o.statusId]] || STATUS_LABEL[o.statusId] || o.statusId}
                                        </span>
                                        {/* Tooltip: hiện status nội bộ khi hover */}
                                        <span className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 shadow-lg ${isDark ? 'bg-gray-700 text-gray-200' : 'bg-gray-800 text-white'}`}>
                                          {STATUS_LABEL[o.statusId] || o.statusId}
                                          <span className={`absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent ${isDark ? 'border-t-gray-700' : 'border-t-gray-800'}`} />
                                        </span>
                                      </span>
                                    ) : (
                                      <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${STATUS_COLOR[o.statusId] || 'bg-gray-100 text-gray-600'}`}>{STATUS_LABEL[o.statusId] || o.statusId}</span>
                                    )}

                                    {/* ── Nút Hủy đơn: chỉ hiện khi đơn online ở PENDING_RECEPTION ── */}
                                    {!isStore && o.statusId === 'PENDING_RECEPTION' && (
                                      <button
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          const result = await Swal.fire({
                                            title: 'Xác nhận hủy đơn?',
                                            text: o.paymentStatus === 'PAID'
                                              ? 'Đơn đã thanh toán — tiền sẽ được hoàn vào ví của bạn.'
                                              : 'Đơn hàng sẽ bị hủy và không thể khôi phục.',
                                            icon: 'warning',
                                            showCancelButton: true,
                                            confirmButtonColor: '#ef4444',
                                            cancelButtonColor: '#6b7280',
                                            confirmButtonText: 'Hủy đơn',
                                            cancelButtonText: 'Quay lại',
                                            reverseButtons: true,
                                          });
                                          if (!result.isConfirmed) return;
                                          try {
                                            await orderAPI.cancelOrder(o.id, 'Khách hàng hủy đơn');
                                            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: o.paymentStatus === 'PAID' ? 'Đã hủy đơn — tiền sẽ hoàn vào ví!' : 'Đã hủy đơn thành công!', showConfirmButton: false, timer: 3000 });
                                            // Reload orders
                                            const t = await getToken();
                                            const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/orders/customer/${clerkUser.id}`, { headers: { Authorization: `Bearer ${t}` } });
                                            const raw = res.data?.data ?? res.data ?? [];
                                            setRealOrders(raw.map(ord => ({
                                              id: ord.id, orderCode: ord.orderCode, orderType: ord.orderType,
                                              statusId: ord.orderStatus, paymentStatus: ord.paymentStatus, paymentMethod: ord.paymentMethod,
                                              date: ord.createdAt ? new Date(ord.createdAt).toLocaleDateString('vi-VN') : '—',
                                              items: ord.items?.length ?? ord.orderRounds?.reduce((sum, r) => sum + (r.items?.length ?? 0), 0) ?? 0,
                                              total: ord.pricing?.totalAmount ?? 0, 
                                              subtotal: ord.pricing?.subtotal ?? 0,
                                              taxFee: ord.pricing?.taxFee ?? 0,
                                              walletDeduction: ord.pricing?.walletDeduction ?? 0,
                                              shippingFee: ord.shippingDetails?.shippingFee ?? 0,
                                              rounds: ord.orderRounds?.length ?? 0, note: ord.note,
                                              itemDetails: ord.items ?? [], refundDetails: ord.refundDetails,
                                            })));
                                          } catch (err) {
                                            const msg = err?.response?.data?.message || 'Không thể hủy đơn.';
                                            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: msg, showConfirmButton: false, timer: 3500 });
                                          }
                                        }}
                                        className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all
                                        ${isDark
                                            ? 'bg-red-900/40 border-red-700 text-red-400 hover:bg-red-900/70'
                                            : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'}`}
                                        title="Hủy đơn hàng"
                                      >
                                        <X size={11} />
                                        Hủy đơn
                                      </button>
                                    )}

                                    {/* ── Nút Đã nhận hàng: chỉ hiện khi đơn online ở DELIVERED ── */}
                                    {!isStore && o.statusId === 'DELIVERED' && (
                                      <button
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          const result = await Swal.fire({
                                            title: 'Xác nhận đã nhận hàng?',
                                            text: 'Đơn hàng sẽ được hoàn tất và bạn sẽ nhận được điểm thành viên.',
                                            icon: 'question',
                                            showCancelButton: true,
                                            confirmButtonColor: '#10b981',
                                            cancelButtonColor: '#6b7280',
                                            confirmButtonText: 'Đã nhận hàng',
                                            cancelButtonText: 'Chưa nhận',
                                            reverseButtons: true,
                                          });
                                          if (!result.isConfirmed) return;
                                          try {
                                            await orderAPI.confirmDelivered(o.id);
                                            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Xác nhận thành công! Cảm ơn bạn đã đặt hàng 🎉', showConfirmButton: false, timer: 3000 });
                                            // Reload orders
                                            const t = await getToken();
                                            const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/orders/customer/${clerkUser.id}`, { headers: { Authorization: `Bearer ${t}` } });
                                            const raw = res.data?.data ?? res.data ?? [];
                                            setRealOrders(raw.map(ord => ({
                                              id: ord.id, orderCode: ord.orderCode, orderType: ord.orderType,
                                              statusId: ord.orderStatus, paymentStatus: ord.paymentStatus, paymentMethod: ord.paymentMethod,
                                              date: ord.createdAt ? new Date(ord.createdAt).toLocaleDateString('vi-VN') : '—',
                                              items: ord.items?.length ?? ord.orderRounds?.reduce((sum, r) => sum + (r.items?.length ?? 0), 0) ?? 0,
                                              total: ord.pricing?.totalAmount ?? 0, 
                                              subtotal: ord.pricing?.subtotal ?? 0,
                                              taxFee: ord.pricing?.taxFee ?? 0,
                                              walletDeduction: ord.pricing?.walletDeduction ?? 0,
                                              shippingFee: ord.shippingDetails?.shippingFee ?? 0,
                                              rounds: ord.orderRounds?.length ?? 0, note: ord.note,
                                              itemDetails: ord.items ?? [], refundDetails: ord.refundDetails,
                                            })));
                                            setTimeout(() => {
                                              refetch(t).catch(console.error);
                                            }, 1000);
                                          } catch (err) {
                                            const msg = err?.response?.data?.message || 'Không thể xác nhận.';
                                            Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: msg, showConfirmButton: false, timer: 3500 });
                                          }
                                        }}
                                        className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all
                                        ${isDark
                                            ? 'bg-emerald-900/40 border-emerald-700 text-emerald-400 hover:bg-emerald-900/70'
                                            : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'}`}
                                        title="Xác nhận đã nhận hàng"
                                      >
                                        <Check size={11} />
                                        Đã nhận hàng
                                      </button>
                                    )}

                                    {/* ── Nút In hóa đơn: chỉ hiện khi đơn online đã DELIVERED/COMPLETED, hoặc DINE_IN đã PAID/CLOSED ── */}
                                    {((!isStore && (o.statusId === 'DELIVERED' || o.statusId === 'COMPLETED')) || (isStore && (o.statusId === 'PAID' || o.statusId === 'CLOSED'))) && (() => {
                                      const cached = invoiceCache[o.id];
                                      const printCount = cached?.printCount ?? 0;
                                      const isPrinting = invoicePrintingId === o.id;
                                      return (
                                        <div className="flex flex-col items-end gap-0.5">
                                          <button
                                            onClick={() => handlePrintInvoice(o)}
                                            disabled={isPrinting}
                                            className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all
                                            ${isPrinting
                                                ? 'opacity-60 cursor-not-allowed bg-emerald-50 border-emerald-200 text-emerald-600'
                                                : isDark
                                                  ? 'bg-emerald-900/40 border-emerald-700 text-emerald-400 hover:bg-emerald-900/70'
                                                  : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                              }`}
                                            title="In hóa đơn"
                                          >
                                            {isPrinting
                                              ? <Loader size={11} className="animate-spin" />
                                              : <Printer size={11} />}
                                            In hóa đơn
                                          </button>
                                          {/* Badge số lần in */}
                                          <span className={`text-[10px] font-medium leading-none ${printCount > 0
                                              ? isDark ? 'text-emerald-400' : 'text-emerald-600'
                                              : isDark ? 'text-gray-600' : 'text-gray-400'
                                            }`}>
                                            {printCount > 0 ? `Đã in ${printCount} lần` : 'Chưa in'}
                                          </span>
                                        </div>
                                      );
                                    })()}

                                    {/* Expand button: online orders show items, store orders show rounds */}
                                    <button onClick={() => isStore ? handleToggleRounds(o.id) : setExpandedOrder(expandedOrder === o.id ? null : o.id)}
                                      className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition
                                      ${isExpanded
                                          ? 'bg-red-500 text-white'
                                          : isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                                      {roundsLoading && expandedOrder === o.id
                                        ? <Loader size={11} className="animate-spin" />
                                        : <ChevronDown size={11} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} />}
                                      {isStore ? 'Lượt đồ' : 'Chi tiết'}
                                    </button>
                                  </div>
                                </div>

                                {/* ── Expand chi tiết đơn online ── */}
                                <AnimatePresence>
                                  {!isStore && isExpanded && (
                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
                                      className="overflow-hidden">

                                      {/* 🗺️ Live tracking map — chỉ hiện khi đơn DELIVERY đang SHIPPING */}
                                      {o.orderType === 'DELIVERY' && o.statusId === 'SHIPPING' && (
                                        <div className={`mx-4 mt-4 rounded-xl overflow-hidden border shadow-sm ${isDark ? 'border-gray-700' : 'border-fuchsia-100'}`}>
                                          {/* Header badge */}
                                          <div className={`flex items-center gap-2 px-4 py-2.5 ${
                                            isDark ? 'bg-gray-800' : 'bg-gradient-to-r from-fuchsia-50 to-pink-50'
                                          } border-b ${isDark ? 'border-gray-700' : 'border-fuchsia-100'}`}>
                                            <div className="relative flex h-2.5 w-2.5">
                                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                                            </div>
                                            <span className={`text-xs font-bold ${isDark ? 'text-fuchsia-300' : 'text-fuchsia-700'}`}>
                                              🛵 LIVE — Theo dõi Shipper đang giao hàng
                                            </span>
                                            <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-semibold ${isDark ? 'bg-fuchsia-900/40 text-fuchsia-300' : 'bg-fuchsia-100 text-fuchsia-600'}`}>
                                              REALTIME GPS
                                            </span>
                                          </div>
                                          {/* Map */}
                                          <div style={{ height: '300px' }} className="relative">
                                            <ShipperMap
                                              role="customer"
                                              orderId={o.id}
                                              deliveryGps={o.deliveryGps}
                                              deliveryAddress={o.deliveryAddress}
                                              driverGps={o.driverGps}
                                            />
                                          </div>
                                        </div>
                                      )}

                                      <div className={`mx-4 mb-4 rounded-xl border ${isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                        {/* Items list */}
                                        <div className="p-4">
                                          <p className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Danh sách món</p>
                                          <div className="space-y-2">
                                            {(o.itemDetails ?? []).map((item, ii) => {
                                              const isCancelled = item.itemStatus === 'CANCELLED';
                                              return (
                                                <div key={ii} className={`flex justify-between items-center py-1.5 ${isCancelled ? 'opacity-60' : ''}`}>
                                                  <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isCancelled ? 'bg-red-400' : 'bg-green-400'
                                                      }`} />
                                                    <span className={`text-xs truncate ${isCancelled ? 'text-red-400 line-through' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                      {item.name} <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>×{item.quantity}</span>
                                                    </span>
                                                    {isCancelled && <span className="px-1 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-600">Đã hủy</span>}
                                                  </div>
                                                  <span className={`text-xs font-semibold shrink-0 ml-2 ${isCancelled ? 'text-red-300 line-through' : isDark ? 'text-gray-300' : 'text-gray-700'
                                                    }`}>
                                                    {item.subtotal.toLocaleString('vi-VN')}đ
                                                  </span>
                                                </div>
                                              );
                                            })}
                                          </div>

                                          {/* Pricing summary */}
                                          <div className={`mt-3 pt-3 border-t space-y-1 ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                            {o.subtotal > 0 && (
                                              <div className="flex justify-between text-xs">
                                                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>Tạm tính</span>
                                                <span className={isDark ? 'text-gray-300' : 'text-gray-600'}>{o.subtotal.toLocaleString('vi-VN')}đ</span>
                                              </div>
                                            )}
                                            {o.taxFee > 0 && (
                                              <div className="flex justify-between text-xs">
                                                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>Thuế VAT (10%)</span>
                                                <span className={isDark ? 'text-gray-300' : 'text-gray-600'}>{o.taxFee.toLocaleString('vi-VN')}đ</span>
                                              </div>
                                            )}
                                            {o.shippingFee > 0 && (
                                              <div className="flex justify-between text-xs">
                                                <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>Phí vận chuyển</span>
                                                <span className={isDark ? 'text-gray-300' : 'text-gray-600'}>{o.shippingFee.toLocaleString('vi-VN')}đ</span>
                                              </div>
                                            )}
                                            {o.walletDeduction > 0 && (
                                              <div className="flex justify-between text-xs text-red-500 font-semibold">
                                                <span>Trừ từ ví</span>
                                                <span>-{o.walletDeduction.toLocaleString('vi-VN')}đ</span>
                                              </div>
                                            )}
                                            <div className="flex justify-between text-xs font-bold">
                                              <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>Tổng cộng</span>
                                              <span className="text-red-500">{o.total.toLocaleString('vi-VN')}đ</span>
                                            </div>
                                            {/* Refund info */}
                                            {o.refundDetails && parseFloat(o.refundDetails.refundAmount ?? 0) > 0 && (
                                              <div className="flex justify-between text-xs">
                                                <span className="text-red-500 font-medium">💰 Hoàn tiền</span>
                                                <span className="text-red-500 font-bold">{parseFloat(o.refundDetails.refundAmount).toLocaleString('vi-VN')}đ
                                                  <span className={`ml-1 text-[10px] ${o.refundDetails.refundStatus === 'COMPLETED' ? 'text-green-600' : 'text-amber-500'}`}>
                                                    {o.refundDetails.refundStatus === 'COMPLETED' ? '✓ Đã hoàn' : '⏳ Chờ hoàn'}
                                                  </span>
                                                </span>
                                              </div>
                                            )}
                                          </div>

                                          {/* Payment status */}
                                          <div className={`mt-3 pt-3 border-t flex items-center justify-between ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Thanh toán</span>
                                            <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${o.paymentStatus === 'PAID' ? 'bg-green-100 text-green-700' :
                                              o.paymentStatus === 'UNPAID' ? 'bg-amber-100 text-amber-700' :
                                                'bg-gray-100 text-gray-600'
                                              }`}>
                                              {o.paymentStatus === 'PAID' ? 'Đã thanh toán' : o.paymentStatus === 'UNPAID' ? 'Chưa thanh toán' : (o.paymentStatus ?? '—')}
                                            </span>
                                          </div>

                                          {/* Customer phone */}
                                          {o.customerPhone && (
                                            <div className={`mt-2 flex items-center justify-between text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                              <span>📞 SĐT khách</span>
                                              <span className={`font-semibold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{o.customerPhone}</span>
                                            </div>
                                          )}

                                          {/* Note */}
                                          {o.note && (
                                            <div className={`mt-2 text-xs italic ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                              Ghi chú: {o.note}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>

                                {/* ── Expand lượt gọi món (chỉ store) ── */}
                                <AnimatePresence>
                                  {isStore && isExpanded && (
                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
                                      className="overflow-hidden">
                                      <div className={`mx-4 mb-4 rounded-xl border ${isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                        {roundsLoading && !roundsCache[o.id]
                                          ? <div className="flex items-center justify-center py-8 gap-2 text-gray-400 text-sm">
                                            <Loader size={16} className="animate-spin" /> Đang tải lượt...
                                          </div>
                                          : rounds.length === 0
                                            ? <div className="py-8 text-center text-sm text-gray-400">Chưa có lượt gọi món nào</div>
                                            : rounds.map((rnd, ri) => (
                                              <div key={rnd.roundId} className={`p-4 ${ri < rounds.length - 1 ? isDark ? 'border-b border-gray-700' : 'border-b border-gray-100' : ''}`}>
                                                {/* Round header */}
                                                <div className="flex items-center justify-between mb-2.5">
                                                  <div className="flex items-center gap-2">
                                                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black
                                                    ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'}`}>
                                                      {rnd.roundId}
                                                    </span>
                                                    <span className={`text-xs font-bold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                                                      Lượt {rnd.roundId}
                                                    </span>
                                                    <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>· {rnd.time ?? ''}</span>
                                                  </div>
                                                  <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${ROUND_STATUS_COLOR[rnd.status] || 'bg-gray-100 text-gray-600'}`}>
                                                    {ROUND_STATUS_LABEL[rnd.status] || rnd.status}
                                                  </span>
                                                </div>
                                                {/* Items trong lượt */}
                                                <div className="space-y-1.5 pl-8">
                                                  {(rnd.items ?? []).map((item, ii) => (
                                                    <div key={ii} className="flex justify-between items-center">
                                                      <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                                        {item.name ?? item.menuItemId} <span className="text-gray-400">×{item.qty ?? item.quantity}</span>
                                                      </span>
                                                      <span className={`text-xs font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                        {((item.price ?? Number(item.subtotal)) * (item.qty ?? item.quantity ?? 1) / (item.qty ?? item.quantity ?? 1)).toLocaleString('vi-VN')}đ / phần
                                                      </span>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            ))
                                        }
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </motion.div>
                            );
                          })
                      }
                    </AnimatePresence>

                  </motion.div>
                );
                  })()}
                </div>
              )}

              {/* LỊCH ĐẶT BÀN */}
              {activeTab === 'reservations' && (
                <motion.div key="reservations" variants={vMain} initial="hidden" animate="visible" className="space-y-4">
                  <CustomerReservations 
                    reservations={reservations}
                    setReservations={setReservations}
                    reservationsLoading={reservationsLoading}
                    isDark={isDark}
                    clerkUser={clerkUser}
                  />
                </motion.div>
              )}

              {/* THÔNG BÁO */}
              {activeTab === 'notifications' && (
                <motion.div key="notifications" variants={vMain} initial="hidden" animate="visible" className="space-y-6">
                  <div className={`rounded-3xl shadow-xl overflow-hidden border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    {/* Header */}
                    <div className={`px-6 py-5 border-b flex items-center justify-between ${isDark ? 'border-gray-800 bg-gray-900/50' : 'border-gray-100 bg-gray-50/50'}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center">
                          <RiNotification3Line size={20} className="text-red-500" />
                        </div>
                        <div>
                          <h2 className="font-bold text-base">Thông báo của bạn</h2>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Xem và quản lý tất cả thông báo hệ thống</p>
                        </div>
                      </div>
                      {unreadCount > 0 && (
                        <button 
                          onClick={handleMarkAllAsRead}
                          className={`text-xs font-bold px-4 py-2 rounded-xl transition-all ${
                            isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-red-500 border border-red-100 hover:bg-red-50'
                          }`}
                        >
                          Đánh dấu tất cả là đã đọc
                        </button>
                      )}
                    </div>

                    {/* Notifications List */}
                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                      {notifications.length > 0 ? (
                        notifications.map((notif, idx) => {
                          const isUnread = notif.status === 'UNREAD';
                          return (
                            <motion.div 
                              key={notif.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.03 }}
                              className={`p-5 flex gap-4 transition-all cursor-pointer group relative ${
                                isUnread 
                                  ? (isDark ? 'bg-red-500/5 hover:bg-red-500/10' : 'bg-red-50/50 hover:bg-red-50') 
                                  : (isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-50')
                              }`}
                              onClick={() => {
                                if (isUnread) handleMarkAsRead(notif.id);
                                notificationNavigator(notif, navigate, userRole);
                              }}
                            >
                              {/* Unread indicator dot */}
                              {isUnread && (
                                <div className="absolute right-6 top-1/2 -translate-y-1/2 w-2 h-2 bg-red-500 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                              )}

                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110 ${
                                isDark ? 'bg-gray-800' : 'bg-white'
                              }`}>
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                  notif.type?.startsWith('ORDER') ? 'bg-amber-100 text-amber-600' :
                                  notif.type?.startsWith('RESERVATION') ? 'bg-blue-100 text-blue-600' :
                                  notif.type?.startsWith('SHIFT') ? 'bg-indigo-100 text-indigo-600' :
                                  'bg-teal-100 text-teal-600'
                                }`}>
                                  <RiNotification3Line size={18} />
                                </div>
                              </div>

                              <div className="flex-1 min-w-0 pr-4">
                                <h3 className={`text-sm font-bold truncate mb-0.5 ${
                                  isUnread ? (isDark ? 'text-white' : 'text-gray-900') : (isDark ? 'text-gray-400' : 'text-gray-600')
                                }`}>
                                  {notif.title}
                                </h3>
                                <p className={`text-sm line-clamp-2 mb-2 leading-relaxed ${
                                  isUnread ? (isDark ? 'text-gray-300' : 'text-gray-700') : (isDark ? 'text-gray-500' : 'text-gray-500')
                                }`}>
                                  {notif.message}
                                </p>
                                <div className="flex items-center gap-3">
                                  <span className={`text-[11px] font-medium flex items-center gap-1 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                                    <History size={12} />
                                    {new Date(notif.createdAt).toLocaleString('vi-VN', { 
                                      hour: '2-digit', 
                                      minute: '2-digit',
                                      day: 'numeric',
                                      month: 'short'
                                    })}
                                  </span>
                                  {isUnread && (
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkAsRead(notif.id);
                                      }}
                                      className="text-[10px] font-bold text-red-500 hover:underline"
                                    >
                                      Đánh dấu đã đọc
                                    </button>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })
                      ) : (
                        <div className="text-center py-24">
                          <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 opacity-50">
                            <RiNotification3Line size={40} className="text-gray-400" />
                          </div>
                          <h3 className={`font-bold text-lg ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Chưa có thông báo nào</h3>
                          <p className={`text-sm mt-1 px-10 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            Bạn sẽ nhận được thông báo về đơn hàng, lịch đặt bàn và các chương trình khuyến mãi tại đây.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* HẠNG THÀNH VIÊN */}
              {activeTab === 'membership' && (
                <motion.div key="member" variants={vMain} initial="hidden" animate="visible" className="space-y-4">
                  <div className="relative rounded-3xl p-8 text-white overflow-hidden shadow-2xl" style={{ background: `linear-gradient(135deg, ${tier.color}f0, ${tier.color}99)` }}>
                    <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
                    <div className="relative flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                        <TierIcon size={28} />
                      </div>
                      <div>
                        <p className="text-xs text-white/70 uppercase tracking-widest font-semibold">Hạng hiện tại</p>
                        <p className="text-3xl font-black">{tier.label}</p>
                        <p className="text-sm text-white/80">Đã chi: {fmtMoney(spent)}</p>
                        <div className="mt-1 flex items-baseline gap-1.5">
                          <span className="text-xs text-white/80">Điểm tích luỹ:</span>
                          <span className="text-xl font-black text-yellow-300 drop-shadow-sm">{Math.floor(spent / 100000)}</span>
                          <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Điểm</span>
                        </div>
                      </div>
                    </div>
                    {tier.max !== Infinity && (
                      <div className="relative mt-4">
                        <div className="flex justify-between text-xs text-white/70 mb-1">
                          <span>{fmtMoney(spent)}</span>
                          <span>Còn {fmtMoney(tier.max - spent)} để lên hạng</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/25">
                          <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, ((spent - tier.min) / (tier.max - tier.min)) * 100)}%` }} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {TIERS.map(t => {
                      const Icon = t.icon;
                      const cur = t.label === tier.label;
                      return (
                        <div key={t.label} className={`rounded-xl p-4 text-center border-2 transition-all ${cur ? 'shadow-md scale-[1.03]' : isDark ? 'opacity-50' : 'opacity-60'}`}
                          style={{ borderColor: cur ? t.color : 'transparent', background: isDark ? (cur ? t.color + '18' : '#1f2937') : (cur ? t.color + '12' : '#f9fafb') }}>
                          <div className="mx-auto w-9 h-9 rounded-xl flex items-center justify-center mb-2" style={{ background: t.color + '20' }}>
                            <Icon size={17} style={{ color: t.color }} />
                          </div>
                          <p className="font-black text-sm" style={{ color: t.color }}>{t.label}</p>
                          {cur && <span className="text-[10px] font-bold" style={{ color: t.color }}>✓ Hiện tại</span>}
                        </div>
                      );
                    })}
                  </div>

                  <div className={`rounded-3xl shadow-xl p-8 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <h3 className="font-bold text-sm mb-3">🎁 Quyền lợi hạng {tier.label}</h3>
                    <ul className="space-y-2.5">
                      {[
                        'Tích điểm 1% mỗi đơn',
                        'Ưu tiên đặt bàn giờ cao điểm',
                        tier.label !== 'Đồng' ? 'Giảm 5% cho đơn online' : null,
                        tier.label === 'Kim Cương' ? 'Hỗ trợ VIP 24/7' : null,
                      ].filter(Boolean).map(b => (
                        <li key={b} className="flex items-center gap-2.5 text-sm">
                          <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: tier.color + '20' }}>
                            <Check size={10} style={{ color: tier.color }} />
                          </span>
                          <span className={isDark ? 'text-gray-300' : 'text-gray-600'}>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </main>

          {/* ══ CỘT 3: PANEL PHẢI ══ */}
          <div className="hidden xl:block w-[240px] shrink-0">
            <div className={`rounded-3xl shadow-xl border p-6 sticky top-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
              <h3 className="font-bold text-sm mb-4">Hoàn thiện hồ sơ</h3>
              <ProgressChart />
              <p className={`text-sm text-center mt-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {profileCompletion.percent === 100 ? '🎉 Hồ sơ hoàn chỉnh!' : `Còn thiếu ${profileCompletion.missing} mục`}
              </p>
              {profileCompletion.percent < 100 && (
                <button onClick={() => { setActiveTab('profile'); setEditSection('contact'); }}
                  className="w-full mt-3 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition">
                  Cập nhật ngay
                </button>
              )}
              <div className={`mt-4 pt-3 border-t space-y-2 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                {[
                  { label: 'Tên hiển thị', done: !!displayName },
                  { label: 'Email', done: !!profileData?.email },
                  { label: 'Số điện thoại', done: !!profileData?.phoneNumber },
                  { label: 'Địa chỉ', done: !!profileData?.addresses?.length },
                ].map(({ label, done }) => (
                  <div key={label} className="flex justify-between text-xs">
                    <span className={isDark ? 'text-gray-500' : 'text-gray-500'}>{label}</span>
                    <span className={done ? 'text-red-500 font-bold' : 'text-gray-300 font-bold'}>{done ? '✓' : '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>{/* end flex 3 col */}
      </div>{/* end container */}

      {/* MOBILE BOTTOM NAV */}
      <nav className={`fixed bottom-0 left-0 right-0 border-t z-30 lg:hidden ${isDark ? 'bg-gray-900/95 border-gray-800 backdrop-blur-xl' : 'bg-white/95 border-gray-200 backdrop-blur-xl'}`}>
        <div className="flex items-center justify-around py-2.5 max-w-md mx-auto">
          {MAIN_NAV.map(item => {
            const active = activeTab === item.id;
            return (
              <button key={item.id} onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-1 px-3 py-1.5 min-w-[4rem] transition-colors ${active ? 'text-red-500' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                <item.icon size={21} />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
export default UserProfile;
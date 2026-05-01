import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Loader2, ChevronDown, X, User, Phone, Edit3, ShoppingBag } from 'lucide-react';
import Swal from 'sweetalert2';
import { toast } from 'react-hot-toast';
import { reservationsAPI } from '../../services/reservationAPI';
import { areasAPI } from '../../services/tableAPI';
import PreOrderMenuModal from '../reservation/PreOrderMenuModal';

const vMain = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
};

const RES_STATUS_BG = { PENDING: 'bg-amber-100 text-amber-800', CONFIRMED: 'bg-blue-100 text-blue-800', COMPLETED: 'bg-emerald-100 text-emerald-800', CANCELLED: 'bg-red-100 text-red-800', NO_SHOW: 'bg-gray-100 text-gray-700' };
const RES_STATUS_TXT = { PENDING: 'Chờ duyệt', CONFIRMED: 'Đã xác nhận', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', NO_SHOW: 'Không đến' };

const TABS = [
    { id: 'all', label: 'Tất cả' },
    { id: 'PENDING', label: 'Chờ duyệt' },
    { id: 'CONFIRMED', label: 'Đã xác nhận' },
    { id: 'COMPLETED', label: 'Hoàn thành' },
    { id: 'CANCELLED', label: 'Đã hủy' }
];

// Component Modal Chỉnh sửa
const EditReservationModal = ({ reservation, onClose, onSave, isDark }) => {
    const [formData, setFormData] = useState({
        guestCount: reservation.guestCount,
        reservationDate: reservation.reservationDate,
        startTime: reservation.startTime ? new Date(reservation.startTime).toTimeString().slice(0, 5) : '18:00',
        tableId: reservation.tableId,
        specialRequests: reservation.specialRequests || reservation.notes || '',
    });
    const [areas, setAreas] = useState([]);
    const [selectedAreaId, setSelectedAreaId] = useState(reservation.areaId || '');
    const [availableTables, setAvailableTables] = useState([]);
    const [loadingTables, setLoadingTables] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Load Areas (Tầng) khi mount
    React.useEffect(() => {
        const fetchAreas = async () => {
            try {
                const data = await areasAPI.getAll();
                setAreas(data || []);
                if (!selectedAreaId && data?.length > 0) {
                    setSelectedAreaId(data[0].id);
                }
            } catch (err) {
                console.error("Lỗi lấy danh sách tầng:", err);
            }
        };
        fetchAreas();
    }, []);

    // Load bàn trống khi date/time/guest thay đổi
    React.useEffect(() => {
        const fetchTables = async () => {
            setLoadingTables(true);
            try {
                const tables = await reservationsAPI.getAvailableTables(formData.reservationDate, formData.startTime);
                // Lọc theo sức chứa
                const filtered = tables.filter(t => (t.maxCapacity || t.capacity || 4) >= formData.guestCount);
                setAvailableTables(filtered);
                
                // Nếu bàn hiện tại đang sửa vẫn nằm trong list bàn khả dụng, hãy ưu tiên giữ nó
                const isStillAvailable = filtered.some(t => t.id === reservation.tableId);
                // (Chỉ reset nếu đổi Giờ/Ngày mà bàn cũ không còn trống)
            } catch (err) {
                toast.error("Không thể tải danh sách bàn.");
            } finally {
                setLoadingTables(false);
            }
        };
        fetchTables();
    }, [formData.reservationDate, formData.startTime, formData.guestCount]);

    const filteredTables = availableTables.filter(t => t.areaId === selectedAreaId);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.tableId) {
            toast.error("Vui lòng chọn bàn.");
            return;
        }
        setSubmitting(true);
        try {
            const startStr = `${formData.reservationDate}T${formData.startTime}:00`;
            const payload = {
                guestCount: formData.guestCount,
                reservationDate: formData.reservationDate,
                startTime: startStr,
                tableId: formData.tableId,
                specialRequests: formData.specialRequests
            };
            await onSave(reservation.id, payload);
            toast.success("Cập nhật thành công!");
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.message || "Lỗi khi cập nhật.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white'}`}>
                <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-800/50">
                    <h3 className="font-serif font-black text-lg">Chỉnh sửa đặt bàn</h3>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5 ml-1">Số khách</label>
                            <input 
                                type="number" min="1" max="20"
                                value={formData.guestCount}
                                onChange={e => setFormData({ ...formData, guestCount: parseInt(e.target.value) })}
                                className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-red-500 transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5 ml-1">Ngày đến</label>
                            <input 
                                type="date"
                                value={formData.reservationDate}
                                onChange={e => setFormData({ ...formData, reservationDate: e.target.value })}
                                className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-red-500 transition-all"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5 ml-1">Giờ đến</label>
                        <input 
                            type="time"
                            value={formData.startTime}
                            onChange={e => setFormData({ ...formData, startTime: e.target.value })}
                            className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-red-500 transition-all"
                        />
                    </div>

                    {/* Hàng chọn Tầng */}
                    <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Chọn tầng</label>
                        <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                            {areas.map(area => {
                                const count = availableTables.filter(t => t.areaId === area.id).length;
                                return (
                                    <button
                                        key={area.id} type="button"
                                        onClick={() => setSelectedAreaId(area.id)}
                                        className={`px-4 py-1.5 rounded-full text-xs font-black whitespace-nowrap transition-all border-2 flex items-center gap-1.5
                                        ${selectedAreaId === area.id ? 'bg-amber-500 border-amber-500 text-white' : 'bg-transparent border-gray-100 dark:border-gray-800 text-gray-400 hover:border-amber-200'}`}
                                    >
                                        {area.name}
                                        <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${selectedAreaId === area.id ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-800'}`}>
                                            {count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Hàng chọn Bàn */}
                    <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Bàn trống tại {areas.find(a => a.id === selectedAreaId)?.name}</label>
                        <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto pr-1 custom-scrollbar min-h-[40px]">
                            {loadingTables ? (
                                <div className="col-span-4 py-4 flex flex-col items-center gap-2">
                                    <Loader2 size={20} className="animate-spin text-red-500" />
                                    <span className="text-[10px] font-bold text-gray-400">Đang tìm bàn...</span>
                                </div>
                            ) : filteredTables.length > 0 ? (
                                filteredTables.map(t => (
                                    <button 
                                        key={t.id} type="button"
                                        onClick={() => setFormData({ ...formData, tableId: t.id })}
                                        className={`py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.tableId === t.id ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-600' : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 text-gray-500 hover:border-red-200'}`}
                                    >
                                        Bàn {t.name}
                                    </button>
                                ))
                            ) : (
                                <div className="col-span-4 py-4 text-center">
                                    <span className="text-[10px] font-bold text-amber-500">Hết bàn trống tại tầng này</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5 ml-1">Yêu cầu đặc biệt</label>
                        <textarea 
                            value={formData.specialRequests}
                            onChange={e => setFormData({ ...formData, specialRequests: e.target.value })}
                            placeholder="Ghi chú thêm cho nhà hàng..."
                            className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-red-500 transition-all h-20 resize-none"
                        />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-3.5 rounded-2xl font-black text-sm bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all">Hủy</button>
                        <button type="submit" disabled={submitting} className="flex-1 py-3.5 rounded-2xl font-black text-sm bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-200 dark:shadow-none transition-all flex items-center justify-center gap-2">
                            {submitting && <Loader2 size={16} className="animate-spin" />}
                            Lưu thay đổi
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};

const CustomerReservations = ({
    reservations,
    setReservations,
    reservationsLoading,
    isDark,
    clerkUser
}) => {
    const [searchParams] = useSearchParams();
    const [statusFilter, setStatusFilter] = useState('all');
    const [expandedRes, setExpandedRes] = useState(null);
    const [editRes, setEditRes] = useState(null);
    const [preOrderEditRes, setPreOrderEditRes] = useState(null);

    // Handle URL parameter for auto-expanding reservation from notification
    useEffect(() => {
        const reservationId = searchParams.get('reservationId');
        const statusParam = searchParams.get('status');
        
        // If status parameter from notification (e.g., CANCELLED), set filter
        if (statusParam) {
            setStatusFilter(statusParam);
        }
        
        // Auto-expand reservation if specified
        if (reservationId && reservations.length > 0) {
            const reservation = reservations.find(r => r.id === reservationId);
            if (reservation) {
                setExpandedRes(reservationId);
                // Auto-scroll to the expanded reservation
                setTimeout(() => {
                    const element = document.getElementById(`reservation-${reservationId}`);
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 100);
            }
        }
    }, [searchParams, reservations]);

    const filtered = useMemo(() => {
        const baseList = statusFilter === 'all'
            ? reservations
            : reservations.filter(r => r.status === statusFilter);
        
        // Sắp xếp từ mới nhất -> cũ nhất
        return [...baseList].sort((a, b) => {
            const dA = a.startTime ? new Date(a.startTime).getTime() : new Date(a.reservationDate).getTime();
            const dB = b.startTime ? new Date(b.startTime).getTime() : new Date(b.reservationDate).getTime();
            return dB - dA; // Từ mới nhất -> cũ nhất
        });
    }, [reservations, statusFilter]);

    const handleUpdateRes = async (id, data) => {
        await reservationsAPI.update(id, data);
        // Refresh list
        const updatedData = await reservationsAPI.getByCustomer(clerkUser.id);
        const sorted = (updatedData || []).sort((a, b) => {
            const dA = a.startTime ? new Date(a.startTime).getTime() : new Date(a.reservationDate).getTime();
            const dB = b.startTime ? new Date(b.startTime).getTime() : new Date(b.reservationDate).getTime();
            return dB - dA;
        });
        setReservations(sorted);
    };

    const handleUpdatePreOrder = async (items) => {
        if (!preOrderEditRes) return;
        try {
            await reservationsAPI.update(preOrderEditRes.id, {
                preOrderItems: items
            });
            toast.success("Cập nhật món ăn đặt trước thành công!");
            setPreOrderEditRes(null);
            
            // Refresh list
            const updatedData = await reservationsAPI.getByCustomer(clerkUser.id);
            const sorted = (updatedData || []).sort((a, b) => {
                const dA = a.startTime ? new Date(a.startTime).getTime() : new Date(a.reservationDate).getTime();
                const dB = b.startTime ? new Date(b.startTime).getTime() : new Date(b.reservationDate).getTime();
                return dB - dA;
            });
            setReservations(sorted);
        } catch (error) {
            console.error("Lỗi khi cập nhật pre-order:", error);
            toast.error(error.response?.data?.message || "Không thể cập nhật danh sách món ăn.");
        }
    };

    return (
        <motion.div key="orders-reservations" variants={vMain} initial="hidden" animate="visible"
            className={`rounded-2xl shadow-sm border overflow-hidden flex flex-col ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>

            {/* Header */}
            <div className={`flex items-center gap-3 px-5 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                <Calendar size={18} className="text-red-500" />
                <div>
                    <h2 className="font-black text-sm">Lịch đặt bàn</h2>
                    <p className={`text-[11px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Danh sách bàn đã đặt của bạn</p>
                </div>
                <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                    {filtered.length} đơn
                </span>
            </div>

            {/* Tabs */}
            <div className={`border-b overflow-x-auto ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                <div className="flex min-w-max">
                    {TABS.map(s => {
                        const sel = statusFilter === s.id;
                        return (
                            <button key={s.id} onClick={() => setStatusFilter(s.id)}
                                className={`relative px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors
                            ${sel ? 'text-red-500' : isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}>
                                {s.label}
                                {sel && <motion.span layoutId={`u-reservations`} className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500 rounded-full" />}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto max-h-[500px] custom-scrollbar">
                <AnimatePresence mode="popLayout">
                    {reservationsLoading && filtered.length === 0
                        ? <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-red-400 mx-auto mb-2" />
                            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Đang tải đặt bàn...</p>
                        </motion.div>
                        : filtered.length === 0
                            ? <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-12">
                                <Calendar className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                                <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Không có lịch đặt bàn nào</p>
                            </motion.div>
                            : filtered.map((o, i) => {
                                const isExpanded = expandedRes === o.id;
                                const canEdit = (o.status === 'PENDING' || o.status === 'CONFIRMED') && 
                                               (new Date(o.startTime).getTime() - Date.now() > 4 * 60 * 60 * 1000);

                                return (
                                    <motion.div key={o.id} id={`reservation-${o.id}`} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                                        className={`${i < filtered.length - 1 ? isDark ? 'border-b border-gray-800' : 'border-b border-gray-100' : ''}`}>
                                        {/* Row chính */}
                                        <div className={`flex items-center justify-between px-5 py-3.5 transition ${isDark ? 'hover:bg-gray-800/60' : 'hover:bg-gray-50'}`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                                                    <Calendar size={15} className="text-amber-500" />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-sm">
                                                        {(o.startTime ? new Date(o.startTime) : new Date(o.reservationDate)).toLocaleString('vi-VN')}
                                                    </p>
                                                    <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                                        Bàn {o.tableName || 'Chờ gọi'} · {o.guestCount} khách
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${RES_STATUS_BG[o.status] || 'bg-gray-100 text-gray-600'}`}>
                                                    {RES_STATUS_TXT[o.status] || o.status}
                                                </span>

                                                {canEdit && (
                                                    <button 
                                                        onClick={() => setEditRes(o)}
                                                        className={`p-2 rounded-lg border transition-all ${isDark ? 'bg-blue-900/30 border-blue-800 text-blue-400 hover:bg-blue-900/50' : 'bg-blue-50 border-blue-100 text-blue-600 hover:bg-blue-100'}`}
                                                        title="Sửa đặt bàn"
                                                    >
                                                        <Edit3 size={12} />
                                                    </button>
                                                )}

                                                {o.status === 'PENDING' && (
                                                    <button
                                                        onClick={async (e) => {
                                                            e.stopPropagation();
                                                            const res = await Swal.fire({ title: 'Hủy đơn đặt bàn?', text: 'Bạn có chắc chắn muốn hủy lịch này không?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'Hủy lịch', cancelButtonText: 'Trở lại', background: isDark ? '#111827' : '#fff', color: isDark ? '#fff' : '#000' });
                                                            if (res.isConfirmed) {
                                                                try {
                                                                    await reservationsAPI.cancel(o.id, 'Khách tự hủy');
                                                                    toast.success('Hủy lịch thành công');
                                                                    const data = await reservationsAPI.getByCustomer(clerkUser.id);
                                                                    const sorted = (data || []).sort((a, b) => {
                                                                        const dA = a.startTime ? new Date(a.startTime).getTime() : new Date(a.reservationDate).getTime();
                                                                        const dB = b.startTime ? new Date(b.startTime).getTime() : new Date(b.reservationDate).getTime();
                                                                        return dB - dA;
                                                                    });
                                                                    setReservations(sorted);
                                                                } catch (e) { toast.error('Lỗi khi hủy'); }
                                                            }
                                                        }}
                                                        className={`flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all ${isDark ? 'bg-red-900/40 border-red-700 text-red-400 hover:bg-red-900/70' : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'}`}
                                                        title="Hủy đặt bàn"
                                                    >
                                                        <X size={11} /> Hủy
                                                    </button>
                                                )}

                                                <button onClick={() => setExpandedRes(isExpanded ? null : o.id)}
                                                    className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition
                                                  ${isExpanded
                                                            ? 'bg-amber-500 text-white'
                                                            : isDark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                                                    <ChevronDown size={11} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                                    Chi tiết
                                                </button>
                                            </div>
                                        </div>

                                        {/* Expand chi tiết */}
                                        <AnimatePresence>
                                            {isExpanded && (
                                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
                                                    className="overflow-hidden">
                                                    <div className={`mx-4 mb-4 rounded-xl border ${isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                                        <div className="p-4 space-y-3">
                                                            <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                <User size={14} />
                                                                <span className="font-semibold">{o.customerName}</span>
                                                            </div>
                                                            <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                <Phone size={14} />
                                                                <span className="font-semibold">{o.customerPhone}</span>
                                                            </div>
                                                            {(o.specialRequests || o.notes) && (
                                                                <div className={`mt-2 pt-2 border-t flex items-start gap-2 text-xs ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                                                                    <Edit3 size={14} className="mt-0.5" />
                                                                    <span className="italic leading-relaxed flex-1">
                                                                        {o.specialRequests || o.notes}
                                                                    </span>
                                                                </div>
                                                            )}
                                                            
                                                            {/* Pre-order Display */}
                                                            {o.preOrderItems && o.preOrderItems.length > 0 && (
                                                                <div className={`mt-2 pt-2 border-t text-xs ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                                                    <div className={`flex items-center justify-between font-bold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                                        <span className="flex items-center gap-1.5"><ShoppingBag size={14} className="text-red-500" /> Món đặt trước</span>
                                                                        {canEdit && (
                                                                            <button 
                                                                                onClick={() => setPreOrderEditRes(o)}
                                                                                className="text-red-500 hover:text-red-600 flex items-center gap-1"
                                                                            >
                                                                                <Edit3 size={12} /> Sửa món
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                    <ul className="space-y-1">
                                                                        {o.preOrderItems.map((item, idx) => (
                                                                            <li key={idx} className={`flex justify-between items-center ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                                <span className="truncate pr-2">{item.menuItemName}</span>
                                                                                <span className="font-semibold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">x{item.quantity}</span>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}
                                                            {canEdit && (!o.preOrderItems || o.preOrderItems.length === 0) && (
                                                                <div className={`mt-2 pt-2 border-t text-center ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                                                    <button 
                                                                        onClick={() => setPreOrderEditRes(o)}
                                                                        className={`text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors border ${isDark ? 'border-red-900 text-red-400 hover:bg-red-900/30' : 'border-red-200 text-red-600 hover:bg-red-50'}`}
                                                                    >
                                                                        + Đặt trước ngay món ăn
                                                                    </button>
                                                                </div>
                                                            )}

                                                            {o.cancelReason && (
                                                                <div className={`mt-2 pt-2 border-t flex items-start gap-2 text-xs border-red-100 text-red-500`}>
                                                                    <X size={14} className="mt-0.5" />
                                                                    <span className="leading-relaxed flex-1">
                                                                        Lý do hủy: {o.cancelReason}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </motion.div>
                                );
                            })
                    }
                </AnimatePresence>
            </div>

            {/* Modal Sửa */}
            <AnimatePresence>
                {editRes && (
                    <EditReservationModal 
                        reservation={editRes} 
                        isDark={isDark} 
                        onClose={() => setEditRes(null)} 
                        onSave={handleUpdateRes}
                    />
                )}
            </AnimatePresence>

            {/* PreOrder Config Modal */}
            <PreOrderMenuModal 
                isOpen={!!preOrderEditRes}
                onClose={() => setPreOrderEditRes(null)}
                onConfirm={handleUpdatePreOrder}
                initialItems={preOrderEditRes?.preOrderItems || []}
            />
        </motion.div>
    );
};

export default CustomerReservations;

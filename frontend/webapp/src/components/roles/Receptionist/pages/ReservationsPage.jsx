import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import {
    Calendar, Clock, Users, Phone, MapPin,
    CheckCircle2, XCircle, AlertCircle, UserCheck,
    Search, X, ChevronLeft, ChevronRight, Loader2
} from 'lucide-react';
import { reservationsAPI } from '../../../../services/reservationAPI';
import { toast } from '../../../../utils/toast';

/* ─── Status configuration ─── */
const STATUS_CONFIG = {
    pending: { label: 'Chờ xác nhận', color: '#f59e0b', bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200', fc: '#f59e0b', enum: 'PENDING' },
    confirmed: { label: 'Đã xác nhận', color: '#3b82f6', bg: 'bg-admin-primary-100', text: 'text-admin-primary-700', border: 'border-admin-primary-200', fc: '#3b82f6', enum: 'CONFIRMED' },
    completed: { label: 'Hoàn thành / Đã vào', color: '#22c55e', bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200', fc: '#22c55e', enum: 'COMPLETED' },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', fc: '#ef4444', enum: 'CANCELLED' },
    no_show: { label: 'Không đến', color: '#6b7280', bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200', fc: '#6b7280', enum: 'NO_SHOW' },
};

/* ─── Function to normalize Backend Reservation Entity to Frontend usage ─── */
const normalizeReservation = (r) => {
    let d = "1970-01-01";
    let t = "00:00";
    if (r.startTime) {
        d = r.startTime.split('T')[0];
        const timePart = r.startTime.split('T')[1];
        if (timePart) {
            t = timePart.substring(0, 5); // extract HH:mm
        }
    } else if (r.reservationDate) {
        d = r.reservationDate;
    }

    return {
        ...r,
        customerName: r.customerName || 'Khách vắng lai',
        partySize: r.guestCount || 0,
        tableNumber: r.tableName || r.tableId || 'N/A',
        phone: r.customerPhone || 'N/A',
        date: d,
        time: t,
        status: r.status ? r.status.toLowerCase() : 'pending',
    };
};

/* ─── Convert Normalized data → FullCalendar events ─── */
const toCalendarEvents = (reservations) =>
    reservations.map(r => ({
        id: r.id,
        title: `${r.time} · ${r.customerName} (${r.partySize} khách)`,
        start: `${r.date}T${r.time}:00`,
        end: r.endTime || `${r.date}T${r.time}:00`,
        backgroundColor: STATUS_CONFIG[r.status]?.fc || '#06b6d4',
        borderColor: STATUS_CONFIG[r.status]?.fc || '#06b6d4',
        textColor: '#ffffff',
        extendedProps: r,
    }));

/* ─── Small status badge ─── */
const StatusBadge = ({ status }) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG['pending'];
    return (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
            {cfg.label}
        </span>
    );
};

const ReservationsPage = () => {
    const calendarRef = useRef(null);
    const [reservations, setReservations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedEvent, setSelectedEvent] = useState(null); // reservation detail modal
    const [calendarView, setCalendarView] = useState('dayGridMonth');
    const [deepLinkReservationId, setDeepLinkReservationId] = useState(null);
    const [showCancelModal, setShowCancelModal] = useState(false); // modal xác nhận/nhập lý do hủy
    const [cancelReason, setCancelReason] = useState(''); // lý do hủy bàn
    const [isCancelling, setIsCancelling] = useState(false); // loading state khi hủy

    const location = useLocation();
    const navigate = useNavigate();

    const normalizedReservations = useMemo(() => reservations.map(normalizeReservation), [reservations]);

    /* ─── API Fetch ─── */
    const fetchReservations = async () => {
        try {
            setIsLoading(true);
            const data = await reservationsAPI.getAll();
            setReservations(data);
        } catch (error) {
            console.error("Fetch reservations error:", error);
            toast.error('Lỗi khi tải danh sách đặt bàn');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchReservations();
    }, []);

    useEffect(() => {
        const reservationId = new URLSearchParams(location.search).get('reservationId');
        setDeepLinkReservationId(reservationId);
    }, [location.search]);

    useEffect(() => {
        if (!deepLinkReservationId || !normalizedReservations.length) return;

        const target = normalizedReservations.find(r => r.id === deepLinkReservationId || r.targetId === deepLinkReservationId);
        if (target) {
            setSelectedEvent(target);
            if (calendarRef.current) {
                try {
                    calendarRef.current.getApi().gotoDate(target.date);
                } catch (e) {
                    console.warn('Không vào được ngày trong lịch:', e);
                }
            }
            setDeepLinkReservationId(null);
            navigate('/receptionist/reservations', { replace: true });
        }
    }, [deepLinkReservationId, normalizedReservations, navigate]);

    /* ─── Re-calc statistics ─── */
    const stats = useMemo(() => {
        const todayStr = new Date().toISOString().split('T')[0];
        let pending = 0, confirmed = 0, completed = 0, cancelled = 0, today = 0;
        
        normalizedReservations.forEach(r => {
            if (r.date === todayStr) today++;
            if (r.status === 'pending') pending++;
            if (r.status === 'confirmed') confirmed++;
            if (r.status === 'completed') completed++;
            if (r.status === 'cancelled') cancelled++;
        });
        return { today, pending, confirmed, completed, cancelled };
    }, [normalizedReservations]);

    /* ─── Filter reservations for sidebar list ─── */
    const filteredList = useMemo(() => {
        let list = normalizedReservations;
        if (statusFilter !== 'all') list = list.filter(r => r.status === statusFilter);
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(r =>
                r.customerName.toLowerCase().includes(q) ||
                r.phone.includes(q) ||
                r.tableNumber.toLowerCase().includes(q)
            );
        }
        return list.sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.time}`);
            const dateB = new Date(`${b.date}T${b.time}`);
            return dateA.getTime() - dateB.getTime();
        });
    }, [normalizedReservations, statusFilter, searchQuery]);

    const calendarEvents = useMemo(() => toCalendarEvents(reservations.map(normalizeReservation)), [reservations]);

    /* Calendar navigation helpers */
    const goToday = () => calendarRef.current?.getApi().today();
    const goPrev = () => calendarRef.current?.getApi().prev();
    const goNext = () => calendarRef.current?.getApi().next();
    const changeView = (v) => { setCalendarView(v); calendarRef.current?.getApi().changeView(v); };

    const handleEventClick = useCallback(({ event }) => {
        setSelectedEvent(event.extendedProps);
    }, []);

    const handleDateClick = useCallback(({ dateStr }) => {
        // Switch to day view on date click
        calendarRef.current?.getApi().changeView('timeGridDay', dateStr);
        setCalendarView('timeGridDay');
    }, []);

    /* ─── Actions (API calls) ─── */
    const handleConfirm = async (id) => { 
        try {
            const receptionistId = JSON.parse(localStorage.getItem('user') || '{}')?.userId;
            await reservationsAPI.confirm(id, receptionistId);
            toast.success(`Xác nhận đặt bàn #${id.substring(0,6)} thành công!`); 
            setSelectedEvent(null); 
            fetchReservations();
        } catch(e) {
            toast.error('Không thể xác nhận');
        }
    };

    const handleCancelClick = () => {
        // Mở modal yêu cầu nhập lý do hủy
        setShowCancelModal(true);
        setCancelReason('');
    };

    const handleCancelConfirm = async () => {
        if (!cancelReason.trim()) {
            toast.error('Vui lòng nhập lý do hủy bàn');
            return;
        }

        try {
            setIsCancelling(true);
            const receptionistId = JSON.parse(localStorage.getItem('user') || '{}')?.userId;
            await reservationsAPI.cancel(selectedEvent.id, cancelReason, receptionistId);
            toast.info(`Đã hủy đặt bàn #${selectedEvent.id.substring(0,6)}`); 
            setShowCancelModal(false);
            setCancelReason('');
            setSelectedEvent(null); 
            fetchReservations();
        } catch(e) {
            toast.error('Không thể hủy');
        } finally {
            setIsCancelling(false);
        }
    };

    const handleCheckIn = async (id) => { 
        try {
            const receptionistId = JSON.parse(localStorage.getItem('user') || '{}')?.userId;
            // Use updateStatus with staffId to track check-in performance
            await reservationsAPI.updateStatus(id, 'COMPLETED', receptionistId);
            toast.success(`Khách đã vào bàn (Check-in thành công)!`); 
            setSelectedEvent(null); 
            fetchReservations();
        } catch(e) {
            toast.error('Không thể Check-in');
        }
    };

    const VIEW_TABS = [
        { id: 'dayGridMonth', label: 'Tháng' },
        { id: 'timeGridWeek', label: 'Tuần' },
        { id: 'timeGridDay', label: 'Ngày' },
    ];

    if (isLoading && reservations.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="w-10 h-10 animate-spin text-admin-primary-500 mb-4" />
                <p className="text-gray-500 font-medium animate-pulse">Đang tải lịch đặt bàn...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">

            {/* ── Page Header ── */}
            <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-gradient-to-r from-admin-primary-400 to-admin-primary-600 rounded-full" />
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Lịch đặt bàn</h1>
                    <p className="text-sm text-gray-500">Quản lý và theo dõi đặt bàn của khách hàng từ Server</p>
                </div>
            </div>

            {/* ── Stats Cards ── */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                    { label: 'Hôm nay', value: stats.today, colorCls: 'border-admin-primary-100', numCls: 'text-admin-primary-600', sub: 'đặt bàn', subCls: 'text-admin-primary-400', iconBg: 'bg-admin-primary-50', iconColor: 'text-admin-primary-600', Icon: Calendar },
                    { label: 'Chờ xác nhận', value: stats.pending, colorCls: 'border-yellow-100', numCls: 'text-yellow-600', sub: stats.pending > 0 ? 'Cần xử lý' : '', subCls: 'text-yellow-500', iconBg: 'bg-yellow-50', iconColor: 'text-yellow-600', Icon: AlertCircle },
                    { label: 'Đã xác nhận', value: stats.confirmed, colorCls: 'border-admin-primary-100', numCls: 'text-admin-primary-600', sub: 'đặt bàn', subCls: 'text-gray-400', iconBg: 'bg-admin-primary-50', iconColor: 'text-admin-primary-600', Icon: CheckCircle2 },
                    { label: 'Hoàn thành / Đã vào', value: stats.completed, colorCls: 'border-green-100', numCls: 'text-green-600', sub: 'khách', subCls: 'text-gray-400', iconBg: 'bg-green-50', iconColor: 'text-green-600', Icon: UserCheck },
                    { label: 'Đã hủy', value: stats.cancelled, colorCls: 'border-red-100', numCls: 'text-red-600', sub: 'hôm nay', subCls: 'text-gray-400', iconBg: 'bg-red-50', iconColor: 'text-red-600', Icon: XCircle },
                ].map(({ label, value, colorCls, numCls, sub, subCls, iconBg, iconColor, Icon }) => (
                    <div key={label} className={`bg-white rounded-2xl shadow-sm border ${colorCls} p-5`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs text-gray-500 font-medium leading-tight">{label}</p>
                                <p className={`text-3xl font-extrabold mt-1 ${numCls}`}>{value}</p>
                                {sub && <p className={`text-xs font-medium mt-1 ${subCls}`}>{sub}</p>}
                            </div>
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg} ${iconColor} flex-shrink-0`}>
                                <Icon className="w-5 h-5" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Main Layout: Calendar + Sidebar ── */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">

                {/* ── Calendar Panel ── */}
                <div className="xl:col-span-8 bg-white rounded-2xl border-2 border-gray-100 shadow-sm overflow-hidden">

                    {/* Calendar toolbar */}
                    <div className="flex items-center justify-between px-6 py-4 border-b-2 border-gray-100 bg-gradient-to-r from-admin-primary-50 to-admin-primary-50">
                        <div className="flex items-center gap-2">
                            <button onClick={goPrev} className="p-2 hover:bg-white/70 rounded-xl transition-colors">
                                <ChevronLeft className="w-5 h-5 text-admin-primary-600" />
                            </button>
                            <button
                                onClick={goToday}
                                className="px-4 py-2 bg-white text-admin-primary-600 font-semibold text-sm rounded-xl border border-admin-primary-200 hover:bg-admin-primary-50 transition-colors shadow-sm"
                            >
                                Hôm nay
                            </button>
                            <button onClick={goNext} className="p-2 hover:bg-white/70 rounded-xl transition-colors">
                                <ChevronRight className="w-5 h-5 text-admin-primary-600" />
                            </button>
                        </div>

                        {/* View toggle */}
                        <div className="flex gap-1 bg-white rounded-xl p-1 border border-gray-200 shadow-sm">
                            {VIEW_TABS.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => changeView(tab.id)}
                                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${calendarView === tab.id
                                        ? 'bg-admin-primary-500 text-white shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* FullCalendar */}
                    <div className="p-4 fc-receptionist">
                        <FullCalendar
                            ref={calendarRef}
                            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                            initialView="dayGridMonth"
                            locale="vi"
                            headerToolbar={false}
                            events={calendarEvents}
                            eventClick={handleEventClick}
                            dateClick={handleDateClick}
                            editable={false}
                            selectable={true}
                            dayMaxEvents={3}
                            eventDisplay="block"
                            height="auto"
                            slotMinTime="07:00:00"
                            slotMaxTime="23:00:00"
                            allDaySlot={false}
                            eventClassNames="cursor-pointer rounded-lg text-xs font-semibold px-1"
                            buttonText={{ today: 'Hôm nay', month: 'Tháng', week: 'Tuần', day: 'Ngày' }}
                        />
                    </div>
                </div>

                {/* ── Sidebar: List ── */}
                <div className="xl:col-span-4 bg-white rounded-2xl border-2 border-gray-100 shadow-sm flex flex-col overflow-hidden">

                    {/* Sidebar header */}
                    <div className="px-5 py-4 border-b-2 border-gray-100 bg-gradient-to-r from-admin-primary-50 to-admin-primary-50">
                        <div className="flex items-center gap-2 mb-3">
                            <span className="w-1.5 h-5 rounded-full bg-gradient-to-b from-admin-primary-500 to-admin-primary-600 inline-block" />
                            <h3 className="text-sm font-extrabold text-gray-900">Danh sách đặt bàn</h3>
                            <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-admin-primary-100 text-admin-primary-700 border border-admin-primary-200">
                                {filteredList.length}
                            </span>
                        </div>

                        {/* Search */}
                        <div className="relative mb-3">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Tên, SĐT, số bàn..."
                                className="w-full pl-9 pr-8 py-2 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-admin-primary-400 transition-colors"
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                                    <X className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                                </button>
                            )}
                        </div>

                        {/* Status filter chips */}
                        <div className="flex gap-1.5 flex-wrap">
                            {[
                                { id: 'all', label: 'Tất cả' },
                                { id: 'pending', label: 'Chờ' },
                                { id: 'confirmed', label: 'Xác nhận' },
                                { id: 'completed', label: 'Xong/Đã vào' },
                                { id: 'cancelled', label: 'Hủy' },
                                { id: 'no_show', label: 'Không tới' }
                            ].map(f => (
                                <button
                                    key={f.id}
                                    onClick={() => setStatusFilter(f.id)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${statusFilter === f.id
                                        ? 'bg-admin-primary-500 text-white shadow-sm'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Reservation list */}
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-50 max-h-[600px]">
                        {filteredList.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                                <Calendar className="w-8 h-8 mb-2 text-admin-primary-200" />
                                <p className="text-sm font-medium">Không có đặt bàn thỏa mãn</p>
                            </div>
                        ) : filteredList.map(res => (
                            <div
                                key={res.id}
                                onClick={() => setSelectedEvent(res)}
                                className="p-4 cursor-pointer hover:bg-admin-primary-50/60 transition-colors"
                            >
                                <div className="flex items-start justify-between mb-2">
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">{res.customerName}</p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {new Date(res.date).toLocaleDateString('vi-VN')} · {res.time}
                                        </p>
                                    </div>
                                    <StatusBadge status={res.status} />
                                </div>
                                <div className="flex items-center gap-3 text-xs text-gray-500 mt-1.5 flex-wrap">
                                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-admin-primary-400" /> {res.partySize} người</span>
                                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-admin-primary-400" /> {res.tableNumber}</span>
                                    <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-admin-primary-400" /> {res.phone}</span>
                                </div>
                                {res.specialRequests && (
                                    <p className="mt-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 leading-tight">
                                        📌 YCĐB: {res.specialRequests}
                                    </p>
                                )}
                                {res.note && (
                                    <p className="mt-1 text-xs text-gray-600 bg-gray-100 border border-gray-200 rounded-lg px-2 py-1 leading-tight">
                                        📝 {res.note}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Detail Modal ── */}
            {selectedEvent && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedEvent(null)}>
                    <div
                        className="bg-white rounded-2xl shadow-2xl border-2 border-gray-100 w-full max-w-md overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal header */}
                        <div className={`px-6 py-5 border-b-2 border-gray-100 bg-gradient-to-br from-admin-primary-50 to-admin-primary-50`}>
                            <div className="flex items-start justify-between">
                                <div>
                                    <h2 className="text-xl font-extrabold text-gray-900">{selectedEvent.customerName}</h2>
                                    <StatusBadge status={selectedEvent.status} />
                                </div>
                                <button onClick={() => setSelectedEvent(null)} className="p-2 hover:bg-white/70 rounded-xl transition-colors">
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>
                        </div>

                        {/* Modal body */}
                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="flex items-center gap-2 text-gray-700">
                                    <Calendar className="w-4 h-4 text-admin-primary-500" />
                                    <span className="font-medium">{new Date(selectedEvent.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-700">
                                    <Clock className="w-4 h-4 text-admin-primary-500" />
                                    <span className="font-medium">{selectedEvent.time}</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-700">
                                    <Users className="w-4 h-4 text-admin-primary-500" />
                                    <span className="font-medium">{selectedEvent.partySize} người</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-700">
                                    <MapPin className="w-4 h-4 text-admin-primary-500" />
                                    <span className="font-medium">{selectedEvent.tableNumber || "Chưa có"} {selectedEvent.areaName ? `· ${selectedEvent.areaName}` : ''}</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-700 col-span-2">
                                    <Phone className="w-4 h-4 text-admin-primary-500" />
                                    <span className="font-medium">{selectedEvent.phone}</span>
                                </div>
                            </div>

                            {selectedEvent.specialRequests && (
                                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                                    <p className="text-xs font-semibold text-amber-800 mb-1">Yêu cầu đặc biệt</p>
                                    <p className="text-sm text-amber-700">{selectedEvent.specialRequests}</p>
                                </div>
                            )}

                            {selectedEvent.preOrderItems && selectedEvent.preOrderItems.length > 0 && (
                                <div className="p-3 bg-red-50 border border-red-100 rounded-xl">
                                    <p className="text-xs font-semibold text-red-800 mb-2 flex items-center gap-1.5">
                                        Món gọi trước <span className="px-1.5 py-0.5 bg-red-100 text-red-600 rounded-md text-[10px]">{selectedEvent.preOrderItems.reduce((acc, c) => acc + c.quantity, 0)} món</span>
                                    </p>
                                    <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                                        {selectedEvent.preOrderItems.map((item, idx) => (
                                            <li key={idx} className="flex justify-between items-center text-sm">
                                                <span className="text-red-900 truncate pr-2">{item.menuItemName}</span>
                                                <span className="font-bold text-red-700">x{item.quantity}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {selectedEvent.note && (
                                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl">
                                    <p className="text-xs font-semibold text-gray-600 mb-1">Ghi chú nội bộ</p>
                                    <p className="text-sm text-gray-700">{selectedEvent.note}</p>
                                </div>
                            )}
                        </div>

                        {/* Action buttons */}
                        <div className="px-6 pb-6 flex gap-2">
                            {selectedEvent.status === 'pending' && (
                                <>
                                    <button
                                        onClick={() => handleConfirm(selectedEvent.id)}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-xl hover:shadow-lg transition-all text-sm font-semibold"
                                    >
                                        <CheckCircle2 className="w-4 h-4" /> Xác nhận
                                    </button>
                                    <button
                                        onClick={handleCancelClick}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:shadow-lg transition-all text-sm font-semibold"
                                    >
                                        <XCircle className="w-4 h-4" /> Hủy
                                    </button>
                                </>
                            )}
                            {selectedEvent.status === 'confirmed' && (
                                <>
                                    <button
                                        onClick={() => handleCheckIn(selectedEvent.id)}
                                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-xl hover:shadow-lg transition-all text-sm font-semibold"
                                    >
                                        <UserCheck className="w-4 h-4" /> Khách cập bến (Complete)
                                    </button>
                                    <button
                                        onClick={handleCancelClick}
                                        className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors text-sm font-semibold"
                                    >
                                        Hủy
                                    </button>
                                </>
                            )}
                            {['completed', 'cancelled', 'no_show'].includes(selectedEvent.status) && (
                                <button
                                    onClick={() => setSelectedEvent(null)}
                                    className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors text-sm font-semibold"
                                >
                                    Đóng
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ─── FullCalendar custom CSS scoped to .fc-receptionist ─── */}
            <style>{`
                .fc-receptionist .fc-toolbar { display: none !important; }
                .fc-receptionist .fc-day-today { background-color: #ecfeff !important; }
                .fc-receptionist .fc-day-today .fc-daygrid-day-number { color: #06b6d4; font-weight: 800; }
                .fc-receptionist .fc-col-header-cell { background: #ecfeff; font-size: 0.75rem; font-weight: 700; color: #0891b2; border-color: #cffafe !important; }
                .fc-receptionist .fc-daygrid-day-number { font-size: 0.8rem; padding: 6px 8px; color: #374151; }
                .fc-receptionist .fc-event { border-radius: 8px !important; padding: 2px 6px !important; font-size: 0.7rem !important; cursor: pointer; }
                .fc-receptionist .fc-event:hover { filter: brightness(0.92); }
                .fc-receptionist .fc-daygrid-dot-event .fc-event-title { font-size: 0.7rem; }
                .fc-receptionist .fc-more-link { color: #06b6d4; font-size: 0.7rem; font-weight: 600; }
                .fc-receptionist .fc-scrollgrid { border-radius: 0 0 12px 12px; }
                .fc-receptionist .fc-timegrid-slot-label { font-size: 0.7rem; color: #9ca3af; }
                .fc-receptionist .fc-timegrid-event .fc-event-title { font-size: 0.7rem; font-weight: 600; }
                .fc-reception .fc-highlight { background: #a5f3fc !important; }
            `}</style>

            {/* ── Cancel Reason Modal ── */}
            {showCancelModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => !isCancelling && setShowCancelModal(false)}>
                    <div
                        className="bg-white rounded-2xl shadow-2xl border-2 border-gray-100 w-full max-w-md overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal header */}
                        <div className="px-6 py-5 border-b-2 border-gray-100 bg-gradient-to-br from-red-50 to-red-50">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h2 className="text-xl font-extrabold text-gray-900">Hủy đặt bàn</h2>
                                    <p className="text-sm text-gray-600 mt-1">Vui lòng nhập lý do chi tiết để hủy</p>
                                </div>
                                <button 
                                    onClick={() => !isCancelling && setShowCancelModal(false)} 
                                    className="p-2 hover:bg-white/70 rounded-xl transition-colors disabled:opacity-50"
                                    disabled={isCancelling}
                                >
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>
                        </div>

                        {/* Modal body */}
                        <div className="p-6 space-y-4">
                            {selectedEvent && (
                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                                    <p className="text-sm text-blue-900">
                                        <strong>Khách hàng:</strong> {selectedEvent.customerName}<br/>
                                        <strong>Bàn:</strong> {selectedEvent.tableNumber} · {selectedEvent.time} ngày {new Date(selectedEvent.date).toLocaleDateString('vi-VN')}
                                    </p>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Lý do hủy bàn *</label>
                                <textarea
                                    value={cancelReason}
                                    onChange={(e) => setCancelReason(e.target.value)}
                                    placeholder="Nhập lý do chi tiết (vd: Khách gọi để hủy, lý do: cô có việc bất ngờ, ...)"
                                    maxLength={200}
                                    disabled={isCancelling}
                                    className="w-full h-24 p-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-red-400 transition-colors disabled:opacity-50 disabled:bg-gray-100 resize-none"
                                />
                                <p className="text-xs text-gray-500 mt-1">{cancelReason.length}/200 ký tự</p>
                            </div>

                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                                <p className="text-xs text-amber-800">
                                    ⚠️ <strong>Chú ý:</strong> Hành động này sẽ không thể hoàn tác. Khách hàng sẽ nhận được thông báo hủy bàn.
                                </p>
                            </div>
                        </div>

                        {/* Modal footer */}
                        <div className="px-6 pb-6 flex gap-3">
                            <button
                                onClick={() => setShowCancelModal(false)}
                                disabled={isCancelling}
                                className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all text-sm font-semibold disabled:opacity-50"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={handleCancelConfirm}
                                disabled={isCancelling || !cancelReason.trim()}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:shadow-lg transition-all text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isCancelling ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" /> Đang hủy...
                                    </>
                                ) : (
                                    <>
                                        <XCircle className="w-4 h-4" /> Xác nhận hủy
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReservationsPage;

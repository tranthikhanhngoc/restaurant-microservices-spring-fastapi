import React, { useState, useEffect, useMemo } from 'react';
import { 
    ChevronLeft, 
    ChevronRight, 
    Clock, 
    Calendar as CalendarIcon, 
    Loader2, 
    CheckCircle2, 
    AlertCircle,
    QrCode,
    X
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { hrAPI } from '../../../../services/hrAPI'; 
import { useNotifications } from '../../../../hooks/useNotifications';
import { toast } from 'react-hot-toast';

const SchedulePage = () => {
    const { getToken, userId } = useAuth();
    const { user, isLoaded: userLoaded } = useUser();
    const { notifications } = useNotifications(user, !!userId);
    
    // --- STATE ---
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [allSchedules, setAllSchedules] = useState([]); 
    const [loading, setLoading] = useState(false);

    // State cho Modal QR và Modal Chi tiết
    const [showQRModal, setShowQRModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [leaveReason, setLeaveReason] = useState('');
    const [submittingLeave, setSubmittingLeave] = useState(false);

    // --- FETCH DATA ---
    const fetchSchedules = async () => {
        try {
            setLoading(true);
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth() + 1;
            const token = await getToken();
            localStorage.setItem('token', token);
            const data = await hrAPI.schedules.getByMonth(month, year);
            if (data) setAllSchedules(data);
        } catch (error) {
            console.error("Lỗi tải lịch:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestLeave = async () => {
        if (!leaveReason.trim()) return;
        try {
            setSubmittingLeave(true);
            const token = await getToken();
            localStorage.setItem('token', token);
            await hrAPI.schedules.requestLeave(selectedShift.id || selectedShift._id, leaveReason);
            setShowLeaveModal(false);
            setShowDetailsModal(false);
            setLeaveReason('');
            fetchSchedules();
        } catch (error) {
            console.error("Lỗi xin nghỉ:", error);
        } finally {
            setSubmittingLeave(false);
        }
    };

    useEffect(() => {
        fetchSchedules();
    }, [currentDate]);

    useEffect(() => {
        if (notifications.length > 0) {
            const lastNotif = notifications[0];
            const reloadTypes = ['CHECKIN_SUCCESS', 'SHIFT_CANCEL_APPROVED', 'SHIFT_CANCELLED'];
            if (reloadTypes.includes(lastNotif.type)) {
                console.log(`Nhận thông báo ${lastNotif.type}, đang cập nhật dữ liệu...`);
                toast.success(lastNotif.title || "Dữ liệu lịch làm việc đã được cập nhật!");
                fetchSchedules(); // Tải lại dữ liệu mới nhất
                setShowQRModal(false); 
                setShowDetailsModal(false);
                setShowLeaveModal(false);
            }
        }
    }, [notifications]);

    // --- FILTER & HELPERS ---
    const myShifts = useMemo(() => {
        if (!userId || !allSchedules.length) return [];
        return allSchedules.filter(s => s.employeeId === userId);
    }, [allSchedules, userId]);

    const getShiftsForDay = (dateObj) => {
        return myShifts.filter(s => {
            if (!s.date) return false;
            const [y, m, d] = s.date.split('-').map(Number);
            return d === dateObj.getDate() &&
                   (m - 1) === dateObj.getMonth() &&
                   y === dateObj.getFullYear();
        });
    };

    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDayIndex = firstDay.getDay(); 
        const days = [];
        for (let i = 0; i < startDayIndex; i++) days.push(null);
        for (let i = 1; i <= lastDay.getDate(); i++) days.push(new Date(year, month, i));
        return days;
    };

    const selectedShifts = getShiftsForDay(selectedDate);
    // For QR and Leave logic, we need to track which specific shift is being acted upon
    const [activeShiftIndex, setActiveShiftIndex] = useState(0);
    const selectedShift = selectedShifts[activeShiftIndex] || null;
    const daysOfWeek = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    const qrValue = selectedShift 
        ? `https://certifiedflavor.ngoccreative.com/verify-checkin/${selectedShift.id || selectedShift._id}`
        : '';

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-140px)] animate-in fade-in duration-500">
            
            {/* --- CỘT TRÁI: CALENDAR --- */}
            <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                {/* Header Calendar */}
                <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-white">
                    <h2 className="font-bold text-gray-800 text-xl flex items-center gap-2">
                        <CalendarIcon className="w-6 h-6 text-admin-primary-500" />
                        Lịch Của Tôi (Đầu Bếp)
                    </h2>
                    <div className="flex items-center gap-4">
                        <span className="text-gray-600 font-medium capitalize">
                            Tháng {currentDate.getMonth() + 1}, {currentDate.getFullYear()}
                        </span>
                        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                            <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))} className="p-1.5 hover:bg-white rounded-md transition shadow-sm">
                                <ChevronLeft className="w-5 h-5 text-gray-600" />
                            </button>
                            <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))} className="p-1.5 hover:bg-white rounded-md transition shadow-sm">
                                <ChevronRight className="w-5 h-5 text-gray-600" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Grid Calendar */}
                <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-100">
                    {daysOfWeek.map(d => (
                        <div key={d} className="py-3 text-center text-sm font-semibold text-gray-500">{d}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7 flex-1 overflow-y-auto auto-rows-fr">
                    {loading ? (
                        <div className="col-span-7 flex items-center justify-center h-64">
                            <Loader2 className="w-8 h-8 animate-spin text-admin-primary-500" />
                        </div>
                    ) : (
                        getDaysInMonth(currentDate).map((day, index) => {
                            if (!day) return <div key={`empty-${index}`} className="bg-gray-50 border border-gray-100/30"></div>;
                            const shifts = getShiftsForDay(day);
                            const isSelected = selectedDate.getDate() === day.getDate() && selectedDate.getMonth() === day.getMonth() && selectedDate.getFullYear() === day.getFullYear();
                            const isToday = new Date().toDateString() === day.toDateString();

                            return (
                                <div 
                                    key={day.toISOString()} 
                                    onClick={() => {
                                        setSelectedDate(day);
                                        setActiveShiftIndex(0);
                                        if (shifts.length > 0) setShowDetailsModal(true);
                                    }}
                                    className={`min-h-[100px] border p-2 cursor-pointer transition-all relative group flex flex-col ${isSelected ? 'border-admin-primary-500 bg-admin-primary-50 ring-1 ring-admin-primary-500 z-10' : 'border-gray-100 bg-white hover:bg-gray-50'}`}
                                >
                                    <div className="flex justify-between items-start">
                                        <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-admin-primary-500 text-white shadow-md shadow-admin-primary-200' : 'text-gray-700'}`}>
                                            {day.getDate()}
                                        </span>
                                    </div>
                                    {shifts.length > 0 && (
                                        <div className="mt-1 space-y-1 overflow-hidden">
                                            {shifts.map((s, i) => (
                                                <div key={s.id || s._id || i} className={`p-1 rounded text-[10px] font-bold truncate ${
                                                    s.status === 'PRESENT' ? 'bg-green-100 text-green-700' : 
                                                    s.status === 'CANCEL_REQUESTED' ? 'bg-orange-100 text-orange-700' :
                                                    s.status === 'CANCELLED' ? 'bg-gray-100 text-gray-500' :
                                                    'bg-admin-primary-100 text-admin-primary-700'
                                                }`}>
                                                    {s.startTime?.includes('T') ? s.startTime.split('T')[1].slice(0, 5) : s.startTime?.slice(0, 5)}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* --- CỘT PHẢI: CHI TIẾT CA LÀM --- */}
            <div className="hidden lg:flex w-80 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex-col relative overflow-hidden">
                <h3 className="text-lg font-bold text-gray-800 mb-1">Chi tiết ca làm</h3>
                <p className="text-sm text-gray-500 capitalize mb-6 border-b pb-4">
                    {new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(selectedDate)}
                </p>

                {selectedShifts.length > 0 ? (
                    <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                        {selectedShifts.map((s, index) => (
                            <div 
                                key={s.id || s._id || index}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                                    activeShiftIndex === index 
                                        ? 'bg-admin-primary-50 border-admin-primary-200 ring-1 ring-admin-primary-200' 
                                        : 'bg-white border-gray-100 hover:border-admin-primary-100'
                                }`}
                                onClick={() => setActiveShiftIndex(index)}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${
                                            activeShiftIndex === index ? 'bg-admin-primary-500' : 'bg-gray-400'
                                        }`}>
                                            <Clock className="w-4 h-4" />
                                        </div>
                                        <p className="font-bold text-gray-900">
                                            {s.startTime?.includes('T') ? s.startTime.split('T')[1].slice(0, 5) : s.startTime?.slice(0, 5)} - {s.endTime?.includes('T') ? s.endTime.split('T')[1].slice(0, 5) : s.endTime?.slice(0, 5)}
                                        </p>
                                    </div>
                                    {s.status === 'PRESENT' ? (
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                    ) : s.status === 'CANCEL_REQUESTED' ? (
                                        <AlertCircle className="w-5 h-5 text-orange-500" />
                                    ) : (
                                        <Clock className="w-5 h-5 text-admin-primary-400" />
                                    )}
                                </div>

                                <div className="flex justify-between items-center text-xs">
                                    <span className={`font-bold px-2 py-1 rounded-md ${
                                        s.status === 'PRESENT' ? 'bg-green-100 text-green-700' : 
                                        s.status === 'CANCEL_REQUESTED' ? 'bg-orange-100 text-orange-700' :
                                        s.status === 'CANCELLED' ? 'bg-gray-100 text-gray-500' :
                                        'bg-admin-primary-100 text-admin-primary-700'
                                    }`}>
                                        {s.status === 'PRESENT' ? 'Đã chấm công' : 
                                         s.status === 'CANCEL_REQUESTED' ? 'Đang xin nghỉ' :
                                         s.status === 'CANCELLED' ? 'Đã duyệt nghỉ' :
                                         'Chờ làm việc'}
                                    </span>
                                    
                                    {activeShiftIndex === index && s.status !== 'PRESENT' && s.status !== 'CANCEL_REQUESTED' && s.status !== 'CANCELLED' && (
                                        <div className="flex gap-2">
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setShowQRModal(true); }}
                                                className="p-2 bg-gray-900 text-white rounded-lg hover:bg-black transition-colors"
                                                title="Chấm công QR"
                                            >
                                                <QrCode className="w-4 h-4" />
                                            </button>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setShowLeaveModal(true); }}
                                                className="p-2 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                                                title="Xin nghỉ"
                                            >
                                                <AlertCircle className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 opacity-60">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                             <CalendarIcon className="w-10 h-10 text-gray-200" />
                        </div>
                        <p className="font-bold text-gray-400">Không có ca làm việc</p>
                        <p className="text-xs text-gray-400 px-8 mt-2">Dữ liệu được quản lý bởi bộ phận Nhân sự.</p>
                    </div>
                )}
            </div>

            {/* --- MODAL CHI TIẾT CA LÀM (MOBILE) --- */}
            {showDetailsModal && selectedShift && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h3 className="font-bold text-gray-800 text-lg">Chi tiết ca làm việc</h3>
                            <button onClick={() => setShowDetailsModal(false)} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition text-gray-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                            <div className="flex items-center justify-between text-gray-500 text-sm mb-2">
                                <span className="capitalize font-medium">{new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).format(selectedDate)}</span>
                                <span className="bg-admin-primary-100 text-admin-primary-700 font-bold px-3 py-1 rounded-full text-[10px] uppercase">Lịch làm việc</span>
                            </div>

                            {selectedShifts.map((s, index) => (
                                <div 
                                    key={s.id || s._id || index}
                                    className={`p-4 rounded-2xl border transition-all ${
                                        activeShiftIndex === index 
                                            ? 'bg-admin-primary-50 border-admin-primary-200 ring-1 ring-admin-primary-200' 
                                            : 'bg-white border-gray-100'
                                    }`}
                                    onClick={() => setActiveShiftIndex(index)}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white ${
                                                activeShiftIndex === index ? 'bg-admin-primary-500' : 'bg-gray-400'
                                            }`}>
                                                <Clock className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Thời gian</p>
                                                <p className="font-bold text-gray-900">
                                                    {s.startTime?.includes('T') ? s.startTime.split('T')[1].slice(0, 5) : s.startTime?.slice(0, 5)} - {s.endTime?.includes('T') ? s.endTime.split('T')[1].slice(0, 5) : s.endTime?.slice(0, 5)}
                                                </p>
                                            </div>
                                        </div>
                                        {s.status === 'PRESENT' && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-wider ${
                                            s.status === 'PRESENT' ? 'bg-green-100 text-green-700' : 
                                            s.status === 'CANCEL_REQUESTED' ? 'bg-orange-100 text-orange-700' :
                                            s.status === 'CANCELLED' ? 'bg-gray-100 text-gray-500' :
                                            'bg-admin-primary-100 text-admin-primary-700'
                                        }`}>
                                            {s.status === 'PRESENT' ? 'Hoàn tất' : 
                                             s.status === 'CANCEL_REQUESTED' ? 'Đang xin nghỉ' :
                                             s.status === 'CANCELLED' ? 'Đã duyệt nghỉ' :
                                             'Chờ làm việc'}
                                        </span>

                                        {activeShiftIndex === index && s.status !== 'PRESENT' && s.status !== 'CANCEL_REQUESTED' && s.status !== 'CANCELLED' && (
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); setShowDetailsModal(false); setShowQRModal(true); }}
                                                    className="p-2 bg-gray-900 text-white rounded-lg"
                                                >
                                                    <QrCode className="w-4 h-4" />
                                                </button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); setShowLeaveModal(true); }}
                                                    className="p-2 bg-white border border-red-200 text-red-600 rounded-lg"
                                                >
                                                    <AlertCircle className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {activeShiftIndex === index && s.note && (
                                        <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-100 text-[10px] text-amber-900 italic">
                                            "{s.note}"
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL HIỂN THỊ MÃ QR --- */}
            {showQRModal && selectedShift && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full relative flex flex-col items-center animate-in zoom-in-95 duration-200">
                        {/* Close button */}
                        <button 
                            onClick={() => setShowQRModal(false)}
                            className="absolute top-4 right-4 p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition"
                        >
                            <X className="w-5 h-5 text-gray-500" />
                        </button>

                        <h3 className="text-xl font-bold text-gray-800 mb-2 font-serif uppercase tracking-tight">Quét mã để chấm công</h3>
                        <p className="text-xs text-gray-500 mb-6 text-center leading-relaxed font-medium">
                            Vui lòng sử dụng ứng dụng di động của bạn để quét mã này tại khu vực làm việc của đầu bếp.
                        </p>

                        <div className="p-5 bg-white border-4 border-admin-primary-50 rounded-[2.5rem] flex justify-center shadow-inner relative overflow-hidden group">
                           <div className="absolute inset-0 bg-gradient-to-br from-admin-primary-50/20 to-transparent transition-opacity group-hover:opacity-0"></div>
                            <QRCodeCanvas
                                value={qrValue}
                                size={220}
                                bgColor={"#ffffff"}
                                fgColor={"#000000"}
                                level={"H"}
                                includeMargin={true}
                                imageSettings={{
                                    src: "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
                                    height: 40,
                                    width: 40,
                                    excavate: true,
                                }}
                            />
                        </div>

                        <div className="mt-8 text-[9px] font-black text-gray-300 text-center uppercase tracking-[0.2em]">
                            Auth Token ID: {selectedShift.id?.slice(-8).toUpperCase()}
                            <br/>
                            {new Date().toLocaleString('vi-VN')}
                        </div>
                        
                        <button 
                            onClick={() => {
                                fetchSchedules();
                                setShowQRModal(false);
                            }}
                            className="mt-6 w-full py-3 border-2 border-gray-100 rounded-2xl text-[10px] font-black text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-all uppercase tracking-widest"
                        >
                            Đã quét xong? Tải lại trạng thái
                        </button>
                    </div>
                </div>
            )}

            {/* --- MODAL XIN NGHỈ CA LÀM --- */}
            {showLeaveModal && selectedShift && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-red-50/50">
                            <h3 className="font-bold text-red-800 text-lg flex items-center gap-2">
                                <AlertCircle className="w-5 h-5" />
                                Xin nghỉ ca làm việc (Đầu bếp)
                            </h3>
                            <button onClick={() => setShowLeaveModal(false)} className="p-2 bg-white/50 hover:bg-white rounded-full transition text-red-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-6 space-y-4">
                            <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
                                <p className="text-xs text-red-600 font-bold uppercase mb-1">Ca làm việc mục tiêu</p>
                                <p className="text-sm font-bold text-gray-800">
                                    {new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }).format(selectedDate)}
                                    <br/>
                                    Giờ: {selectedShift.startTime?.includes('T') ? selectedShift.startTime.split('T')[1].slice(0, 5) : selectedShift.startTime?.slice(0, 5)} - {selectedShift.endTime?.includes('T') ? selectedShift.endTime.split('T')[1].slice(0, 5) : selectedShift.endTime?.slice(0, 5)}
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700">Lý do xin nghỉ</label>
                                <textarea
                                    value={leaveReason}
                                    onChange={(e) => setLeaveReason(e.target.value)}
                                    placeholder="Vui lòng nhập lý do cụ thể..."
                                    className="w-full h-32 p-4 rounded-2xl border-2 border-gray-100 focus:border-red-500 focus:ring-0 transition-all text-sm resize-none"
                                    maxLength={500}
                                />
                                <p className="text-[10px] text-gray-400 text-right">{leaveReason.length}/500 ký tự</p>
                            </div>

                            <button
                                onClick={handleRequestLeave}
                                disabled={submittingLeave || !leaveReason.trim()}
                                className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-200 disabled:cursor-not-allowed text-white font-black rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 text-sm uppercase tracking-widest"
                            >
                                {submittingLeave ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    'Gửi yêu cầu xin nghỉ'
                                )}
                            </button>
                            
                            <p className="text-[10px] text-gray-400 text-center uppercase tracking-widest leading-relaxed mt-2">
                                Yêu cầu sẽ được gửi tới Admin. 
                                <br/>
                                Trạng thái sẽ cập nhật là "Đang xin nghỉ".
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SchedulePage;

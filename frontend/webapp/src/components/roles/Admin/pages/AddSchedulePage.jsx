import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
    ChevronLeft, 
    ChevronRight, 
    Plus, 
    X, 
    Clock, 
    DollarSign, 
    User, 
    FileText, 
    Loader2,
    ArrowLeft,
    Trash2,
    Briefcase,
    CheckCircle2
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { hrAPI } from '../../../../services/hrAPI';
import { toast, confirm } from '../../../../utils/toast';

const AddSchedulePage = () => {
    const { getToken } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    // --- STATE ---
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [showModal, setShowModal] = useState(false);
    
    // State quản lý chế độ hiển thị trong Modal: 'list' (xem danh sách) hoặc 'create' (thêm mới)
    const [modalMode, setModalMode] = useState('list'); 

    const [schedules, setSchedules] = useState([]);
    const [employees, setEmployees] = useState([]);
    
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loading, setLoading] = useState(false); // Loading khi submit form
    
    // Sửa thành null để lưu ID của item đang xóa (để hiển thị loading spinner trên đúng nút đó)
    const [isDeleting, setIsDeleting] = useState(null); 
    const [isApproving, setIsApproving] = useState(null);

    // Form state
    const [formData, setFormData] = useState({
        employeeId: '',
        startTime: '',
        endTime: '',
        currentHourlyRate: '',
        note: ''
    });

    // --- EFFECTS ---
    useEffect(() => {
        const dateQuery = searchParams.get('date');
        if (dateQuery && /^\d{4}-\d{2}-\d{2}$/.test(dateQuery)) {
            const [y, m, d] = dateQuery.split('-').map(Number);
            setCurrentDate(new Date(y, m - 1, d));
            setSelectedDate(dateQuery);
            setModalMode('list');
            setShowModal(true);

            // Xóa param khỏi URL sau khi xử lý để tránh mở lại modal khi refresh
            searchParams.delete('date');
            setSearchParams(searchParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    useEffect(() => {
        fetchEmployees();
        fetchSchedules();
    }, [currentDate]);

    // --- API CALLS ---
    const fetchEmployees = async () => {
        try {
            setLoadingEmployees(true);
            const token = await getToken();
            const data = await hrAPI.employees.getAll(token);
            
            if (data && Array.isArray(data)) {
                const allowedRoles = ['RECEPTIONIST', 'WAITER', 'CHEF'];
                const filteredStaff = data.filter(emp => 
                    emp.role && allowedRoles.includes(emp.role.toUpperCase())
                );
                setEmployees(filteredStaff);
            }
        } catch (error) {
            console.error("Lỗi tải danh sách nhân viên:", error);
        } finally {
            setLoadingEmployees(false);
        }
    };

    const fetchSchedules = async () => {
        try {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth() + 1;
            const token = await getToken();
            localStorage.setItem('token', token);
            const data = await hrAPI.schedules.getByMonth(month, year);
            if (data) setSchedules(data);
        } catch (error) {
            console.error("Lỗi tải lịch:", error);
        }
    };

    // --- HANDLERS ---
    
    // Xử lý khi bấm vào một ngày trên lịch
    const handleDayClick = (day) => {
        if (!day) return;
        const dateStr = day.toLocaleDateString('en-CA'); // YYYY-MM-DD
        setSelectedDate(dateStr);
        setModalMode('list'); // Mặc định mở ra là xem danh sách trước
        setShowModal(true);
    };

    // Chuyển sang màn hình thêm mới
    const handleAddNewClick = () => {
        // Reset form trước khi mở
        setFormData({
            employeeId: '',
            startTime: '',
            endTime: '',
            currentHourlyRate: '',
            note: ''
        });
        setModalMode('create');
    };

    // Quay lại màn hình danh sách
    const handleBackToList = () => {
        setModalMode('list');
    };

    // Submit thêm mới
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const selectedEmp = employees.find(e => e.id === formData.employeeId);
        
        const payload = {
            ...formData,
            date: selectedDate,
            employeeName: selectedEmp ? selectedEmp.fullName : 'Unknown'
        };

        console.log('Submitting schedule:', payload);

        try {
            // Test connectivity trước
            console.log('Testing API connectivity...');
            const testResponse = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/hr-shifts/schedules?month=4&year=2026`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
                    'Content-Type': 'application/json'
                }
            });
            console.log('Test response status:', testResponse.status);
            
            const token = await getToken();
            // Lưu token vào localStorage để interceptor có thể sử dụng
            localStorage.setItem('token', token);
            console.log('Token stored:', token ? 'yes' : 'no');
            
            const result = await hrAPI.schedules.create(payload);
            console.log('Schedule created successfully:', result);
            
            await fetchSchedules(); // Tải lại dữ liệu
            setModalMode('list'); // Quay về danh sách để xem kết quả
            toast.success('Thêm ca làm thành công!');
        } catch (error) {
            console.error("Lỗi khi thêm ca:", error);
            console.error("Error response:", error.response?.data);
            console.error("Error status:", error.response?.status);
            console.error("Error message:", error.message);
            console.error("Error code:", error.code);
            
            let errorMessage = 'Thêm thất bại!';
            if (error.code === 'ECONNABORTED') {
                errorMessage = 'Server phản hồi quá chậm. Vui lòng thử lại sau.';
            } else if (error.code === 'NETWORK_ERROR') {
                errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.';
            } else if (error.response?.status === 401) {
                errorMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
            } else if (error.response?.status === 403) {
                errorMessage = 'Bạn không có quyền thực hiện thao tác này.';
            } else if (error.response?.status === 400) {
                errorMessage = `Dữ liệu không hợp lệ: ${error.response.data?.message || 'Vui lòng kiểm tra lại thông tin'}`;
            } else if (error.response?.status === 500) {
                errorMessage = 'Lỗi server nội bộ. Vui lòng thử lại sau.';
            } else if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            }
            
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // --- CHỨC NĂNG XÓA (Đã cập nhật) ---
    const handleDeleteSchedule = async (scheduleId) => {
        const ok = await confirm({ title: 'Xóa ca làm?', text: 'Bạn có chắc chắn muốn xóa ca làm việc này không?', confirmButtonText: 'Xóa', cancelButtonText: 'Hủy' });
        if (!ok) return;
        
        try {
            setIsDeleting(scheduleId); // Set ID đang xóa để hiện loading spinner
            const token = await getToken();
            localStorage.setItem('token', token);
            
            // Gọi API xóa từ hrAPI
            await hrAPI.schedules.delete(scheduleId);
            
            // Cập nhật lại danh sách sau khi xóa thành công
            await fetchSchedules(); 

        } catch (error) {
            console.error("Lỗi khi xóa:", error);
            toast.error('Không thể xóa ca làm này. Vui lòng thử lại!');
        } finally {
            setIsDeleting(null); // Reset trạng thái
        }
    };

    const handleApproveLeave = async (scheduleId) => {
        const ok = await confirm({ title: 'Duyệt xin nghỉ?', text: 'Bạn có chắc chắn muốn duyệt đơn xin nghỉ của ca làm này?', confirmButtonText: 'Duyệt', cancelButtonText: 'Hủy' });
        if (!ok) return;

        try {
            setIsApproving(scheduleId);
            const token = await getToken();
            localStorage.setItem('token', token);
            
            await hrAPI.schedules.approveLeave(scheduleId);
            await fetchSchedules(); 
            toast.success('Đã duyệt đơn xin nghỉ!');

        } catch (error) {
            console.error("Lỗi khi duyệt:", error);
            toast.error('Không thể duyệt xin nghỉ. Vui lòng thử lại!');
        } finally {
            setIsApproving(null);
        }
    };

    // --- CALENDAR LOGIC ---
    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const days = [];
        for (let i = 0; i < firstDay.getDay(); i++) days.push(null);
        for (let i = 1; i <= lastDay.getDate(); i++) days.push(new Date(year, month, i));
        return days;
    };

    const renderDayCell = (day, index) => {
        if (!day) return <div key={`empty-${index}`} className="h-32 bg-gray-50/50 border border-gray-100"></div>;
        
        // So sánh ngày một cách an toàn (tránh lỗi múi giờ/định dạng chuỗi)
        const daySchedules = schedules.filter(s => {
            if (!s.date) return false;
            const [y, m, d] = s.date.split('-').map(Number);
            return d === day.getDate() &&
                   (m - 1) === day.getMonth() &&
                   y === day.getFullYear();
        });
        
        const isToday = new Date().toDateString() === day.toDateString();
        const dateStr = day.toLocaleDateString('en-CA');

        return (
            <div 
                key={dateStr}
                onClick={() => handleDayClick(day)}
                className={`h-32 border border-gray-100 p-2 hover:bg-admin-secondary-50 transition cursor-pointer relative group ${
                    isToday ? 'bg-admin-secondary-50/30' : 'bg-white'
                }`}
            >
                <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${
                    isToday ? 'bg-admin-secondary-600 text-white' : 'text-gray-700'
                }`}>
                    {day.getDate()}
                </span>
                <div className="mt-1 space-y-1 overflow-y-auto max-h-[80px] scrollbar-hide">
                    {daySchedules.map((schedule) => (
                        <div key={schedule.id || schedule._id} className="text-xs bg-admin-secondary-100 text-admin-secondary-700 p-1 rounded px-2 truncate">
                            {schedule.startTime?.includes('T') ? schedule.startTime.split('T')[1].slice(0, 5) : schedule.startTime?.slice(0, 5)} - {schedule.employeeName}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // --- RENDER MODAL CONTENT ---
    const renderModalContent = () => {
        const currentDaySchedules = schedules.filter(s => {
            if (!s.date) return false;
            const [y, m, d] = s.date.split('-').map(Number);
            // selectedDate có định dạng YYYY-MM-DD
            const [sy, sm, sd] = selectedDate.split('-').map(Number);
            return d === sd && m === sm && y === sy;
        });

        // 1. GIAO DIỆN DANH SÁCH (LIST MODE)
        if (modalMode === 'list') {
            return (
                <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <div>
                            <h3 className="text-xl font-bold text-gray-800">Chi Tiết Ca Làm</h3>
                            <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                                <Clock className="w-4 h-4" /> Ngày: <span className="font-medium text-gray-700">{selectedDate}</span>
                            </p>
                        </div>
                        <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-200 rounded-full transition">
                            <X className="w-6 h-6 text-gray-500" />
                        </button>
                    </div>

                    <div className="p-6 flex-1 overflow-y-auto">
                        {currentDaySchedules.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-48 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                                <Briefcase className="w-10 h-10 mb-2 opacity-50" />
                                <p>Chưa có ca làm việc nào.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {currentDaySchedules.map((schedule) => {
                                    // Xác định ID (để dùng cho key và delete)
                                    const scheduleId = schedule.id || schedule._id;
                                    
                                    return (
                                        <div key={scheduleId} className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow flex justify-between items-center group">
                                            <div>
                                                <div className="font-bold text-gray-800 text-lg">{schedule.employeeName}</div>
                                                <div className="text-sm text-admin-secondary-600 font-medium flex items-center gap-2 mt-1">
                                                    <Clock className="w-4 h-4" />
                                                    {schedule.startTime?.includes('T') ? schedule.startTime.split('T')[1].slice(0, 5) : schedule.startTime} - {schedule.endTime?.includes('T') ? schedule.endTime.split('T')[1].slice(0, 5) : schedule.endTime}
                                                </div>
                                                {schedule.note && (
                                                    <div className="text-xs mt-2 bg-gray-50 p-2 rounded border border-gray-100 italic">
                                                        <span className="text-gray-500">"{schedule.note}"</span>
                                                    </div>
                                                )}
                                                {schedule.status === 'CANCEL_REQUESTED' && (
                                                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700 uppercase tracking-widest border border-orange-200">
                                                        Đang xin nghỉ
                                                    </div>
                                                )}
                                                {schedule.status === 'CANCELLED' && (
                                                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 uppercase tracking-widest border border-gray-200">
                                                        Đã duyệt nghỉ
                                                    </div>
                                                )}
                                            </div>
                                            
                                            <div className="flex items-center gap-1">
                                                {/* Nút Duyệt xin nghỉ */}
                                                {schedule.status === 'CANCEL_REQUESTED' && (
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleApproveLeave(scheduleId);
                                                        }}
                                                        disabled={isApproving === scheduleId}
                                                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                                                        title="Duyệt xin nghỉ"
                                                    >
                                                        {isApproving === scheduleId ? (
                                                            <Loader2 className="w-5 h-5 animate-spin" />
                                                        ) : (
                                                            <CheckCircle2 className="w-5 h-5" />
                                                        )}
                                                    </button>
                                                )}

                                                {/* Nút Xóa */}
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation(); // Ngăn sự kiện click lan ra ngoài
                                                        handleDeleteSchedule(scheduleId);
                                                    }}
                                                    disabled={isDeleting === scheduleId}
                                                    className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                                                    title="Xóa ca này"
                                                >
                                                    {isDeleting === scheduleId ? (
                                                        <Loader2 className="w-5 h-5 animate-spin text-red-500" />
                                                    ) : (
                                                        <Trash2 className="w-5 h-5" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="p-6 border-t border-gray-100 bg-gray-50">
                        <button 
                            onClick={handleAddNewClick}
                            className="w-full py-3 bg-admin-secondary-600 hover:bg-admin-secondary-700 text-white font-semibold rounded-xl shadow-lg shadow-admin-secondary-200 transition-all flex items-center justify-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Thêm Ca Làm Mới
                        </button>
                    </div>
                </div>
            );
        }

        // 2. GIAO DIỆN THÊM MỚI (CREATE MODE)
        return (
            <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="p-6 border-b border-gray-100 flex items-center gap-3 bg-admin-secondary-50/50">
                    <button onClick={handleBackToList} className="p-2 hover:bg-white rounded-full transition shadow-sm border border-transparent hover:border-gray-200">
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Tạo Ca Làm Mới</h3>
                        <p className="text-xs text-gray-500">Nhập thông tin cho ngày {selectedDate}</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto">
                    {/* Chọn Nhân Viên */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <User className="w-4 h-4 text-admin-secondary-500" /> Nhân viên
                        </label>
                        {loadingEmployees ? (
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <Loader2 className="w-4 h-4 animate-spin" /> Đang tải nhân viên...
                            </div>
                        ) : (
                            <select 
                                required
                                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-admin-secondary-500 outline-none transition"
                                value={formData.employeeId}
                                onChange={(e) => setFormData({...formData, employeeId: e.target.value})}
                            >
                                <option value="">-- Chọn nhân viên --</option>
                                {employees.map(emp => (
                                    <option key={emp.id} value={emp.id}>
                                        {emp.fullName} ({emp.role || 'N/A'})
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    {/* Thời gian */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Bắt đầu</label>
                            <input 
                                type="time" 
                                required
                                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-admin-secondary-500 outline-none"
                                value={formData.startTime}
                                onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Kết thúc</label>
                            <input 
                                type="time" 
                                required
                                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-admin-secondary-500 outline-none"
                                value={formData.endTime}
                                onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                            />
                        </div>
                    </div>

                    {/* Chọn nhanh giờ */}
                    <div className="flex gap-2">
                        <span 
                            onClick={() => setFormData(prev => ({ ...prev, startTime: '08:00', endTime: '12:00' }))}
                            className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full cursor-pointer transition"
                        >Sáng (8-12)</span>
                        <span 
                            onClick={() => setFormData(prev => ({ ...prev, startTime: '13:00', endTime: '17:00' }))}
                            className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full cursor-pointer transition"
                        >Chiều (13-17)</span>
                        <span 
                            onClick={() => setFormData(prev => ({ ...prev, startTime: '17:00', endTime: '22:00' }))}
                            className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full cursor-pointer transition"
                        >Tối (17-22)</span>
                    </div>

                    {/* Lương */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <DollarSign className="w-4 h-4 text-green-600" /> Lương/Giờ
                        </label>
                        <input 
                            type="number" 
                            required
                            min="0"
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-admin-secondary-500 outline-none"
                            value={formData.currentHourlyRate}
                            onChange={(e) => setFormData({...formData, currentHourlyRate: e.target.value})}
                        />
                    </div>

                    {/* Ghi chú */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <FileText className="w-4 h-4 text-gray-500" /> Ghi chú
                        </label>
                        <textarea 
                            rows="2"
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-admin-secondary-500 outline-none resize-none"
                            value={formData.note}
                            onChange={(e) => setFormData({...formData, note: e.target.value})}
                        ></textarea>
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full py-3 bg-admin-secondary-600 hover:bg-admin-secondary-700 text-white font-semibold rounded-xl shadow-lg shadow-admin-secondary-200 transition-all flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Lưu Ca Làm'}
                    </button>
                </form>
            </div>
        );
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header Lịch */}
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl font-bold text-gray-800">Lịch Làm Việc</h1>
                    <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg">
                        <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="p-1 hover:bg-white rounded-md shadow-sm transition"><ChevronLeft className="w-5 h-5" /></button>
                        <span className="font-semibold px-2 min-w-[100px] text-center">
                            Tháng {currentDate.getMonth() + 1}/{currentDate.getFullYear()}
                        </span>
                        <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="p-1 hover:bg-white rounded-md shadow-sm transition"><ChevronRight className="w-5 h-5" /></button>
                    </div>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
                    {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
                        <div key={d} className="p-3 text-center font-semibold text-gray-600 text-sm uppercase tracking-wider">
                            {d}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7">
                    {getDaysInMonth(currentDate).map((day, index) => renderDayCell(day, index))}
                </div>
            </div>

            {/* Modal Tổng Hợp */}
            {showModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md h-[600px] overflow-hidden flex flex-col">
                        {renderModalContent()}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AddSchedulePage;
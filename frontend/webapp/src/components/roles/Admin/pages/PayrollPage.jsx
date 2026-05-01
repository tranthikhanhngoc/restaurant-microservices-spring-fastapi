import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Users, 
    Search, 
    Calendar, 
    DollarSign, 
    Clock, 
    Download, 
    ChevronRight,
    Loader2,
    FileText,
    TrendingUp,
    Printer,
    UserCircle,
    ArrowLeft
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { hrAPI } from '../../../../services/hrAPI';
import { toast } from '../../../../utils/toast';

const PayrollPage = () => {
    const { getToken } = useAuth();
    const navigate = useNavigate();

    // --- STATE ---
    const [employees, setEmployees] = useState([]);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [schedules, setSchedules] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingSchedules, setLoadingSchedules] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    const [currentDate, setCurrentDate] = useState(new Date());
    const month = currentDate.getMonth() + 1;
    const year = currentDate.getFullYear();

    // --- EFFECTS ---
    useEffect(() => {
        fetchEmployees();
    }, []);

    useEffect(() => {
        if (selectedEmployee) {
            fetchSchedules();
        }
    }, [selectedEmployee, currentDate]);

    // --- API CALLS ---
    const fetchEmployees = async () => {
        try {
            setLoadingEmployees(true);
            const token = await getToken();
            const data = await hrAPI.employees.getAll(token);
            if (data) setEmployees(data);
        } catch (error) {
            console.error("Lỗi tải nhân viên:", error);
            toast.error("Không thể tải danh sách nhân viên");
        } finally {
            setLoadingEmployees(false);
        }
    };

    const fetchSchedules = async () => {
        try {
            setLoadingSchedules(true);
            const token = await getToken();
            localStorage.setItem('token', token);
            // Lấy tất cả ca làm của nhân viên trong tháng
            const data = await hrAPI.schedules.getByMonth(month, year, selectedEmployee.id);
            // Chỉ lấy các ca đã chấm công (PRESENT)
            if (data) {
                setSchedules(data.filter(s => s.status === 'PRESENT'));
            }
        } catch (error) {
            console.error("Lỗi tải ca làm:", error);
            toast.error("Không thể tải dữ liệu ca làm");
        } finally {
            setLoadingSchedules(false);
        }
    };

    // --- LOGIC TÍNH TOÁN ---
    const payrollData = useMemo(() => {
        return schedules.map(s => {
            // Hàm helper để convert startTime/endTime sang Date object an toàn
            const parseToDate = (timeStr, dateStr) => {
                if (!timeStr) return new Date();
                if (timeStr.includes('T')) return new Date(timeStr);
                // Trường hợp dữ liệu cũ (chỉ có HH:mm)
                return new Date(`${dateStr}T${timeStr}`);
            };

            const start = parseToDate(s.startTime, s.date);
            const end = parseToDate(s.endTime, s.date);
            // Tính số giờ (diff in ms / 3,600,000)
            const diffHours = Math.max(0, (end - start) / (1000 * 60 * 60));
            const subtotal = diffHours * (s.currentHourlyRate || 0);

            return {
                ...s,
                hours: diffHours,
                subtotal: subtotal
            };
        });
    }, [schedules]);

    const totals = useMemo(() => {
        const totalHours = payrollData.reduce((sum, item) => sum + item.hours, 0);
        const totalSalary = payrollData.reduce((sum, item) => sum + item.subtotal, 0);
        return { totalHours, totalSalary };
    }, [payrollData]);

    const filteredEmployees = employees.filter(emp => 
        emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // --- HANDLERS ---
    const handlePrint = () => {
        window.print();
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate('/admin/staff')}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors border border-transparent hover:border-gray-200 shadow-sm"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                            <DollarSign className="w-8 h-8 text-admin-primary-600" />
                            Quản lý Bảng lương
                        </h1>
                        <p className="text-gray-500">Tính toán và quản lý thu nhập nhân viên</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-xl border border-gray-200">
                    <Calendar className="w-5 h-5 text-gray-400 ml-2" />
                    <select 
                        className="bg-transparent border-none focus:ring-0 font-semibold text-gray-700 cursor-pointer"
                        value={currentDate.getMonth()}
                        onChange={(e) => {
                            const newDate = new Date(currentDate);
                            newDate.setMonth(parseInt(e.target.value));
                            setCurrentDate(newDate);
                        }}
                    >
                        {Array.from({ length: 12 }, (_, i) => (
                            <option key={i} value={i}>Tháng {i + 1}</option>
                        ))}
                    </select>
                    <select 
                        className="bg-transparent border-none focus:ring-0 font-semibold text-gray-700 cursor-pointer"
                        value={currentDate.getFullYear()}
                        onChange={(e) => {
                            const newDate = new Date(currentDate);
                            newDate.setFullYear(parseInt(e.target.value));
                            setCurrentDate(newDate);
                        }}
                    >
                        {[2024, 2025, 2026].map(y => (
                            <option key={y} value={y}>Năm {y}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Cột trái: Danh sách nhân viên */}
                <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col h-[700px]">
                    <div className="p-4 border-b border-gray-100">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input 
                                type="text"
                                placeholder="Tìm nhân viên..."
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-admin-primary-500 outline-none transition-all text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                        {loadingEmployees ? (
                            <div className="flex flex-col items-center justify-center h-32 text-gray-400">
                                <Loader2 className="w-6 h-6 animate-spin mb-2" />
                                <span className="text-xs">Đang tải danh sách...</span>
                            </div>
                        ) : filteredEmployees.length > 0 ? (
                            filteredEmployees.map(emp => (
                                <button
                                    key={emp.id}
                                    onClick={() => setSelectedEmployee(emp)}
                                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all group ${
                                        selectedEmployee?.id === emp.id 
                                        ? 'bg-admin-primary-600 text-white shadow-md shadow-admin-primary-100' 
                                        : 'hover:bg-gray-50 text-gray-700'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                                            selectedEmployee?.id === emp.id ? 'bg-white/20' : 'bg-gray-100 text-gray-500'
                                        }`}>
                                            {emp.fullName.charAt(0)}
                                        </div>
                                        <div className="text-left">
                                            <p className="text-sm font-bold truncate max-w-[120px]">{emp.fullName}</p>
                                            <p className={`text-[10px] ${selectedEmployee?.id === emp.id ? 'text-white/70' : 'text-gray-400'}`}>
                                                {emp.role || 'Nhân viên'}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronRight className={`w-4 h-4 transition-transform ${selectedEmployee?.id === emp.id ? 'translate-x-1' : 'opacity-0 group-hover:opacity-100'}`} />
                                </button>
                            ))
                        ) : (
                            <div className="text-center py-10 text-gray-400 italic text-sm">
                                Không tìm thấy nhân viên
                            </div>
                        )}
                    </div>
                </div>

                {/* Cột phải: Tính lương */}
                <div className="lg:col-span-3 space-y-6">
                    {selectedEmployee ? (
                        <>
                            {/* Summary Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 no-print">
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                        <Clock className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Tổng giờ làm</p>
                                        <p className="text-2xl font-black text-gray-800">{totals.totalHours.toFixed(1)}h</p>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                                        <TrendingUp className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Hiệu suất</p>
                                        <p className="text-2xl font-black text-gray-800">{payrollData.length} ca</p>
                                    </div>
                                </div>
                                <div className="bg-admin-primary-600 p-6 rounded-2xl shadow-lg border border-admin-primary-500 flex items-center gap-4 text-white">
                                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center text-white">
                                        <DollarSign className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-white/70 font-medium uppercase tracking-wider">Tổng lương tháng</p>
                                        <p className="text-2xl font-black">{formatCurrency(totals.totalSalary)}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Detailed Table */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden printable-area">
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-admin-primary-100 flex items-center justify-center text-admin-primary-700">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-800 uppercase tracking-tight">Chi tiết bảng lương - {selectedEmployee.fullName}</h3>
                                    </div>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] border-b border-gray-100">
                                                <th className="px-6 py-4">Ngày</th>
                                                <th className="px-6 py-4">Ca làm (Bắt đầu - Kết thúc)</th>
                                                <th className="px-6 py-4 text-center">Số giờ</th>
                                                <th className="px-6 py-4 text-right">Đơn giá/h</th>
                                                <th className="px-6 py-4 text-right">Thành tiền</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {loadingSchedules ? (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-20 text-center">
                                                        <Loader2 className="w-8 h-8 animate-spin mx-auto text-admin-primary-600 mb-2" />
                                                        <p className="text-sm text-gray-500 italic">Đang tính toán bảng lương...</p>
                                                    </td>
                                                </tr>
                                            ) : payrollData.length > 0 ? (
                                                payrollData.map((item, idx) => (
                                                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                                                        <td className="px-6 py-4">
                                                            <p className="text-sm font-bold text-gray-800">{new Date(item.date).toLocaleDateString('vi-VN')}</p>
                                                            <p className="text-[10px] text-gray-400 font-medium">Ca #{idx + 1}</p>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
                                                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                                {item.startTime?.includes('T') ? item.startTime.split('T')[1].slice(0, 5) : item.startTime} 
                                                                <span className="text-gray-300">→</span> 
                                                                {item.endTime?.includes('T') ? item.endTime.split('T')[1].slice(0, 5) : item.endTime}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <span className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-lg text-xs font-black">
                                                                {item.hours.toFixed(1)}h
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-right">
                                                            <span className="text-sm text-gray-500 italic">
                                                                {formatCurrency(item.currentHourlyRate)}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-right">
                                                            <span className="text-sm font-black text-gray-800">
                                                                {formatCurrency(item.subtotal)}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-20 text-center text-gray-400 italic text-sm">
                                                        Không tìm thấy ca làm việc đã chấm công trong tháng này.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                        {payrollData.length > 0 && (
                                            <tfoot>
                                                <tr className="bg-gray-900 text-white font-bold">
                                                    <td colSpan="2" className="px-6 py-4">TỔNG CỘNG PHẢI CHI TRẢ</td>
                                                    <td className="px-6 py-4 text-center text-lg">{totals.totalHours.toFixed(1)}h</td>
                                                    <td></td>
                                                    <td className="px-6 py-4 text-right text-xl font-black text-emerald-400">{formatCurrency(totals.totalSalary)}</td>
                                                </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-20 flex flex-col items-center justify-center text-center space-y-4 h-full min-h-[500px]">
                            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center text-gray-200">
                                <UserCircle className="w-16 h-16" />
                            </div>
                            <div className="max-w-xs">
                                <h3 className="text-xl font-bold text-gray-800">Bắt đầu tính lương</h3>
                                <p className="text-gray-400 text-sm">Vui lòng chọn một nhân viên từ danh sách bên trái để bắt đầu tính toán bảng lương cho tháng này.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Print Styles */}
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    .no-print { display: none !important; }
                    .printable-area { 
                        box-shadow: none !important; 
                        border: 1px solid #eee !important; 
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    body { background: white !important; }
                    .ml-64 { margin-left: 0 !important; }
                    header, aside { display: none !important; }
                    main { padding: 0 !important; margin: 0 !important; }
                    table { width: 100% !important; border-collapse: collapse !important; }
                    th, td { border: 1px solid #f0f0f0 !important; padding: 12px !important; }
                    .bg-gray-900 { background-color: #000 !important; color: #fff !important; }
                }
            ` }} />
        </div>
    );
};

export default PayrollPage;

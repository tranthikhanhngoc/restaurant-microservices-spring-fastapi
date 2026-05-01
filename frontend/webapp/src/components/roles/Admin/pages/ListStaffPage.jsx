import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Users, UserPlus, Trash2, Search, Loader2, ShieldAlert 
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { hrAPI } from '../../../../services/hrAPI';
import { toast } from '../../../../utils/toast';

const ListStaffPage = () => {
    const navigate = useNavigate();
    const { getToken } = useAuth();

    // --- STATE ---
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true); // Mặc định true để load ngay khi vào
    const [searchTerm, setSearchTerm] = useState('');
    
    // State Modal Xóa
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [employeeToDelete, setEmployeeToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false); // Loading cho nút xóa

    // --- FETCH DATA ---
    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            setLoading(true);
            const token = await getToken();
            
            // Gọi API lấy danh sách từ Clerk (qua Backend)
            const response = await hrAPI.employees.getAll(token);
            
            // Xử lý dữ liệu trả về an toàn (dù là array hay object bọc array)
            const dataList = Array.isArray(response) ? response : (response.data || []);
            setEmployees(dataList);

        } catch (err) {
            console.error("Lỗi tải danh sách nhân viên:", err);
            // Có thể thêm toast notification lỗi tại đây nếu cần
        } finally {
            setLoading(false);
        }
    };

    // --- HANDLERS ---
    const handleDeleteClick = (employee) => {
        setEmployeeToDelete(employee);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!employeeToDelete) return;
        
        try {
            setIsDeleting(true);
            const token = await getToken();
            
            // 1. Gọi API xóa
            await hrAPI.employees.delete(employeeToDelete.id, token);
            
            // 2. Cập nhật UI: Lọc bỏ nhân viên vừa xóa khỏi danh sách hiện tại
            setEmployees(prev => prev.filter(emp => emp.id !== employeeToDelete.id));
            
            // 3. Đóng modal
            setShowDeleteModal(false);
            setEmployeeToDelete(null);
            
            // Thông báo (tùy chọn)
            // alert("Đã xóa thành công!"); 

        } catch (err) {
            console.error("Lỗi khi xóa:", err);
            toast.error('Không thể xóa nhân viên này. Vui lòng thử lại!');
        } finally {
            setIsDeleting(false);
        }
    };

    // Hàm render màu sắc cho Vai trò (Role)
    const getRoleBadge = (role) => {
        const roleStr = role ? role.toUpperCase() : 'N/A';
        let styles = "bg-gray-100 text-gray-600 border-gray-200";

        if (roleStr === 'ADMIN') styles = "bg-purple-50 text-purple-700 border-purple-200";
        else if (roleStr === 'CHEF') styles = "bg-orange-50 text-orange-700 border-orange-200";
        else if (roleStr === 'WAITER') styles = "bg-admin-secondary-50 text-admin-secondary-700 border-admin-secondary-200";
        else if (roleStr === 'RECEPTIONIST') styles = "bg-pink-50 text-pink-700 border-pink-200";

        return (
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${styles}`}>
                {roleStr}
            </span>
        );
    };

    // Lọc danh sách theo ô tìm kiếm
    const filteredEmployees = employees.filter(emp => 
        (emp.fullName && emp.fullName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (emp.email && emp.email.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Users className="w-8 h-8 text-emerald-600" />
                        Quản lý nhân viên
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Danh sách nhân viên đồng bộ từ hệ thống Clerk
                    </p>
                </div>
                
                <button 
                    onClick={() => navigate('/admin/staff/add')}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium shadow-lg shadow-emerald-200 transition-all active:scale-95"
                >
                    <UserPlus className="w-5 h-5" />
                    Thêm nhân viên
                </button>
            </div>

            {/* Search Bar */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input 
                        type="text"
                        placeholder="Tìm theo tên hoặc email..."
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Table Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/80 border-b border-gray-100 text-xs uppercase text-gray-500 font-semibold tracking-wider">
                                <th className="px-6 py-4">Họ và tên</th>
                                <th className="px-6 py-4">Email</th>
                                <th className="px-6 py-4">Vai trò</th>
                                <th className="px-6 py-4 text-center">Trạng thái</th>
                                <th className="px-6 py-4 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                                            <span className="text-sm font-medium">Đang đồng bộ dữ liệu...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredEmployees.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500 italic">
                                        {searchTerm ? 'Không tìm thấy kết quả phù hợp.' : 'Chưa có nhân viên nào.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredEmployees.map((emp) => (
                                    <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-4 font-medium text-gray-800">
                                            {emp.fullName}
                                        </td>
                                        <td className="px-6 py-4 text-gray-600 text-sm">{emp.email}</td>
                                        <td className="px-6 py-4">
                                            {getRoleBadge(emp.role)}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                Hoạt động
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button 
                                                onClick={() => handleDeleteClick(emp)}
                                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                                                title="Xóa nhân viên"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Confirm Delete */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                        onClick={() => !isDeleting && setShowDeleteModal(false)}
                    ></div>
                    
                    {/* Modal Content */}
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center">
                            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
                                <ShieldAlert className="w-6 h-6 text-red-500" />
                            </div>
                            
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Xác nhận xóa?</h3>
                            <p className="text-gray-500 mb-6 text-sm leading-relaxed">
                                Bạn có chắc muốn xóa nhân viên <br/>
                                <strong className="text-gray-800 text-base">{employeeToDelete?.fullName}</strong>?
                                <span className="block text-red-500 mt-2 font-medium bg-red-50 py-1 px-2 rounded">
                                    Hành động này sẽ xóa tài khoản khỏi Clerk vĩnh viễn.
                                </span>
                            </p>
                            
                            <div className="flex gap-3 w-full">
                                <button 
                                    onClick={() => setShowDeleteModal(false)} 
                                    disabled={isDeleting}
                                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors disabled:opacity-50"
                                >
                                    Hủy bỏ
                                </button>
                                <button 
                                    onClick={confirmDelete} 
                                    disabled={isDeleting}
                                    className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium shadow-lg shadow-red-200 transition-all flex items-center justify-center gap-2 disabled:bg-red-300"
                                >
                                    {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Xóa ngay'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ListStaffPage;
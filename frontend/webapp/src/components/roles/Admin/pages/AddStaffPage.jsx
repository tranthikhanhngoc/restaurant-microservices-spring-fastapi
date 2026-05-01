import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Save, X, Upload, FileSpreadsheet, UserPlus, Users } from 'lucide-react';
import { useAuth } from '@clerk/clerk-react'; 
import { hrAPI } from '../../../../services/hrAPI';
import * as XLSX from 'xlsx';
import { toast } from '../../../../utils/toast';

const AddStaffPage = () => {
    const navigate = useNavigate();
    const { getToken } = useAuth();

    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('manual'); // 'manual' hoặc 'bulk'
    const [error, setError] = useState('');

    // --- STATE CHO THÊM THỦ CÔNG ---
    const [formData, setFormData] = useState({
        fullName: '', 
        email: '',
        role: 'WAITER',
        password: '',
        confirmPassword: ''
    });

    // --- STATE CHO THÊM HÀNG LOẠT ---
    const [bulkData, setBulkData] = useState([]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // --- XỬ LÝ FILE EXCEL ---
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                // Map dữ liệu từ Excel sang format API cần
                const mappedData = data.map(item => ({
                    firstName: item.FirstName || item['Họ'] || '',
                    lastName: item.LastName || item['Tên'] || '',
                    email: item.Email || '',
                    password: item.Password || 'Staff@123', // Mật khẩu mặc định
                    role: (item.Role || 'WAITER').toUpperCase()
                }));

                setBulkData(mappedData);
                setError('');
            } catch (err) {
                setError("Lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng.");
            }
        };
        reader.readAsArrayBuffer(file);
    };

    // --- SUBMIT THỦ CÔNG ---
    const handleManualSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Mật khẩu nhập lại không khớp!');
            return;
        }

        if (formData.password.length < 8) {
            setError('Mật khẩu phải có ít nhất 8 ký tự!');
            return;
        }

        try {
            setLoading(true);
            const token = await getToken();

            const nameParts = formData.fullName.trim().split(' ');
            const firstName = nameParts[0];
            const lastName = nameParts.slice(1).join(' ') || '.';

            const payload = {
                firstName: firstName,
                lastName: lastName,
                email: formData.email,
                password: formData.password,
                role: formData.role
            };

            await hrAPI.employees.create(payload, token);
            toast.success(`Đã thêm nhân viên "${formData.fullName}" thành công!`);
            
            setFormData({
                fullName: '', email: '', role: 'WAITER', password: '', confirmPassword: ''
            });

        } catch (err) {
            const msg = err.response?.data?.message || err.message;
            setError("Lỗi: " + msg);
        } finally {
            setLoading(false);
        }
    };

    // --- SUBMIT HÀNG LOẠT ---
    const handleBulkSubmit = async () => {
        if (bulkData.length === 0) return;
        
        try {
            setLoading(true);
            const token = await getToken();
            // Gọi endpoint bulk-create (Cần định nghĩa trong hrAPI.js)
            await hrAPI.employees.bulkCreate(bulkData, token);
            
            toast.success(`Đã thêm thành công ${bulkData.length} nhân viên!`);
            navigate('/admin/staff');
        } catch (err) {
            setError("Lỗi khi thêm hàng loạt: " + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-4">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button 
                    onClick={() => navigate('/admin/staff')}
                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Quản lý nhân viên mới</h1>
                    <p className="text-sm text-gray-500">Tạo tài khoản thủ công hoặc nhập từ Excel</p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
                <button 
                    onClick={() => { setActiveTab('manual'); setError(''); }}
                    className={`px-6 py-2.5 rounded-lg flex items-center gap-2 font-medium transition-all ${activeTab === 'manual' ? 'bg-white shadow-sm text-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <UserPlus size={18} /> Thêm thủ công
                </button>
                <button 
                    onClick={() => { setActiveTab('bulk'); setError(''); }}
                    className={`px-6 py-2.5 rounded-lg flex items-center gap-2 font-medium transition-all ${activeTab === 'bulk' ? 'bg-white shadow-sm text-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <FileSpreadsheet size={18} /> Nhập từ Excel
                </button>
            </div>

            {/* Content Area */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {error && (
                    <div className="p-4 bg-red-50 text-red-600 border-b border-red-100 text-sm flex items-center gap-2">
                        <span>⚠️</span> {error}
                    </div>
                )}

                {activeTab === 'manual' ? (
                    <form onSubmit={handleManualSubmit} className="p-8 space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Họ và tên</label>
                            <input
                                required
                                name="fullName"
                                type="text"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition-all"
                                placeholder="Nguyễn Văn A"
                                value={formData.fullName}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Email đăng nhập</label>
                                <input
                                    required
                                    name="email"
                                    type="email"
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition-all"
                                    placeholder="staff@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Vai trò</label>
                                <select
                                    name="role"
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition-all"
                                    value={formData.role}
                                    onChange={handleChange}
                                >
                                    <option value="WAITER">Phục vụ (Waiter)</option>
                                    <option value="CHEF">Đầu bếp (Chef)</option>
                                    <option value="RECEPTIONIST">Lễ tân (Receptionist)</option>
                                    <option value="SHIPPER">Shipper (Giao hàng)</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Mật khẩu</label>
                                <input
                                    required
                                    name="password"
                                    type="password"
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition-all"
                                    value={formData.password}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Nhập lại mật khẩu</label>
                                <input
                                    required
                                    name="confirmPassword"
                                    type="password"
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none transition-all"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="pt-6 border-t border-gray-100 flex gap-4">
                            <button
                                type="button"
                                onClick={() => navigate('/admin/staff')}
                                className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-colors flex items-center gap-2"
                            >
                                <X className="w-5 h-5" /> Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white rounded-xl font-semibold transition-all shadow-lg shadow-emerald-200"
                            >
                                {loading ? <Loader2 className="animate-spin w-5 h-5" /> : <Save className="w-5 h-5" />}
                                {loading ? 'Đang lưu...' : 'Lưu nhân viên'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="p-8 space-y-6">
                        <div className="border-2 border-dashed border-gray-200 rounded-2xl p-10 text-center hover:border-emerald-400 transition-colors">
                            <input 
                                type="file" 
                                id="excel-upload" 
                                hidden 
                                accept=".xlsx, .xls" 
                                onChange={handleFileUpload} 
                            />
                            <label htmlFor="excel-upload" className="cursor-pointer flex flex-col items-center">
                                <Upload className="w-12 h-12 text-emerald-500 mb-3" />
                                <span className="text-lg font-semibold text-gray-700">Chọn file Excel</span>
                                <span className="text-sm text-gray-400 mt-1">Hỗ trợ các cột: FirstName, LastName, Email, Role</span>
                            </label>
                        </div>

                        {bulkData.length > 0 && (
                            <div className="border rounded-xl overflow-hidden">
                                <div className="max-h-64 overflow-y-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr>
                                                <th className="px-4 py-3 font-semibold">Nhân viên</th>
                                                <th className="px-4 py-3 font-semibold">Email</th>
                                                <th className="px-4 py-3 font-semibold">Vai trò</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {bulkData.map((row, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50">
                                                    <td className="px-4 py-3">{row.firstName} {row.lastName}</td>
                                                    <td className="px-4 py-3 text-gray-500">{row.email}</td>
                                                    <td className="px-4 py-3">
                                                        <span className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-md text-xs font-bold">
                                                            {row.role}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="p-4 bg-emerald-50 border-t border-emerald-100">
                                    <button 
                                        onClick={handleBulkSubmit}
                                        disabled={loading}
                                        className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-emerald-700 transition-all"
                                    >
                                        {loading ? <Loader2 className="animate-spin" /> : <Users size={20} />}
                                        Xác nhận thêm {bulkData.length} nhân viên
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AddStaffPage;
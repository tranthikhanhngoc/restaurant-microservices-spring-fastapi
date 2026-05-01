import React, { useState, useEffect, useMemo } from 'react';
import paymentAPI from '../../../../services/paymentAPI';
import { 
    CreditCard, Wallet, Users, Search, 
    ArrowUpRight, History, Filter, RefreshCw,
    TrendingUp, Banknote, DollarSign
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const fmt = (val) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

const WalletManagementPage = () => {
    const [wallets, setWallets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchWallets = async () => {
        try {
            setLoading(true);
            const data = await paymentAPI.getAllWallets();
            setWallets(Array.isArray(data) ? data : (data?.data || []));
        } catch (err) {
            console.error(err);
            toast.error('Không thể tải danh sách ví');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWallets();
    }, []);

    const filteredWallets = useMemo(() => {
        return wallets.filter(w => 
            w.userId?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [wallets, searchTerm]);

    const totalLiability = useMemo(() => 
        wallets.reduce((sum, w) => sum + (w.balance || 0), 0)
    , [wallets]);

    return (
        <div className="space-y-6">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-800 tracking-tight">Quản lý Ví Người Dùng</h1>
                    <p className="text-gray-500 font-medium mt-1">Theo dõi số dư và hoạt động ví của toàn bộ khách hàng</p>
                </div>
                <button 
                    onClick={fetchWallets}
                    className="p-3 bg-white rounded-2xl shadow-sm border border-gray-100 text-admin-primary-600 hover:bg-admin-primary-50 transition-all active:scale-95"
                >
                    <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <StatCard 
                    title="Tổng Số Dư Thành Viên" 
                    value={fmt(totalLiability)} 
                    icon={Banknote} 
                    color="text-emerald-600" 
                    bg="bg-emerald-50" 
                    badge="Tổng nợ phải trả"
                />
                <StatCard 
                    title="Số Lượng Ví" 
                    value={wallets.length} 
                    icon={Users} 
                    color="text-blue-600" 
                    bg="bg-blue-50" 
                    badge="Ví đang hoạt động"
                />
                <StatCard 
                    title="Số Dư Trung Bình" 
                    value={fmt(wallets.length ? totalLiability / wallets.length : 0)} 
                    icon={TrendingUp} 
                    color="text-amber-600" 
                    bg="bg-amber-50" 
                    badge="Mỗi khách hàng"
                />
            </div>

            {/* Filter & Search */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
                <div className="relative flex-1 w-full">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input 
                        type="text"
                        placeholder="Tìm kiếm theo User ID..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full bg-gray-50 border-2 border-gray-50 rounded-2xl pl-12 pr-4 py-3 text-sm font-semibold focus:outline-none focus:border-admin-primary-400 transition-all"
                    />
                </div>
                <div className="flex items-center gap-2 text-gray-400 font-bold text-xs uppercase tracking-widest px-4">
                    <Filter className="w-4 h-4" />
                    Bộ lọc nâng cao
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="px-6 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">ID Khách hàng</th>
                                <th className="px-6 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-right">Số dư hiện tại</th>
                                <th className="px-6 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Tiền tệ</th>
                                <th className="px-6 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Cập nhật lần cuối</th>
                                <th className="px-6 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                Array(5).fill(0).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan="5" className="px-6 py-4 h-16 bg-gray-50/20" />
                                    </tr>
                                ))
                            ) : filteredWallets.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-gray-400 font-medium italic">
                                        Không tìm thấy thông tin ví phù hợp
                                    </td>
                                </tr>
                            ) : (
                                filteredWallets.map((wallet) => (
                                    <tr key={wallet.id} className="group hover:bg-admin-primary-50/30 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs font-bold text-gray-800">
                                            {wallet.userId}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className={`text-sm font-black ${wallet.balance > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                                                {fmt(wallet.balance)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-lg uppercase">
                                                {wallet.currency || 'VND'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-medium text-gray-400">
                                            {wallet.updatedAt ? new Date(wallet.updatedAt).toLocaleString('vi-VN') : 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button 
                                                className="p-2 text-admin-primary-600 hover:bg-admin-primary-100 rounded-xl transition-all"
                                                title="Xem lịch sử biến động"
                                            >
                                                <History className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ title, value, icon: Icon, color, bg, badge }) => (
    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm relative overflow-hidden group">
        <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full opacity-10 group-hover:scale-150 transition-all duration-500 ${bg}`} />
        <div className="flex items-center gap-4 relative z-10">
            <div className={`w-14 h-14 rounded-2xl ${bg} flex items-center justify-center ${color} shadow-inner`}>
                <Icon className="w-7 h-7" />
            </div>
            <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</p>
                <div className="flex items-baseline gap-2 mt-1">
                    <h3 className="text-2xl font-black text-gray-800 tracking-tight">{value}</h3>
                </div>
                {badge && (
                    <p className={`text-[10px] font-bold mt-1 px-2 py-0.5 rounded-full inline-block ${bg} ${color}`}>
                        {badge}
                    </p>
                )}
            </div>
        </div>
    </div>
);

export default WalletManagementPage;

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Minus, CheckCircle, Loader2, MapPin, Upload, Trash2, Edit, Image as ImageIcon, TrendingUp, TrendingDown, ArrowRight, BarChart3, PieChart, Activity, DollarSign, Users, Clock, LockOpen } from 'lucide-react';
import { areasAPI, tablesAPI, transformArea } from '../../../../services/tableAPI';
import { toast, confirm } from '../../../../utils/toast';

// Import các chart component
import AreaPerformanceChart from '../components/areas/AreaPerformanceChart';
import AreaOccupancyChart from '../components/areas/AreaOccupancyChart';
import AreaTrendsChart from '../components/areas/AreaTrendsChart';
import AreaComparisonRadarChart from '../components/areas/AreaComparisonRadarChart';
import HourlyOccupancyChart from '../components/areas/HourlyOccupancyHeatmap';
import AreaRevenueChart from '../components/areas/AreaRevenueChart';
import OccupancyComparisonChart from '../components/areas/OccupancyComparisonChart';

const AreaManagementPage = () => {
    const navigate = useNavigate();
    // 1. State quản lý form tạo khu vực mới
    const [areaName, setAreaName] = useState('');
    const [description, setDescription] = useState('');
    const [tableCount, setTableCount] = useState(10);
    const [uploadedImage, setUploadedImage] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);

    // 2. State tab (analytics / management)
    const [activeTab, setActiveTab] = useState('analytics');

    // 3. State dữ liệu & loading
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [existingAreas, setExistingAreas] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [tablesData, setTablesData] = useState([]);

    // 4. State thống kê nhanh (avg occupancy, best/worst area, revenue)
    const [stats, setStats] = useState({
        avgOccupancy: 0,
        bestArea: { name: 'N/A', usage: 0 },
        worstArea: { name: 'N/A', usage: 0 },
        totalRevenue: '0'
    });

    // 5. Fetch dữ liệu khi mount (khu vực + bàn + analytics)
    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [areasData, allTables, analyticsData] = await Promise.all([
                areasAPI.getAll(true), // pass true to include inactive
                tablesAPI.getAll(),
                areasAPI.getAnalytics().catch(() => null) // fallback nếu API analytics lỗi
            ]);

            if (analyticsData) setAnalytics(analyticsData);
            setTablesData(allTables);

            // Tính % sử dụng cho từng khu vực
            const areasWithUsage = areasData.map(area => {
                const areaTables = allTables.filter(t => t.areaId === area.id);
                const total = areaTables.length;
                const occupied = areaTables.filter(t => t.status === 'OCCUPIED').length;
                const usage = total > 0 ? Math.round((occupied / total) * 100) : 0;

                return {
                    ...transformArea(area),
                    tables: total,
                    usage
                };
            });

            setExistingAreas(areasWithUsage);

            // Tính stats từ dữ liệu thực
            if (areasWithUsage.length > 0) {
                const activeAreas = areasWithUsage.filter(a => a.isActive);
                const totalUsage = activeAreas.reduce((acc, curr) => acc + curr.usage, 0);
                const avg = activeAreas.length > 0 ? Math.round(totalUsage / activeAreas.length) : 0;
                const sorted = [...activeAreas].sort((a, b) => b.usage - a.usage);
                setStats({
                    avgOccupancy: analyticsData?.averageOccupancy ?? avg,
                    bestArea: sorted[0] || { name: 'N/A', usage: 0 },
                    worstArea: sorted[sorted.length - 1] || { name: 'N/A', usage: 0 },
                    totalRevenue: analyticsData?.totalRevenue || '0'
                });
            }

            setError(null);
        } catch (err) {
            console.error("Error fetching data:", err);
            setError("Không thể tải dữ liệu");
        } finally {
            setLoading(false);
        }
    };

    // ── Tính dữ liệu thực cho các chart ──────────────────────────────────────

    // Radar: so sánh đa chiều - dùng dữ liệu thực từ existingAreas
    const computedRadarData = useMemo(() => {
        if (analytics?.radarData) return analytics.radarData; // ưu tiên từ API
        const activeAreas = existingAreas.filter(a => a.isActive);
        if (activeAreas.length === 0) return [];
        return activeAreas.map(area => ({
            areaName: area.name,
            occupancy: area.usage,
            revenue: 0,
            customerRating: 0,
            peakHours: 0,
            tableTurnover: 0,
        }));
    }, [existingAreas, analytics]);

    // Hourly: tỷ lệ lấp đầy theo giờ - phân bổ theo pattern nhà hàng từ usage thực
    const computedHourlyData = useMemo(() => {
        if (analytics?.hourlyOccupancy) return analytics.hourlyOccupancy;
        const activeAreas = existingAreas.filter(a => a.isActive);
        if (activeAreas.length === 0) return null;
        return null; // Trả về null nếu không có analytics thực từ server
    }, [existingAreas, analytics]);

    // Trends: xu hướng 3 ngày - ước tính từ usage thực
    const computedTrends = useMemo(() => {
        if (analytics?.trends && analytics.trends.length > 0) return analytics.trends;
        const activeAreas = existingAreas.filter(a => a.isActive);
        if (activeAreas.length === 0) return [];
        return []; // Trả về mảng rỗng nếu không có dữ liệu xu hướng thực
    }, [existingAreas, analytics]);

    // OccupancyComparison: so sánh theo ngày - dùng usage thực
    const computedOccupancyComparison = useMemo(() => {
        if (analytics?.occupancyComparison) return analytics.occupancyComparison;
        const activeAreas = existingAreas.filter(a => a.isActive);
        if (activeAreas.length === 0) return null;
        return null; // Trả về null nếu không có dữ liệu so sánh thực
    }, [existingAreas, analytics]);

    // 6. Thống kê nhanh (quick stats) - 4 card trên đầu
    const quickStats = [
        {
            label: 'Tỷ lệ lấp đầy TB',
            value: `${stats.avgOccupancy}%`,
            change: '+5%',
            isPositive: true,
            icon: PieChart,
            color: 'emerald'
        },
        {
            label: 'Khu vực tốt nhất',
            value: stats.bestArea.name,
            change: `${stats.bestArea.usage}%`,
            isPositive: true,
            icon: TrendingUp,
            color: 'blue'
        },
        {
            label: 'Khu vực cần cải thiện',
            value: stats.worstArea.name,
            change: `${stats.worstArea.usage}%`,
            isPositive: false,
            icon: TrendingDown,
            color: 'orange'
        },
        {
            label: 'Doanh thu hôm nay',
            value: stats.totalRevenue,
            change: '+12%',
            isPositive: true,
            icon: DollarSign,
            color: 'purple'
        }
    ];


    // 7. Xử lý upload ảnh khu vực
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setUploadedImage(reader.result);
            reader.readAsDataURL(file);
        }
    };

    // 8. Lưu khu vực mới + tạo bàn theo lưới
    const handleSaveArea = async () => {
        if (!areaName) {
            toast.warning('Vui lòng nhập tên khu vực');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('name', areaName);
            formData.append('description', description);
            formData.append('sortOrder', String(existingAreas.length + 1));
            if (selectedFile) formData.append('image', selectedFile);

            // Tạo khu vực trước
            const createdArea = await areasAPI.create(formData);

            // Tạo bàn theo số lượng (tableCount)
            const totalTables = Number(tableCount);
            if (totalTables > 0 && createdArea?.id) {
                const tablePromises = [];
                for (let i = 1; i <= totalTables; i++) {
                    const tableData = {
                        name: String(i),
                        minCapacity: 2,
                        maxCapacity: 4,
                        areaId: createdArea.id,
                        status: 'AVAILABLE'
                    };
                    tablePromises.push(tablesAPI.create(tableData));
                }
                await Promise.all(tablePromises);
            }

            toast.success(`Khu vực "${areaName}" đã được tạo với ${totalTables} bàn!`);

            // Reset form
            setAreaName('');
            setDescription('');
            setUploadedImage(null);
            setSelectedFile(null);
            setTableCount(10);

            fetchData(); // Refresh toàn bộ dữ liệu

            // ── Hỏi có muốn tạo bài quảng bá cho khu vực vừa tạo không ──
            const wantToPromote = await confirm({
                title: '🎉 Tạo bài quảng bá?',
                text: `Bạn có muốn tạo bài viết quảng bá cho khu vực "${createdAreaName}" trên trang tin tức không?`,
                confirmText: 'Tạo ngay',
                cancelText: 'Không cần',
            });

            if (wantToPromote) {
                navigate('/admin/news', {
                    state: {
                        prefillArticle: {
                            title: `[Mới khai trương] Khu vực ${createdAreaName} – Không gian mới tại nhà hàng Certified Flavor`,
                            excerpt: createdAreaDesc
                                ? createdAreaDesc
                                : `Nhà hàng vừa khai trương khu vực "${createdAreaName}" với ${createdAreaTables} bàn. Hãy đến trải nghiệm không gian mới tuyệt vời của chúng tôi!`,
                            image: createdAreaImage || '',
                            author: 'Certified Flavor',
                            readTime: '3 phút đọc',
                            featured: true,
                            active: true,
                        },
                    },
                });
            }
        } catch (err) {
            console.error("Error creating area:", err);
            const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Lỗi không xác định';
            toast.error(`Lỗi khi lưu khu vực: ${errorMessage}`);
        }
    };

    // 9. Chuyển đến trang chỉnh sửa khu vực
    const handleEditArea = (area) => {
        navigate(`/admin/areas/edit/${area.id}`);
    };

    // 11. Khóa khu vực (có confirm)
    const handleDeleteArea = async (id) => {
        const ok = await confirm({ title: 'Khóa khu vực?', text: 'Khu vực này sẽ bị khóa và ẩn khỏi danh sách khách hàng. Bạn có chắc chắn muốn khóa khu vực này?', confirmText: 'Khóa ngay', cancelText: 'Hủy' });
        if (ok) {
            try {
                await areasAPI.delete(id);
                fetchData();
                toast.success('Khu vực đã bị khóa!');
            } catch (err) {
                console.error("Error deleting area:", err);
                toast.error('Không thể khóa khu vực. Có thể khu vực đang chứa bàn.');
            }
        }
    };

    // 11b. Mở khóa khu vực
    const handleUnlockArea = async (id) => {
        try {
            await areasAPI.unlock(id);
            fetchData();
            toast.success('Đã mở khóa khu vực thành công!');
        } catch (err) {
            console.error("Error unlocking area:", err);
            toast.error('Không thể mở khóa khu vực.');
        }
    };

    // 10. Render lưới preview bàn (rows × cols)
    const renderPreviewGrid = () => {
        const grid = [];
        const count = Number(tableCount) || 0;
        for (let i = 1; i <= count; i++) {
            grid.push(
                <div
                    key={i}
                    className="bg-gradient-to-br from-emerald-100 to-emerald-50 border-2 border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 font-bold text-base h-20 hover:shadow-md transition-all cursor-pointer"
                >
                    B{i}
                </div>
            );
        }
        return grid;
    };

    return (
        <div className="space-y-6">
            {/* 11. Header trang - nút back + tiêu đề + nút chuyển tab */}
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
                        <h1 className="text-2xl font-bold text-gray-800">Quản lý Khu vực & Hiệu suất</h1>
                    </div>
                    <p className="text-sm text-gray-500">
                        Phân tích hiệu suất, tỷ lệ lấp đầy và so sánh các khu vực trong nhà hàng.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setActiveTab('analytics')}
                        className={`px-4 py-2 rounded-xl font-medium transition-all ${activeTab === 'analytics' ? 'bg-emerald-500 text-white shadow-md' : 'bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-700'}`}
                    >
                        <BarChart3 className="w-4 h-4 inline mr-2" />
                        Phân tích
                    </button>
                    <button
                        onClick={() => setActiveTab('management')}
                        className={`px-4 py-2 rounded-xl font-medium transition-all ${activeTab === 'management' ? 'bg-emerald-500 text-white shadow-md' : 'bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-700'}`}
                    >
                        <MapPin className="w-4 h-4 inline mr-2" />
                        Quản lý
                    </button>
                </div>
            </div>

            {/* 12. Quick stats - 4 card nhỏ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {quickStats.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <div key={index} className="bg-white rounded-2xl border-2 border-gray-100 p-5 hover:shadow-lg transition-all">
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-10 h-10 rounded-xl bg-${stat.color}-50 flex items-center justify-center`}>
                                    <Icon className={`w-5 h-5 text-${stat.color}-500`} />
                                </div>
                                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${stat.isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                                    {stat.change}
                                </span>
                            </div>
                            <div className="text-2xl font-bold text-gray-800 mb-1">{stat.value}</div>
                            <div className="text-xs text-gray-500 font-medium">{stat.label}</div>
                        </div>
                    );
                })}
            </div>

            {activeTab === 'analytics' ? (
                // 13. Tab Phân tích - dashboard biểu đồ
                <div className="space-y-5">
                    {/* Row 1: So sánh lấp đầy + Radar */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                    <h3 className="text-base font-bold text-gray-800">So sánh tỷ lệ lấp đầy theo thời gian</h3>
                                </div>
                                <span className="text-xs text-gray-400">Theo ngày</span>
                            </div>
                            <OccupancyComparisonChart
                                areas={existingAreas.filter(a => a.isActive)}
                                occupancyData={computedOccupancyComparison}
                            />
                        </div>

                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-admin-secondary-500 rounded-full"></div>
                                    <h3 className="text-base font-bold text-gray-800">So sánh đa chiều các khu vực</h3>
                                </div>
                                <span className="text-xs text-gray-400">5 tiêu chí</span>
                            </div>
                            <AreaComparisonRadarChart radarData={computedRadarData} />
                        </div>
                    </div>

                    {/* Row 2: Heatmap theo giờ */}
                    <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                <h3 className="text-base font-bold text-gray-800">Tỷ lệ lấp đầy theo giờ</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-gray-400" />
                                <span className="text-xs text-gray-400">Hôm nay</span>
                            </div>
                        </div>
                        <HourlyOccupancyChart
                            areas={existingAreas.filter(a => a.isActive)}
                            hourlyData={computedHourlyData}
                        />
                    </div>

                    {/* Row 3: Doanh thu + Xu hướng */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                    <h3 className="text-base font-bold text-gray-800">Doanh thu theo khu vực</h3>
                                </div>
                                <span className="text-xs text-gray-400">So sánh doanh thu đơn DINE_IN</span>
                            </div>
                            <AreaRevenueChart areas={existingAreas.filter(a => a.isActive)} />
                        </div>

                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                    <h3 className="text-base font-bold text-gray-800">Xu hướng lấp đầy</h3>
                                </div>
                                <span className="text-xs text-gray-400">3 ngày gần nhất</span>
                            </div>
                            <AreaTrendsChart
                                areas={existingAreas.filter(a => a.isActive)}
                                trends={computedTrends}
                            />
                        </div>
                    </div>

                    {/* Row 4: Tổng quan khu vực hiện có */}
                    <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                                <h3 className="text-base font-bold text-gray-800">Tổng quan các khu vực</h3>
                            </div>
                            <button
                                onClick={() => setActiveTab('management')}
                                className="text-xs text-emerald-600 font-medium hover:text-emerald-700 flex items-center gap-1"
                            >
                                Quản lý khu vực
                                <ArrowRight className="w-3 h-3" />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {existingAreas.map((area) => (
                                <div
                                    key={area.id}
                                    className={`bg-gradient-to-br from-gray-50 to-white rounded-xl border p-4 hover:shadow-md transition-all ${
                                        !area.isActive
                                            ? 'opacity-70 border-red-200 bg-red-50/30'
                                            : 'border-gray-200'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            {area.imageUrl ? (
                                                <img src={area.imageUrl} alt={area.name} className={`w-8 h-8 rounded-lg object-cover ${!area.isActive ? 'grayscale' : ''}`} />
                                            ) : (
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${!area.isActive ? 'bg-gray-200' : `bg-${area.color}-100`}`}>
                                                    <span className={`font-bold text-sm ${!area.isActive ? 'text-gray-400' : `text-${area.color}-600`}`}>{area.icon}</span>
                                                </div>
                                            )}
                                            <div>
                                                <h4 className={`font-medium text-sm ${!area.isActive ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{area.name}</h4>
                                                <p className="text-xs text-gray-500">{area.tables} bàn</p>
                                            </div>
                                        </div>
                                        {!area.isActive ? (
                                            <button
                                                onClick={() => handleUnlockArea(area.id)}
                                                className="flex items-center gap-1 px-2 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition-colors rounded-lg text-[11px] font-semibold shrink-0"
                                                title="Mở khóa khu vực"
                                            >
                                                <LockOpen className="w-3 h-3" />
                                                Mở lại
                                            </button>
                                        ) : null}
                                    </div>
                                    {!area.isActive ? (
                                        <div className="text-center py-1">
                                            <span className="px-2 py-0.5 bg-red-100 text-red-500 text-[10px] font-bold rounded-full">Đã khóa — ẩn khỏi khách hàng</span>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-500">Tỷ lệ lấp đầy</span>
                                                <span className={`text-sm font-bold ${area.usage >= 80 ? 'text-emerald-600' : area.usage >= 60 ? 'text-yellow-600' : 'text-orange-600'}`}>
                                                    {area.usage}%
                                                </span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                                                <div
                                                    className={`h-2 rounded-full transition-all ${area.usage >= 80 ? 'bg-emerald-500' : 'bg-orange-500'}`}
                                                    style={{ width: `${area.usage}%` }}
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                // 14. Tab Quản lý - form tạo khu vực + danh sách hiện có
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    {/* Cột trái - Form tạo khu vực */}
                    <div className="lg:col-span-2 space-y-5">
                        {/* Form thông tin khu vực */}
                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center gap-2 mb-5">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                <h2 className="text-base font-bold text-gray-800">Thông tin khu vực mới</h2>
                            </div>

                            <div className="mb-4">
                                <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase">
                                    Tên khu vực
                                </label>
                                <input
                                    type="text"
                                    value={areaName}
                                    onChange={(e) => setAreaName(e.target.value)}
                                    placeholder="VIP, tầng trệt..."
                                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-500 transition-colors text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase">
                                    Mô tả ngắn
                                </label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Nhập mô tả..."
                                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-500 transition-colors text-sm"
                                />
                            </div>
                        </div>

                        {/* Upload ảnh */}
                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase">
                                Hình ảnh
                            </label>
                            <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-emerald-500 transition-colors relative">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                {uploadedImage ? (
                                    <div className="relative h-32 w-full">
                                        <img
                                            src={uploadedImage}
                                            alt="Uploaded preview"
                                            className="h-full w-full object-contain rounded-lg"
                                        />
                                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                                            <p className="text-white text-xs font-semibold">Thay đổi ảnh</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-4">
                                        <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center mb-2">
                                            <ImageIcon className="w-5 h-5 text-gray-400" />
                                        </div>
                                        <p className="text-xs text-gray-500 font-medium">Nhấn để tải lên ảnh khu vực</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Thiết lập lưới bàn */}
                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-5">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                    <h2 className="text-base font-bold text-gray-800">Thiết lập số lượng bàn</h2>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-medium text-gray-500">Số lượng bàn</span>
                                        <div className="flex items-center bg-gray-50 rounded-lg border border-gray-200">
                                            <button onClick={() => setTableCount(Math.max(1, tableCount - 1))} className="p-1.5 hover:bg-gray-100 transition-colors">
                                                <Minus className="w-3 h-3 text-gray-600" />
                                            </button>
                                            <input
                                                type="number"
                                                value={tableCount}
                                                onChange={(e) => setTableCount(Math.max(1, parseInt(e.target.value) || 0))}
                                                className="w-16 bg-transparent text-center text-sm font-semibold text-gray-800 focus:outline-none"
                                            />
                                            <button onClick={() => setTableCount(tableCount + 1)} className="p-1.5 hover:bg-gray-100 transition-colors">
                                                <Plus className="w-3 h-3 text-gray-600" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="flex gap-2 mb-4">
                                <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-semibold">
                                    PREVIEW
                                </span>
                                <button className="px-3 py-1 bg-admin-primary-50 text-admin-primary-600 rounded-lg text-xs font-semibold hover:bg-admin-primary-100 transition-colors">
                                    Xem toàn bộ
                                </button>
                            </div>

                            {/* Preview lưới bàn */}
                            <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-xl p-5 mb-4">
                                    <div
                                        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                                    >
                                        {renderPreviewGrid()}
                                    </div>
                            </div>

                            <button
                                onClick={handleSaveArea}
                                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-xl transition-all shadow-md"
                            >
                                Khởi tạo sơ đồ bàn ({tableCount} bàn)
                            </button>
                        </div>
                    </div>

                    {/* Cột phải - Performance + Danh sách khu vực hiện có */}
                    <div className="space-y-5">
                        {/* Performance Chart */}
                        <div className="bg-gradient-to-br from-orange-50 to-orange-100/30 rounded-2xl border-2 border-orange-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="text-sm font-bold text-gray-800 mb-1">Hiệu suất</h3>
                                    <p className="text-sm font-semibold text-gray-800">Khu vực</p>
                                </div>
                                <button className="text-xs text-emerald-600 font-medium hover:text-emerald-700">
                                    + Xếp nhập và Phân tích
                                </button>
                            </div>

                            <div className="w-48 h-48 mx-auto mb-6">
                                <AreaPerformanceChart percentage={stats.avgOccupancy} />
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold text-gray-600 uppercase">Tỷ lệ lấp đầy</span>
                                    <div className="flex items-center gap-1">
                                        <TrendingUp className="w-3 h-3 text-emerald-600" />
                                        <span className="text-xs font-semibold text-emerald-600">+5%</span>
                                    </div>
                                </div>
                                {existingAreas.map((area, index) => (
                                    <div key={index} className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-medium text-gray-600">{area.name}</span>
                                            <span className={`text-sm font-bold ${area.usage >= 80 ? 'text-emerald-600' : area.usage >= 60 ? 'text-yellow-600' : 'text-orange-600'}`}>
                                                {area.usage}%
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div
                                                className={`h-2 rounded-full transition-all ${area.usage >= 80 ? 'bg-emerald-500' : 'bg-orange-500'}`}
                                                style={{ width: `${area.usage}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Danh sách khu vực hiện có */}
                        <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                                <h3 className="text-base font-bold text-gray-800">Khu vực hiện có</h3>
                            </div>

                            {loading ? (
                                <div className="flex justify-center p-8">
                                    <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                                </div>
                            ) : error ? (
                                <div className="text-center p-4 text-red-500 text-sm">{error}</div>
                            ) : (
                                <>
                                    {/* Active Areas */}
                                    {existingAreas.filter(a => a.isActive).length === 0 ? (
                                        <div className="text-center p-4 text-gray-500 text-sm">Chưa có khu vực nào</div>
                                    ) : (
                                        <div className="space-y-3 mb-6">
                                            {existingAreas.filter(a => a.isActive).map((area) => (
                                                <div
                                                    key={area.id}
                                                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        {area.imageUrl ? (
                                                            <img src={area.imageUrl} alt={area.name} className="w-8 h-8 rounded-lg object-cover" />
                                                        ) : (
                                                            <div className={`w-8 h-8 rounded-lg bg-${area.color}-100 flex items-center justify-center`}>
                                                                <span className={`text-${area.color}-600 font-bold text-sm`}>{area.icon}</span>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <h4 className="font-medium text-gray-800 text-sm">{area.name}</h4>
                                                            <p className="text-xs text-gray-500">{area.tables} bàn</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => handleEditArea(area)}
                                                            className="p-2 text-gray-400 hover:text-emerald-500 transition-colors"
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteArea(area.id)}
                                                            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                                                            title="Khóa"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Locked Areas */}
                                    {existingAreas.filter(a => !a.isActive).length > 0 && (
                                        <>
                                            <div className="flex items-center gap-2 mb-4 pt-4 border-t border-gray-100">
                                                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                                <h3 className="text-base font-bold text-gray-800">Khu vực bị khóa</h3>
                                            </div>
                                            <div className="space-y-3">
                                                {existingAreas.filter(a => !a.isActive).map((area) => (
                                                    <div
                                                        key={area.id}
                                                        className="flex items-center justify-between p-3 rounded-xl bg-red-50/50 opacity-75"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            {area.imageUrl ? (
                                                                <img src={area.imageUrl} alt={area.name} className="w-8 h-8 rounded-lg object-cover grayscale" />
                                                            ) : (
                                                                <div className={`w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center grayscale`}>
                                                                    <span className={`text-gray-600 font-bold text-sm`}>{area.icon}</span>
                                                                </div>
                                                            )}
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="font-medium text-gray-800 text-sm line-through">{area.name}</h4>
                                                                    <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded">Đã khóa</span>
                                                                </div>
                                                                <p className="text-xs text-gray-500">{area.tables} bàn</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={() => handleUnlockArea(area.id)}
                                                                className="px-3 py-1.5 bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 transition-colors rounded-lg text-xs font-semibold shrink-0 shadow-sm"
                                                                title="Mở khóa"
                                                            >
                                                                Mở khóa
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* 15. Nút cố định góc dưới phải - Lưu & kích hoạt */}
            <div className="fixed bottom-6 right-6">
                <button
                    onClick={handleSaveArea}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-full font-semibold shadow-2xl flex items-center gap-2 transition-all hover:scale-105"
                >
                    <Upload className="w-5 h-5" />
                    Lưu & Kích hoạt khu vực
                </button>
            </div>


        </div>
    );
};

export default AreaManagementPage;
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Grid3X3, Download, Loader2, Printer, QrCode } from 'lucide-react';
import { tablesAPI, areasAPI, categoriesAPI, transformTable, transformArea, transformCategory } from '../../../../services/tableAPI';
import { toast } from '../../../../utils/toast';

// Import các component con
import FloorTabs from '../components/tables/FloorTabs';
import AreaCard from '../components/tables/AreaCard';
import StatusIndicator from '../components/tables/StatusIndicator';
import TableCard from '../components/tables/TableCard';
import AddTableModal from '../components/tables/AddTableModal';
import EditTableModal from '../components/tables/EditTableModal';
import TableAnalytics from '../components/tables/TableAnalytics';
import TableTypeManager from '../components/tables/TableTypeManager';
import QRCodeModal from '../components/tables/QRCodeModal';

const TableManagementPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    // 1. State chính
    const [activeFloor, setActiveFloor] = useState(null); // ID khu vực đang chọn
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isQRModalOpen, setIsQRModalOpen] = useState(false);
    const [selectedTable, setSelectedTable] = useState(null);

    const [tables, setTables] = useState([]);
    const [gridCols, setGridCols] = useState(3); // số cột hiển thị lưới bàn
    const [tableTypes, setTableTypes] = useState([]); // categories
    const [areas, setAreas] = useState([]);
    const [analytics, setAnalytics] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Hàm fetch data, dùng useCallback để gọi lại khi cần
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [areasData, tablesData, categoriesData, analyticsData] = await Promise.all([
                areasAPI.getAll(),
                tablesAPI.getAll(),
                categoriesAPI.getAll(),
                tablesAPI.getAnalytics().catch(() => null)
            ]);

            const transformedAreas = areasData.map(transformArea);
            setAreas(transformedAreas);

            const transformedTables = tablesData.map(t => transformTable(t, transformedAreas));
            setTables(transformedTables);

            setTableTypes(categoriesData.map(transformCategory));
            setAnalytics(analyticsData);

            if (transformedAreas.length > 0) {
                setActiveFloor(prev => prev || transformedAreas[0].id);
            }
        } catch (err) {
            console.error("Error fetching data:", err);
            setError("Không thể tải dữ liệu");
        } finally {
            setLoading(false);
        }
    }, []);

    // 2. Fetch lần đầu khi mount
    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // 3. Refetch khi navigate về trang này (ví dụ từ EditTablePage)
    useEffect(() => {
        fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.key]);


    // 3. Lấy thông tin khu vực đang chọn
    const currentFloor = areas.find(f => f.id === activeFloor);

    // 4. Lọc bàn theo khu vực đang active
    const floorTables = tables.filter(table => table.areaId === activeFloor);

    // 5. Thống kê cho khu vực hiện tại
    const floorStats = {
        total: floorTables.length,
        available: floorTables.filter(t => t.status === 'available').length,
        inUse: floorTables.filter(t => t.status === 'occupied').length,
        reserved: floorTables.filter(t => t.status === 'reserved').length,
    };

    // 6. Thêm bàn mới (gọi API + cập nhật state)
    const handleAddTable = async (newTable) => {
        try {
            const tableData = {
                name: newTable.name,
                minCapacity: newTable.capacity || 2,
                maxCapacity: newTable.capacity || 4,
                areaId: activeFloor,
                categoryId: newTable.categoryId || null,
                status: 'AVAILABLE'
            };

            const createdTable = await tablesAPI.create(tableData);
            const transformedTable = transformTable(createdTable, areas);

            setTables(prev => [...prev, transformedTable]);
            setIsAddModalOpen(false);
        } catch (err) {
            console.error("Error creating table:", err);
            toast.error('Lỗi khi thêm bàn');
        }
    };

    // 7. Chỉnh sửa bàn (mở modal)
    const handleEditTable = (table) => {
        setSelectedTable(table);
        setIsEditModalOpen(true);
    };

    // 8. Cập nhật bàn sau khi edit (gọi API + cập nhật state)
    const handleUpdateTable = async (updatedTable) => {
        try {
            const tableData = {
                name: updatedTable.name,
                maxCapacity: updatedTable.capacity,
                areaId: updatedTable.areaId || activeFloor,
                categoryId: updatedTable.categoryId || null,  // ✅ Thêm categoryId
            };

            await tablesAPI.update(updatedTable.id, tableData);

            // Cập nhật local state với categoryId mới
            setTables(tables.map(t => t.id === updatedTable.id ? { ...t, ...updatedTable } : t));
            setIsEditModalOpen(false);
        } catch (err) {
            console.error("Error updating table:", err);
            toast.error('Lỗi khi cập nhật bàn');
        }
    };


    // 9. Mở modal QR code
    const handleReserve = (table) => {
        setSelectedTable(table);
        setIsQRModalOpen(true);
    };

    // 10. Quản lý loại bàn (categories)
    const handleAddTableType = async (newType) => {
        try {
            const createdCategory = await categoriesAPI.create(newType);
            const transformed = transformCategory(createdCategory);
            setTableTypes(prev => [...prev, transformed]);
        } catch (err) {
            console.error("Error creating category:", err);
            toast.error('Lỗi khi tạo loại bàn');
        }
    };

    const handleEditTableType = async (updatedType) => {
        try {
            await categoriesAPI.update(updatedType.id, updatedType);
            setTableTypes(tableTypes.map(t => t.id === updatedType.id ? updatedType : t));
        } catch (err) {
            console.error("Error updating category:", err);
            toast.error('Lỗi khi cập nhật loại bàn');
        }
    };

    const handleDeleteTableType = async (typeId) => {
        try {
            await categoriesAPI.delete(typeId);
            setTableTypes(tableTypes.filter(t => t.id !== typeId));
        } catch (err) {
            console.error("Error deleting category:", err);
            toast.error('Lỗi khi xóa loại bàn');
        }
    };

    // 11. Xuất sơ đồ (placeholder)
    const handleExportGrid = () => {
        toast.success('Xuất sơ đồ bàn thành công!');
    };

    // 12. In QR code cho toàn bộ bàn thuộc khu vực hiện tại
    const handlePrintAreaQRs = () => {
        if (!floorTables || floorTables.length === 0) {
            toast.warning('Khu vực này hiện chưa có bàn nào để in QR!');
            return;
        }

        const tablesWithQR = floorTables.filter(t => t.qrCodeToken);
        if (tablesWithQR.length === 0) {
             toast.warning('Không có bàn nào trong khu vực này có mã QR.');
             return;
        }

        const currentFloorName = currentFloor?.name || 'Khu vực';
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            toast.error('Vui lòng cho phép popup trình duyệt để in!');
            return;
        }

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>In QR Code - ${currentFloorName}</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; }
                    .header { text-align: center; margin-bottom: 40px; }
                    .header h1 { margin: 0; font-size: 28px; color: #1f2937; text-transform: uppercase; }
                    .header p { margin: 5px 0 0; color: #6b7280; font-size: 16px; }
                    .qr-grid {
                        display: grid;
                        grid-template-columns: repeat(3, 1fr);
                        gap: 30px;
                        justify-items: center;
                    }
                    .qr-item {
                        border: 2px solid #e5e7eb;
                        padding: 20px 10px;
                        border-radius: 16px;
                        width: 200px;
                        text-align: center;
                        page-break-inside: avoid;
                        box-sizing: border-box;
                    }
                    .qr-item img {
                        width: 160px;
                        height: 160px;
                        display: block;
                        margin: 0 auto 15px auto;
                    }
                    .qr-item h2 {
                        margin: 0;
                        font-size: 22px;
                        color: #111827;
                        font-weight: 700;
                    }
                    .qr-item p {
                        margin: 5px 0 0 0;
                        color: #6b7280;
                        font-size: 14px;
                    }
                    @media print {
                        body { padding: 0; -webkit-print-color-adjust: exact; }
                        .qr-item { border: 2px dashed #9ca3af; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>MÃ QR KẾT NỐI BÀN</h1>
                    <p>Khu vực: <strong>${currentFloorName}</strong></p>
                </div>
                <div class="qr-grid">
                    ${tablesWithQR.map(table => {
                        const qrData = encodeURIComponent(table.id + '|' + table.qrCodeToken);
                        const qrUrl = table.qrCode || ('https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + qrData);
                        return '<div class="qr-item">' +
                               '<img src="' + qrUrl + '" onload="window.qrImagesLoaded = (window.qrImagesLoaded || 0) + 1; if(window.qrImagesLoaded === ' + tablesWithQR.length + ') { setTimeout(() => { window.print(); }, 500); }" onerror="window.qrImagesLoaded = (window.qrImagesLoaded || 0) + 1;" />' +
                               '<h2>Bàn ' + table.name + '</h2>' +
                               '<p>' + currentFloorName + '</p>' +
                               '</div>';
                    }).join('')}
                </div>
            </body>
            </html>
        `;

        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    return (
        <div className="space-y-6">
            {/* 17. Quản lý loại bàn */}
                    <TableTypeManager
                        tableTypes={tableTypes}
                        tables={tables}
                        onAddType={handleAddTableType}
                        onEditType={handleEditTableType}
                        onDeleteType={handleDeleteTableType}
                        navigate={navigate}
                    />
            {/* 12. Header trang */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Quản lý bàn</h1>
                    <p className="text-gray-500 mt-1">Quản lý và theo dõi tất cả các bàn trong nhà hàng</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/admin/tables/add')}
                        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 hover:from-admin-primary-300 hover:to-admin-primary-500 text-white rounded-xl font-semibold transition-all shadow-lg shadow-admin-primary-200"
                    >
                        <Plus className="w-5 h-5" />
                        Thêm bàn mới
                    </button>
                </div>
            </div>

            {loading && (
                <div className="flex justify-center p-12">
                    <Loader2 className="w-8 h-8 animate-spin text-admin-primary-400" />
                </div>
            )}

            {!loading && error && (
                <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-200 text-center">
                    {error}
                </div>
            )}

            {!loading && !error && (
                <>
                    {/* 13. Card khu vực */}
                    <div className="flex overflow-x-auto gap-3 pb-2 snap-x hide-scrollbar mb-6">
                        {areas.map((area) => (
                            <div key={area.id} className="min-w-[260px] md:min-w-0 md:flex-1 snap-start shrink-0">
                                <AreaCard
                                    area={area}
                                    tables={tables.filter(t => t.areaId === area.id)}
                                    onClick={() => setActiveFloor(area.id)}
                                    isActive={area.id === activeFloor}
                                    className="h-24 md:h-32"
                                />
                            </div>
                        ))}
                    </div>

                    {/* 14. Tab khu vực (FloorTabs) */}
                    {/* <div className="bg-white rounded-2xl p-4 border-2 border-gray-100">
                        <FloorTabs
                            activeFloor={activeFloor}
                            onFloorChange={setActiveFloor}
                            floors={areas}
                        />
                    </div> */}

                    {/* 15. Indicator trạng thái bàn */}
                    <div className="bg-white rounded-2xl p-6 border-2 border-gray-100">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-2 h-2 bg-gradient-to-r from-admin-primary-400 to-admin-primary-600 rounded-full"></div>
                            <h3 className="text-lg font-semibold text-gray-800">
                                Khu vực: <span className="text-admin-primary-600">{currentFloor?.name || 'Chọn khu vực'}</span>
                            </h3>
                        </div>
                        <StatusIndicator stats={floorStats} />
                    </div>

                    {/* 16. Phần Analytics */}
                    <TableAnalytics
                        stats={floorStats}
                        tables={floorTables}
                    />

                    

                    {/* 18. Sơ đồ bàn theo khu vực đang chọn */}
                    <div id="table-grid-section" className="bg-white rounded-2xl border-2 border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-admin-primary-400 rounded-full"></div>
                                <h2 className="text-lg font-bold text-gray-800">
                                    Sơ đồ bàn - {currentFloor?.name || 'Chưa chọn khu vực'}
                                </h2>
                            </div>
                            <div className="flex items-center gap-4 flex-wrap justify-end">
                                <button
                                    onClick={handlePrintAreaQRs}
                                    className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-admin-primary-200 text-admin-primary-600 rounded-lg hover:bg-admin-primary-50 transition-colors text-sm font-semibold"
                                    title="In QR code cho tất cả bàn trong khu vực này"
                                >
                                    <Printer className="w-4 h-4" />
                                    In QR toàn khu
                                </button>
                                <div className="flex items-center gap-2">
                                    <label className="text-sm font-medium text-gray-600">Số cột:</label>
                                    <select
                                        value={gridCols}
                                        onChange={(e) => setGridCols(parseInt(e.target.value))}
                                        className="px-3 py-1.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-admin-primary-400 text-sm"
                                    >
                                        <option value={2}>2 cột</option>
                                        <option value={3}>3 cột</option>
                                        <option value={4}>4 cột</option>
                                        <option value={5}>5 cột</option>
                                    </select>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Grid3X3 className="w-5 h-5 text-admin-primary-400" />
                                    <span className="text-sm font-medium text-gray-600">
                                        {floorTables.length} bàn
                                    </span>
                                </div>
                            </div>
                        </div>

                        {floorTables.length > 0 ? (
                            <div
                                className="grid gap-4"
                                style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
                            >
                                {floorTables.map((table) => (
                                    <TableCard
                                        key={table.id}
                                        table={table}
                                        tableTypes={tableTypes}
                                        onEdit={handleEditTable}
                                        onReserve={handleReserve}
                                        navigate={navigate}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="bg-gray-50 rounded-xl p-12 text-center">
                                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <Grid3X3 className="w-8 h-8 text-gray-300" />
                                </div>
                                <p className="text-gray-500 font-medium mb-2">
                                    Chưa có bàn nào tại {currentFloor?.name || 'khu vực này'}
                                </p>
                                <p className="text-sm text-gray-400">Nhấn "Thêm bàn mới" để bắt đầu</p>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* 19. Modals */}
            <AddTableModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onSave={handleAddTable}
            />
            <EditTableModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSave={handleUpdateTable}
                table={selectedTable}
            />
            <QRCodeModal
                isOpen={isQRModalOpen}
                onClose={() => setIsQRModalOpen(false)}
                table={selectedTable}
            />
        </div>
    );
};

export default TableManagementPage;
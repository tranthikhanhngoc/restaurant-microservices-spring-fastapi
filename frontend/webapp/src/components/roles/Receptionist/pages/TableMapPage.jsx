import React, { useState, useEffect } from 'react';
import { Loader2, Grid3X3 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { tablesAPI, areasAPI, transformTable, transformArea } from '../../../../services/tableAPI';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { toast } from 'react-hot-toast';

// Import receptionist-specific components with fuchsia theme
import AreaCard from '../components/tablemap/AreaCard';
import StatusIndicator from '../components/tablemap/StatusIndicator';
import TableCard from '../components/tablemap/TableCard';

const TableMapPage = () => {
    // 1. State management
    const location = useLocation();
    const [activeFloor, setActiveFloor] = useState(null);
    const [tables, setTables] = useState([]);
    const [areas, setAreas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [gridCols, setGridCols] = useState(3);

    // 2. Data fetching
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [areasData, tablesData] = await Promise.all([
                    areasAPI.getAll(),
                    tablesAPI.getAll()
                ]);

                const transformedAreas = areasData.map(transformArea);
                setAreas(transformedAreas);

                const transformedTables = tablesData.map(t => transformTable(t, transformedAreas));
                setTables(transformedTables);

                // Default: prefer area from navigation state (from dashboard click), else first area
                const preferredId = location.state?.activeAreaId;
                const defaultArea = preferredId
                    ? transformedAreas.find(a => a.id === preferredId)
                    : null;
                if (defaultArea) {
                    setActiveFloor(defaultArea.id);
                } else if (transformedAreas.length > 0) {
                    setActiveFloor(transformedAreas[0].id);
                }
            } catch (err) {
                console.error("Error fetching data:", err);
                setError("Không thể tải dữ liệu bàn");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // 2.5. WebSocket for real-time table status updates (with HTTPS-safe URL)
    useEffect(() => {
        if (areas.length === 0) return;

        // Polling fallback every 30s (WebSocket is optional)
        const pollInterval = setInterval(async () => {
            try {
                const tablesData = await tablesAPI.getAll();
                const updated = (Array.isArray(tablesData) ? tablesData : []).map(t => transformTable(t, areas));
                setTables(updated);
            } catch (_) {}
        }, 30000);

        // Try STOMP WebSocket (HTTPS-safe via API Gateway)
        let stompClient = null;
        try {
            const WS_URL = `${import.meta.env.VITE_API_BASE_URL}/api/tables/ws/tables`;
            const socket = new SockJS(WS_URL);
            stompClient = Stomp.over(socket);
            stompClient.debug = null;

            stompClient.connect({}, () => {
                stompClient.subscribe('/topic/tables', (message) => {
                    const updatedTable = JSON.parse(message.body);
                    setTables(prevTables => {
                        const exists = prevTables.some(t => t.id === updatedTable.id);
                        if (exists) {
                            return prevTables.map(t => t.id === updatedTable.id ? transformTable(updatedTable, areas) : t);
                        }
                        return [...prevTables, transformTable(updatedTable, areas)];
                    });
                });
            }, (error) => {
                console.warn('WebSocket table unavailable, using polling:', error?.message);
            });
        } catch (e) {
            console.warn('WebSocket init failed, polling only:', e?.message);
        }

        return () => {
            clearInterval(pollInterval);
            if (stompClient) {
                try { stompClient.disconnect(); } catch (e) { /* ignore */ }
            }
        };
    }, [areas]);

    // 3. Derived state
    const currentFloor = areas.find(f => f.id === activeFloor);
    const floorTables = tables.filter(table => table.areaId === activeFloor);

    const floorStats = {
        total: floorTables.length,
        available: floorTables.filter(t => t.status === 'available').length,
        inUse: floorTables.filter(t => t.status === 'occupied').length,
        reserved: floorTables.filter(t => t.status === 'reserved').length
    };

    return (
        <div className="space-y-6">
            {/* Header with fuchsia theme */}
            <div className="flex items-center gap-3 mb-2">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Sơ đồ bàn của nhà hàng</h1>
                    <p className="text-sm text-gray-500">Xem trạng thái và vị trí bàn theo khu vực</p>
                </div>
            </div>

            {loading && (
                <div className="flex justify-center p-12">
                    <Loader2 className="w-8 h-8 animate-spin text-admin-primary-500" />
                </div>
            )}

            {!loading && error && (
                <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-200 text-center">
                    {error}
                </div>
            )}

            {!loading && !error && (
                <>
                    {/* Area Selection with Images */}
                    <div className="flex overflow-x-auto gap-3 pb-2 snap-x hide-scrollbar">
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

                    {/* Status Legend with Area Name */}
                    <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-2 h-2 bg-gradient-to-r from-admin-primary-400 to-admin-primary-600 rounded-full"></div>
                            <h3 className="text-lg font-semibold text-gray-800">
                                Khu vực: <span className="text-admin-primary-600">{currentFloor?.name || 'Chọn khu vực'}</span>
                            </h3>
                        </div>
                        <StatusIndicator stats={floorStats} />
                    </div>



                    {/* Table Grid */}
                    <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-admin-primary-500 rounded-full"></div>
                                <h2 className="text-lg font-bold text-gray-800">
                                    {currentFloor?.name || 'Khu vực'}
                                </h2>
                            </div>

                            {/* Grid Controls */}
                            <div className="flex items-center gap-4">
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
                                <span className="text-sm font-medium text-admin-primary-600 bg-admin-primary-50 px-3 py-1 rounded-lg">
                                    {floorTables.length} bàn
                                </span>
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
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="bg-admin-primary-50 rounded-xl p-12 text-center">
                                <div className="w-16 h-16 bg-admin-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    <Grid3X3 className="w-8 h-8 text-admin-primary-300" />
                                </div>
                                <p className="text-gray-500 font-medium">
                                    Chưa có bàn nào tại khu vực này
                                </p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default TableMapPage;

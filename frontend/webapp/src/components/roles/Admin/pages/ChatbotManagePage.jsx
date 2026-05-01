import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, CheckCircle, XCircle, Loader2, Bot, RefreshCw, UtensilsCrossed, Database, Zap, BookOpen, ChefHat } from 'lucide-react';
import chatbotAPI from '../../../../services/chatbotAPI';

const ChatbotManagePage = () => {
    const [isDragging, setIsDragging] = useState(false);
    const [uploadStatus, setUploadStatus] = useState(null);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const fileInputRef = useRef(null);

    const [syncStatus, setSyncStatus] = useState(null);
    const [syncResult, setSyncResult] = useState(null);
    const [syncError, setSyncError] = useState('');
    const [ingestedFiles, setIngestedFiles] = useState([]);
    const [loadingFiles, setLoadingFiles] = useState(false);

    const handleUpload = async (file) => {
        if (!file) return;
        if (!file.name.endsWith('.docx')) {
            setUploadStatus('error');
            setErrorMsg('Chỉ hỗ trợ file .docx');
            return;
        }
        setUploadStatus('uploading');
        setResult(null);
        setErrorMsg('');
        try {
            const data = await chatbotAPI.ingest(file);
            setResult(data);
            setUploadStatus('success');
            fetchIngestedFiles(); // Refresh list after success
        } catch (err) {
            setUploadStatus('error');
            setErrorMsg(err.response?.data?.detail || 'Lỗi khi upload file. Kiểm tra chatbot-service đang chạy.');
        }
    };

    const handleSyncMenu = async () => {
        setSyncStatus('syncing');
        setSyncResult(null);
        setSyncError('');
        try {
            const data = await chatbotAPI.syncMenu();
            setSyncResult(data);
            setSyncStatus('success');
        } catch (err) {
            setSyncStatus('error');
            setSyncError(err.response?.data?.detail || 'Lỗi khi đồng bộ menu. Kiểm tra chatbot-service và menu-service đang chạy.');
        }
    };

    const fetchIngestedFiles = async () => {
        setLoadingFiles(true);
        try {
            const data = await chatbotAPI.getIngestedFiles();
            setIngestedFiles(data.files || []);
        } catch (err) {
            console.error('Không thể lấy danh sách file kiến thức:', err);
        } finally {
            setLoadingFiles(false);
        }
    };

    useEffect(() => {
        fetchIngestedFiles();
    }, []);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) handleUpload(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleUpload(file);
    };

    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = () => setIsDragging(false);

    const formatDate = (isoStr) => {
        if (!isoStr) return 'N/A (Cũ)';
        return new Date(isoStr).toLocaleString('vi-VN', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="space-y-6">
            {/* ── Header ── */}
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-6 bg-emerald-500 rounded-full"></div>
                        <h1 className="text-2xl font-bold text-gray-800">Quản lý Chatbot AI</h1>
                    </div>
                    <p className="text-sm text-gray-500">
                        Huấn luyện và đồng bộ dữ liệu cho trợ lý AI nhà hàng.
                    </p>
                </div>
            </div>

            {/* ── Quick Stats ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    { label: 'Kiến thức', value: 'Knowledge Base', icon: BookOpen, color: 'emerald' },
                    { label: 'Thực đơn', value: 'Menu RAG', icon: ChefHat, color: 'blue' },
                    { label: 'Engine', value: 'GPT-4o-mini', icon: Zap, color: 'purple' },
                ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.label} className="bg-white rounded-2xl border-2 border-gray-100 p-5 hover:shadow-lg transition-all">
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-10 h-10 rounded-xl bg-${stat.color}-50 flex items-center justify-center`}>
                                    <Icon className={`w-5 h-5 text-${stat.color}-500`} />
                                </div>
                                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-50 text-emerald-600">Active</span>
                            </div>
                            <div className="text-xl font-bold text-gray-800 mb-1">{stat.value}</div>
                            <div className="text-xs text-gray-500 font-medium">{stat.label}</div>
                        </div>
                    );
                })}
            </div>

            {/* ── 2-Column Grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                {/* Card 1: Upload Knowledge */}
                <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 flex flex-col">
                    <div className="flex items-center gap-2 mb-5">
                        <div className="w-2 h-2 bg-admin-primary-500 rounded-full"></div>
                        <h2 className="text-base font-bold text-gray-800">Nạp kiến thức mới</h2>
                    </div>

                    {/* Drop Zone */}
                    <div
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onClick={() => fileInputRef.current?.click()}
                        className={`flex-1 min-h-[180px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-3 cursor-pointer transition-all
                            ${isDragging
                                ? 'border-emerald-500 bg-emerald-50'
                                : 'border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/50'
                            }`}
                    >
                        <input ref={fileInputRef} type="file" accept=".docx" className="hidden" onChange={handleFileChange} />

                        {uploadStatus === 'uploading' ? (
                            <>
                                <Loader2 size={36} className="text-emerald-500 animate-spin" />
                                <p className="text-sm font-medium text-gray-500">Đang xử lý và embedding...</p>
                                <p className="text-xs text-gray-400">Vui lòng đợi, quá trình này có thể mất vài giây</p>
                            </>
                        ) : (
                            <>
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-admin-primary-50 to-admin-primary-100 flex items-center justify-center">
                                    <FileText size={24} className="text-admin-primary-500" />
                                </div>
                                <div className="text-center">
                                    <p className="text-sm font-medium text-gray-600">Kéo thả file hoặc click để chọn</p>
                                    <p className="text-xs text-gray-400 mt-1">Chỉ hỗ trợ file <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">.docx</span></p>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Result */}
                    {uploadStatus === 'success' && result && (
                        <div className="mt-4 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                            <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                            <p className="text-sm text-emerald-700">
                                <strong>{result.file_name}</strong> — {result.chunks_count} chunks đã nạp thành công!
                            </p>
                        </div>
                    )}
                    {uploadStatus === 'error' && (
                        <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                            <XCircle size={16} className="text-red-500 shrink-0" />
                            <p className="text-sm text-red-600">{errorMsg}</p>
                        </div>
                    )}
                </div>

                {/* Card 2: Menu Sync */}
                <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 flex flex-col">
                    <div className="flex items-center gap-2 mb-5">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                        <h2 className="text-base font-bold text-gray-800">Đồng bộ Thực đơn</h2>
                    </div>

                    {/* Pipeline steps */}
                    <div className="flex-1 bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-xl p-5 mb-4 space-y-3">
                        {[
                            { num: 1, text: <>Lấy toàn bộ dữ liệu từ <span className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-xs font-mono text-emerald-600">menu-service</span></> },
                            { num: 2, text: <>Embed thành vector <span className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-xs font-mono text-emerald-600">1536 dims</span> + metadata snapshots</> },
                            { num: 3, text: <>Chatbot tư vấn món ăn dựa trên thời tiết, giá cả thực tế, hoặc nguyên liệu của món</> },
                        ].map(({ num, text }) => (
                            <div key={num} className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                                    <span className="text-xs font-bold text-emerald-600">{num}</span>
                                </div>
                                <p className="text-sm text-gray-600 leading-relaxed">{text}</p>
                            </div>
                        ))}
                    </div>

                    {/* Sync button */}
                    <button
                        onClick={handleSyncMenu}
                        disabled={syncStatus === 'syncing'}
                        className={`w-full py-3 rounded-xl font-semibold transition-all shadow-md flex items-center justify-center gap-2
                            ${syncStatus === 'syncing'
                                ? 'bg-gray-300 cursor-not-allowed text-gray-500'
                                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                            }`}
                    >
                        {syncStatus === 'syncing' ? (
                            <><Loader2 size={16} className="animate-spin" /> Đang đồng bộ...</>
                        ) : (
                            <><RefreshCw size={16} /> Đồng bộ Menu ngay</>
                        )}
                    </button>

                    {/* Sync Result */}
                    {syncStatus === 'success' && syncResult && (
                        <div className="mt-4 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                            <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                            <p className="text-sm text-emerald-700">
                                {syncResult.message || `Đã embed ${syncResult.items_synced} món ăn thành công`}
                            </p>
                        </div>
                    )}
                    {syncStatus === 'error' && (
                        <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                            <XCircle size={16} className="text-red-500 shrink-0" />
                            <p className="text-sm text-red-600">{syncError}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* ── Atlas Vector Search Guide ── */}
            <div className="bg-gradient-to-br from-orange-50 to-orange-100/30 rounded-2xl border-2 border-orange-100 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                        <h3 className="text-base font-bold text-gray-800">MongoDB Atlas Vector Search Index</h3>
                    </div>
                    <span className="text-xs text-gray-400">Cần tạo trước khi sử dụng</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    {[
                        { icon: BookOpen, label: 'Index 1 — Kiến thức', col: 'knowledge_chunks', idx: 'vector_index' },
                        { icon: ChefHat, label: 'Index 2 — Thực đơn', col: 'menu_embeddings', idx: 'menu_vector_index' },
                    ].map(({ icon: Icon, label, col, idx: idxName }) => (
                        <div key={label} className="bg-white rounded-xl p-4 border border-orange-200/50">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center">
                                    <Icon className="w-4 h-4 text-orange-500" />
                                </div>
                                <span className="text-xs font-semibold text-gray-600 uppercase">{label}</span>
                            </div>
                            <div className="space-y-1.5">
                                <p className="text-xs text-gray-500">Collection: <code className="font-mono bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded text-xs">{col}</code></p>
                                <p className="text-xs text-gray-500">Index name: <code className="font-mono bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded text-xs">{idxName}</code></p>
                            </div>
                        </div>
                    ))}
                </div>

                <p className="text-xs text-gray-400">
                    Cả 2 index cùng config: field <code className="font-mono bg-orange-50 text-orange-600 px-1 rounded">embedding</code> · dimensions <code className="font-mono bg-orange-50 text-orange-600 px-1 rounded">1536</code> · similarity <code className="font-mono bg-orange-50 text-orange-600 px-1 rounded">cosine</code>
                </p>
            </div>

            {/* ── Chatbot Knowledge Files List ── */}
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-admin-primary-500 rounded-full"></div>
                        <h3 className="text-base font-bold text-gray-800">Tài liệu kiến thức đang nạp</h3>
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-admin-primary-50 text-admin-primary-600">
                            {loadingFiles ? '...' : ingestedFiles.length}
                        </span>
                    </div>
                    <button 
                        onClick={fetchIngestedFiles}
                        disabled={loadingFiles}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 hover:text-emerald-500"
                    >
                        <RefreshCw size={16} className={loadingFiles ? 'animate-spin' : ''} />
                    </button>
                </div>

                {loadingFiles && ingestedFiles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                        <Loader2 className="w-8 h-8 animate-spin mb-2" />
                        <p className="text-sm">Đang tải danh sách tài liệu...</p>
                    </div>
                ) : ingestedFiles.length === 0 ? (
                    <div className="text-center py-10 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                        <FileText className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                        <p className="text-sm text-gray-400 uppercase font-semibold">Chưa có tài liệu nào được nạp</p>
                        <p className="text-xs text-gray-400 mt-1">Hãy upload file .docx ở phía trên</p>
                    </div>
                ) : (
                    <div className="overflow-hidden border border-gray-100 rounded-xl">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th className="px-4 py-3 font-semibold text-gray-600">Tên file</th>
                                    <th className="px-4 py-3 font-semibold text-gray-600">Số chunks</th>
                                    <th className="px-4 py-3 font-semibold text-gray-600 text-right">Ngày giờ nạp</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {ingestedFiles.map((f, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-admin-primary-50 flex items-center justify-center shrink-0">
                                                    <FileText className="w-4 h-4 text-admin-primary-500" />
                                                </div>
                                                <span className="font-medium text-gray-800 line-clamp-1">{f.file_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-md text-xs font-bold border border-emerald-100">
                                                {f.chunks_count} chunks
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right text-gray-500 font-mono text-xs">
                                            {formatDate(f.updated_at)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mt-4 flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                    <Database size={16} className="text-blue-500 shrink-0" />
                    <p className="text-xs text-blue-700">
                        Kiến thức được lưu trữ dạng vector tại <strong>MongoDB Atlas</strong> để phục vụ RAG.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ChatbotManagePage;

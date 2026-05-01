import React, { useState, useRef, useEffect } from 'react';
import { AlertCircle, CheckCircle, Camera, Image, MapPin, Wifi, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { useDineIn } from '../../../../../context/DineInContext';

const TableScanner = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [tableData, setTableData] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const [cameraError, setCameraError] = useState(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [connectError, setConnectError] = useState(null);
    const [isTableBlocked, setIsTableBlocked] = useState(false);
    const [simToken, setSimToken] = useState('');
    const [currentCameraId, setCurrentCameraId] = useState(null);
    const fileInputRef = useRef(null);
    const html5QrCodeScannerRef = useRef(null);
    const startTimeoutRef = useRef(null);

    const { connectTable: connectToDineInTable } = useDineIn();

    const startCamera = async () => {
    setCameraError(null);
    setIsScanning(true);

    if (startTimeoutRef.current) clearTimeout(startTimeoutRef.current);

    startTimeoutRef.current = setTimeout(async () => {
        const qrElement = document.getElementById('qr-reader');
        if (!qrElement) return;

        try {
            if (!html5QrCodeScannerRef.current) {
                html5QrCodeScannerRef.current = new Html5Qrcode("qr-reader");
            }

            if (html5QrCodeScannerRef.current.isScanning) {
                return;
            }

            // ==================== CẤU HÌNH CAMERA TỐT NHẤT ====================
            let cameraConfig;

            try {
                const devices = await Html5Qrcode.getCameras();

                // Ưu tiên tìm camera sau rõ ràng
                const backCamera = devices.find(device => 
                    device.label && 
                    (device.label.toLowerCase().includes('back') || 
                     device.label.toLowerCase().includes('rear') ||
                     device.label.toLowerCase().includes('sau'))
                );

                if (backCamera) {
                    cameraConfig = { deviceId: { exact: backCamera.id } };
                    console.log("Đã chọn camera sau theo label:", backCamera.label);
                } 
                else if (devices.length > 0) {
                    // Nếu không có label (thường gặp iOS), thử các cách fallback
                    // Thường camera sau là device đầu tiên hoặc device có độ phân giải cao hơn
                    cameraConfig = { facingMode: "environment" };
                    console.log("Không tìm thấy label, dùng facingMode: environment");
                }
            } catch (e) {
                // Fallback cuối cùng
                cameraConfig = { facingMode: "environment" };
                console.warn("Không lấy được danh sách camera, fallback environment");
            }

            await html5QrCodeScannerRef.current.start(
                cameraConfig,
                {
                    fps: 15,
                    qrbox: { width: 280, height: 280 },   // Thêm qrbox để tập trung tốt hơn
                    aspectRatio: 1.0,
                    videoConstraints: {
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                        facingMode: "environment"
                    }
                },
                (decodedText) => handleQrToken(decodedText),
                (error) => {} // bỏ qua lỗi decode
            );

        } catch (err) {
            console.error('Lỗi khởi động camera:', err);
            setCameraError('Không thể mở camera sau. Vui lòng cho phép truy cập camera và thử lại.');
            setIsScanning(false);
        }
    }, 500); // tăng delay một chút cho an toàn
    };

    const switchCamera = async () => {
        if (!html5QrCodeScannerRef.current) return;
        
        try {
            const devices = await Html5Qrcode.getCameras();
            if (devices.length < 2) return;

            await html5QrCodeScannerRef.current.stop();
            
            const nextCamera = devices.find(d => d.id !== currentCameraId) || devices[0];
            setCurrentCameraId(nextCamera.id);

            await html5QrCodeScannerRef.current.start(
                { deviceId: { exact: nextCamera.id } },
                { fps: 15, qrbox: { width: 280, height: 280 } },
                handleQrToken,
                () => {}
            );
        } catch (e) {
            console.error(e);
        }
    };
    const stopCamera = () => {
        if (startTimeoutRef.current) clearTimeout(startTimeoutRef.current);

        if (html5QrCodeScannerRef.current) {
            try {
                if (html5QrCodeScannerRef.current.isScanning) {
                    html5QrCodeScannerRef.current.stop().then(() => {
                        html5QrCodeScannerRef.current.clear();
                    }).catch(err => {
                        console.error("Failed to stop html5Qrcode. ", err);
                    });
                } else {
                    html5QrCodeScannerRef.current.clear();
                }
            } catch(e) {
                console.error("Error stopping scanner", e);
            }
        }
        setIsScanning(false);
    };

    const handleQrToken = (rawInput) => {
        if (!rawInput || rawInput.trim() === '') {
            setConnectError('Token QR không hợp lệ');
            return;
        }

        const parts = rawInput.trim().split('|');
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
            setConnectError('QR không đúng định dạng {tableId}|{token}. Vui lòng thử lại.');
            return;
        }

        const [parsedTableId, parsedToken] = parts;

        stopCamera();
        setConnectError(null);
        setTableData({
            id: parsedTableId,
            name: parsedTableId.slice(-4),
            areaName: '...',
            qrToken: parsedToken,
            status: null,
        });
        setStep(2);
    };

    const confirmTable = async () => {
        if (!tableData) return;
        setIsConnecting(true);
        setConnectError(null);

        try {
            const result = await connectToDineInTable(tableData.id, tableData.qrToken);

            const updated = {
                ...tableData,
                name: result.tableName || tableData.name,
                areaName: result.areaName || tableData.areaName,
            };
            setTableData(updated);

            setStep(3);
        } catch (err) {
            console.error('Lỗi kết nối bàn:', err);
            if (err.response?.status === 409) {
                const msg = err.response?.data?.message || 'Bàn này hiện không thể kết nối.';
                setConnectError(msg);
                setIsTableBlocked(true);
            } else if (err.response?.status === 404) {
                setConnectError('Bàn không tồn tại.');
            } else if (err.response?.status === 400) {
                setConnectError('Mã QR không hợp lệ hoặc đã hết hạn. Vui lòng liên hệ nhân viên.');
            } else {
                setConnectError('Không thể kết nối đến server. Vui lòng thử lại.');
            }
        } finally {
            setIsConnecting(false);
        }
    };

    const simulateScan = () => {
        handleQrToken(simToken);
    };

    const resetToScan = () => {
        setStep(1);
        setTableData(null);
        setCameraError(null);
        setConnectError(null);
        setIsTableBlocked(false);
        setSimToken('');
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        e.target.value = '';
        setConnectError(null);

        const html5QrCode = new Html5Qrcode('qr-file-reader-hidden');
        try {
            const decodedText = await html5QrCode.scanFile(file, false);
            handleQrToken(decodedText);
        } catch {
            setConnectError(
                'Không tìm thấy mã QR trong ảnh. Hãy chụp ảnh rõ hơn hoặc dùng ảnh chứa mã QR của bàn ăn.'
            );
        }
    };

    useEffect(() => {
        startCamera();
        return () => {
            stopCamera();
        };
    }, []);

    const steps = [
        { number: 1, label: 'Quét mã QR' },
        { number: 2, label: 'Xác nhận bàn' },
        { number: 3, label: 'Hoàn tất' },
    ];

    const guideSteps = [
        {
            number: 1,
            title: 'Quét mã QR',
            desc: 'Hướng camera về phía mã QR được dán tại bàn của bạn.',
        },
        {
            number: 2,
            title: 'Xác nhận bàn',
            desc: 'Hệ thống sẽ tự động nhận diện số bàn và khu vực chỗ ngồi.',
        },
        {
            number: 3,
            title: 'Bắt đầu đặt món',
            desc: 'Xem thực đơn và chọn những món ăn yêu thích của bạn.',
        },
    ];

    const getStepCircleClasses = (s) => {
        const base = 'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300';
        if (step > s.number) return `${base} bg-green-500 shadow-[0_2px_8px_rgba(34,197,94,0.3)]`;
        if (step === s.number) return `${base} bg-white border-2 border-slate-300`;
        return `${base} bg-white border-2 border-slate-200`;
    };

    const getStepLabelClasses = (s) => {
        const base = 'mt-2 text-[13px] text-center';
        if (step > s.number) return `${base} text-green-600 font-medium`;
        if (step === s.number) return `${base} text-slate-700 font-medium`;
        return `${base} text-slate-400 font-normal`;
    };

    const getStepNumberClasses = (s) => {
        if (step === s.number) return 'text-slate-500 font-semibold text-[15px]';
        return 'text-slate-400 font-semibold text-[15px]';
    };

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-['Inter','Segoe_UI',sans-serif]">
            {/* div ẩn cần thiết cho html5-qrcode.scanFile() */}
            <div id="qr-file-reader-hidden" className="hidden" />
            <div className="max-w-[960px] mx-auto">
                {/* Header — dùng font-serif italic giống trang Giỏ Hàng */}
                <h1 className="text-4xl md:text-5xl font-black text-center text-red-600 tracking-tighter italic font-serif mb-8">
                    Quét Mã QR Tại Bàn
                </h1>

                {/* Progress Bar */}
                <div className="mb-10 px-5">
                    <div className="flex items-start justify-center">
                        {steps.map((s, idx) => (
                            <React.Fragment key={s.number}>
                                {/* Step circle */}
                                <div className="flex flex-col items-center min-w-[80px]">
                                    <div className={getStepCircleClasses(s)}>
                                        {step > s.number ? (
                                            <CheckCircle size={22} color="#fff" />
                                        ) : (
                                            <span className={getStepNumberClasses(s)}>
                                                {s.number}
                                            </span>
                                        )}
                                    </div>
                                    <span className={getStepLabelClasses(s)}>
                                        {s.label}
                                    </span>
                                </div>

                                {/* Connector line */}
                                {idx < steps.length - 1 && (
                                    <div className="flex-1 flex items-center pt-[18px] min-w-[60px] max-w-[200px]">
                                        <div
                                            className={`h-[3px] w-full rounded transition-colors duration-500 ${step > s.number ? 'bg-green-500' : 'bg-slate-200'
                                                }`}
                                        />
                                    </div>
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                {/* Main Content - Two Columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                    {/* Left: Camera / Info Area */}
                    <div className="rounded-2xl overflow-hidden bg-black aspect-[4/5] sm:aspect-square md:aspect-[4/3] relative">
                        {step === 1 && (
                            <div className="w-full h-full relative group">
                                {cameraError ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-20">
                                        <AlertCircle size={48} color="#f87171" />
                                        <p className="text-white text-base mt-4 text-center px-4">
                                            {cameraError}
                                        </p>
                                        <button
                                            onClick={startCamera}
                                            className="mt-5 bg-admin-secondary-600 text-white border-none py-3 px-6 rounded-[10px] text-[15px] font-semibold cursor-pointer hover:bg-admin-secondary-700 transition-colors"
                                        >
                                            Thử lại
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {/* Scanner target div */}
                                        <div 
                                            id="qr-reader" 
                                            className="w-full h-full bg-black relative [&_video]:w-full [&_video]:h-full [&_video]:object-cover" 
                                            style={{ border: "none" }}
                                        />

                                        {/* Custom Target Scope Overlay */}
                                        {isScanning && (
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 transition-opacity duration-300">
                                                <style>
                                                {`
                                                    @keyframes scan {
                                                        0% { top: 0; opacity: 0; }
                                                        15% { opacity: 1; }
                                                        85% { opacity: 1; }
                                                        100% { top: 100%; opacity: 0; }
                                                    }
                                                `}
                                                </style>
                                                <div className="relative w-[65%] sm:w-[50%] aspect-square max-w-[280px]">
                                                    {/* Corner brackets */}
                                                    <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-white/60 rounded-tl-xl shadow-sm" />
                                                    <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-white/60 rounded-tr-xl shadow-sm" />
                                                    <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-white/60 rounded-bl-xl shadow-sm" />
                                                    <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-white/60 rounded-br-xl shadow-sm" />
                                                    {/* Animated scanner line effect */}
                                                    <div className="absolute top-0 left-0 w-full h-[2px] bg-red-400 opacity-60 rounded-full" style={{ animation: 'scan 2.5s infinite linear', boxShadow: '0 0 10px 2px rgba(248,113,113,0.5)' }}></div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Focus Tip */}
                                        {isScanning && (
                                            <div className="absolute top-4 left-0 right-0 flex justify-center pointer-events-none z-20 transition-opacity duration-300">
                                                <div className="bg-black/50 text-white/90 text-[13px] py-1.5 px-4 rounded-full backdrop-blur-md font-medium shadow-sm">
                                                    Mẹo: Nếu mờ, hãy đưa máy ra xa một chút (~15cm)
                                                </div>
                                            </div>
                                        )}

                                        {/* Bottom label */}
                                        {isScanning && (
                                            <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/60 text-white py-2 px-4 rounded-lg text-sm backdrop-blur-sm pointer-events-none z-10">
                                                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                                                <span>Đang tìm kiếm mã...</span>
                                            </div>
                                        )}
                                    </>
                                )}

                                {!isScanning && !cameraError && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                                        <Camera size={56} color="#60a5fa" />
                                        <p className="text-white text-lg mt-4 text-center px-6">
                                            Nhấn "Bật camera" để quét mã QR trên bàn
                                        </p>
                                        <button
                                            onClick={startCamera}
                                            className="mt-5 bg-admin-secondary-600 text-white border-none py-3.5 px-8 rounded-xl text-base font-semibold cursor-pointer hover:bg-admin-secondary-700 transition-colors"
                                        >
                                            Bật Camera
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {step === 2 && tableData && (
                            isTableBlocked ? (
                                // ---- UI khi bàn đang bị chiếm ----
                                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 px-6">
                                    <XCircle size={80} color="#ef4444" />
                                    <h2 className="text-2xl font-bold text-slate-800 mt-4 text-center">
                                        Bàn không khả dụng
                                    </h2>
                                    <div className="mt-4 bg-red-100 border border-red-200 rounded-xl px-5 py-4 text-center">
                                        <p className="text-sm text-red-700 leading-relaxed">{connectError}</p>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-4 text-center">
                                        Vui lòng thử quét QR bàn khác hoặc nhờ nhân viên hỗ trợ.
                                    </p>
                                </div>
                            ) : (
                                // ---- UI khi QR hợp lệ, chờ xác nhận ----
                                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50">
                                    <CheckCircle size={80} color="#22c55e" />
                                    <h2 className="text-2xl font-bold text-slate-800 mt-4">
                                        QR hợp lệ!
                                    </h2>
                                    <div className="mt-4 flex flex-col items-center gap-2">
                                        <div className="flex items-center gap-2 text-slate-600">
                                            <MapPin size={18} color="#22c55e" />
                                            <span className="text-lg font-semibold text-green-700">
                                                Bàn {tableData.name}
                                            </span>
                                        </div>
                                        <span className="text-sm text-slate-500">{tableData.areaName}</span>
                                        <span className="text-xs text-slate-400 mt-1">Nhấn "Xác nhận bàn này" để kết nối</span>
                                    </div>
                                </div>
                            )
                        )}

                        {step === 3 && (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50">
                                <div className="text-[56px]">🎉</div>
                                <h2 className="text-[28px] font-bold text-slate-800 mt-4">
                                    Hoàn tất!
                                </h2>
                                <div className="flex items-center gap-2 mt-3">
                                    <Wifi size={18} color="#10b981" />
                                    <p className="text-base text-emerald-700 font-semibold">
                                        Đã kết nối Bàn {tableData?.name}
                                    </p>
                                </div>
                                <p className="text-sm text-slate-500 mt-1">
                                    {tableData?.areaName}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right: Instructions & Controls */}
                    <div className="flex flex-col gap-5">
                        {/* Upload QR button */}
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center justify-center gap-2.5 w-full py-3.5 px-5 border-[1.5px] border-slate-200 rounded-xl bg-white text-slate-700 text-[15px] font-semibold cursor-pointer transition-all hover:bg-slate-50 hover:border-slate-300"
                        >
                            <Image size={20} color="#475569" />
                            <span>Tải ảnh QR từ thư viện</span>
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileUpload}
                        />

                        {/* Error message */}
                        {connectError && !isTableBlocked && (
                            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                                <AlertCircle size={18} color="#dc2626" className="shrink-0 mt-0.5" />
                                <p className="text-sm text-red-700">{connectError}</p>
                            </div>
                        )}

                        {/* Guide Section */}
                        <div>
                            <h3 className="text-[17px] font-bold text-slate-800 mb-5">
                                Hướng dẫn 3 bước:
                            </h3>

                            <div className="flex flex-col gap-5">
                                {guideSteps.map((g) => (
                                    <div key={g.number} className="flex items-start gap-3.5">
                                        <div className="shrink-0 w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center font-bold text-[15px]">
                                            {g.number}
                                        </div>
                                        <div className="flex-1 pt-0.5">
                                            <p className="font-bold text-[15px] text-slate-800 mb-1">
                                                {g.title}
                                            </p>
                                            <p className="text-sm text-slate-500 leading-relaxed">
                                                {g.desc}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        {step === 1 && isScanning && (
                            <div className="flex gap-3 mt-1">
                                <div className="flex-1 bg-green-50 text-green-700 border border-green-200 py-3.5 px-3 rounded-xl text-sm font-semibold flex items-center justify-center pointer-events-none">
                                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse mr-2" />
                                    Hệ thống tự động quét...
                                </div>
                                <button
                                    onClick={switchCamera}
                                    className="px-4 bg-blue-500 text-white border-none py-3.5 rounded-xl text-sm font-semibold cursor-pointer hover:bg-blue-600 transition-colors"
                                    title="Đổi camera"
                                >
                                    🔄 Đổi
                                </button>
                                <button
                                    onClick={() => { stopCamera(); setIsScanning(false); }}
                                    className="px-4 bg-slate-500 text-white border-none py-3.5 rounded-xl text-base font-semibold cursor-pointer hover:bg-slate-600 transition-colors"
                                >
                                    Tắt
                                </button>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="flex gap-3 mt-1">
                                {!isTableBlocked && (
                                    <button
                                        onClick={confirmTable}
                                        disabled={isConnecting}
                                        className="flex-1 bg-green-600 text-white border-none py-3.5 px-5 rounded-xl text-base font-semibold cursor-pointer hover:bg-green-700 transition-colors disabled:opacity-50"
                                    >
                                        {isConnecting ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                Đang kết nối...
                                            </span>
                                        ) : (
                                            'Xác nhận bàn này'
                                        )}
                                    </button>
                                )}
                                <button
                                    onClick={resetToScan}
                                    className="flex-1 bg-slate-500 text-white border-none py-3.5 px-5 rounded-xl text-base font-semibold cursor-pointer hover:bg-slate-600 transition-colors"
                                >
                                    {isTableBlocked ? 'Quét bàn khác' : 'Quét lại'}
                                </button>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="flex flex-col gap-3 mt-1">
                                <button
                                    onClick={() => navigate('/menu')}
                                    className="w-full bg-red-600 text-white border-none py-4 px-5 rounded-xl text-lg font-bold cursor-pointer hover:bg-red-700 transition-colors"
                                >
                                    Bắt đầu đặt món →
                                </button>
                                <button
                                    onClick={() => navigate('/cart')}
                                    className="w-full bg-emerald-50 text-emerald-700 border border-emerald-200 py-3 px-5 rounded-xl text-base font-semibold cursor-pointer hover:bg-emerald-100 transition-colors"
                                >
                                    Xem giỏ hàng →
                                </button>
                            </div>
                        )}

                        {/* Warning */}
                        <div className="flex items-center gap-2.5 pt-2">
                            <AlertCircle size={18} color="#dc2626" />
                            <p className="text-sm text-slate-500 m-0">
                                Gặp sự cố? Hãy liên hệ nhân viên phục vụ tại quầy.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TableScanner;

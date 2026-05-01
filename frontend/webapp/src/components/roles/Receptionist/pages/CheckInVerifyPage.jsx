import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { CheckCircle2, XCircle, Loader2, Fingerprint, Clock, AlertTriangle } from 'lucide-react';
// Import file API của bạn
import { hrAPI } from '../../../../services/hrAPI'; 

/**
 * Trang xác nhận chấm công chuyên biệt.
 * Được thiết kế để tự động kích hoạt khi người dùng quét mã QR và đăng nhập thành công.
 */
const CheckInVerifyPage = () => {
    const { id } = useParams();
    const { getToken, isLoaded: authLoaded } = useAuth();
    const { user, isLoaded: userLoaded } = useUser();
    const navigate = useNavigate();

    const [status, setStatus] = useState('processing'); 
    const [message, setMessage] = useState('Đang khởi tạo phiên chấm công...');
    const [errorDetail, setErrorDetail] = useState('');
    
    // Ref để tránh gọi API nhiều lần (StrictMode hoặc re-render)
    const hasCheckedIn = useRef(false);

    const handleConfirmCheckIn = async () => {
        if (!id) {
            setStatus('error');
            setMessage('Không tìm thấy thông tin ca làm việc.');
            return;
        }

        if (hasCheckedIn.current) return;
        hasCheckedIn.current = true;

        try {
            console.log("Starting auto public check-in for shift:", id);
            setStatus('processing');
            setMessage('Đ đang gửi yêu cầu chấm công tới hệ thống...');

            // Không cần lấy token vì dùng endpoint public
            const result = await hrAPI.schedules.checkInPublic(id);
            console.log("Check-in result:", result);

            setStatus('success');
            // Chào theo user nếu đã đăng nhập, nếu không thì chào chung
            const displayName = (userLoaded && user) ? user.firstName : 'bạn';
            setMessage(`Chào ${displayName}, hệ thống đã ghi nhận giờ chấm công của bạn thành công!`);
            
        } catch (error) {
            console.error("Check-in error full details:", error);
            setStatus('error');
            
            const status_code = error.response?.status;
            const backend_msg = error.response?.data;
            
            // Format message thân thiện cho người dùng
            let mainMsg = 'Lỗi kết nối hoặc hệ thống đang bận.';
            if (status_code === 400) mainMsg = 'Ca làm này không ở trạng thái sẵn sàng chấm công (có thể đã chấm công trước đó).';
            if (status_code === 401) mainMsg = 'Phiên đăng nhập hết hạn hoặc không hợp lệ.';
            if (status_code === 404) mainMsg = 'Không tìm thấy thông tin ca làm việc này trên hệ thống.';
            if (status_code === 403) mainMsg = 'Bạn không có quyền thực hiện chấm công tại đây.';

            setMessage(mainMsg);
            setErrorDetail(`Chi tiết: ${typeof backend_msg === 'string' ? backend_msg : JSON.stringify(backend_msg) || error.message}`);
        }
    };

    // Tự động kích hoạt khi có mã ca làm
    useEffect(() => {
        if (id && status === 'processing' && !hasCheckedIn.current) {
            handleConfirmCheckIn();
        }
    }, [id]);

    // Không chặn render bởi authLoaded để đảm bảo tốc độ quét
    if (!id) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
                <div className="flex flex-col items-center gap-4 text-red-500">
                    <AlertTriangle className="w-12 h-12" />
                    <p className="font-bold">Thiếu mã ca làm việc!</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-['Inter',system-ui,sans-serif]">
            <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl shadow-slate-200/50 overflow-hidden border border-white">
                {/* Visual Header */}
                <div className="bg-gray-900 p-10 text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-admin-primary-500/10 rounded-full -ml-10 -mb-10 blur-xl"></div>
                    
                    <div className="relative z-10">
                        <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/20 shadow-inner">
                            <Fingerprint className="w-10 h-10 text-white" />
                        </div>
                        <h1 className="text-2xl font-black text-white uppercase tracking-wider italic">Certified Flavor</h1>
                        <p className="text-gray-400 text-[10px] font-bold uppercase tracking-[0.3em] mt-2">Attendance System</p>
                    </div>
                </div>

                {/* Content Section */}
                <div className="p-10 text-center">
                    {status === 'processing' && (
                        <div className="py-8 space-y-6">
                            <div className="relative w-24 h-24 mx-auto">
                                <div className="absolute inset-0 border-[6px] border-gray-100 rounded-full"></div>
                                <div className="absolute inset-0 border-[6px] border-admin-primary-600 rounded-full border-t-transparent animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center text-admin-primary-600">
                                    <Clock className="w-10 h-10" />
                                </div>
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-gray-800 mb-2">Đang xử lý điểm danh</h2>
                                <p className="text-sm text-gray-500 leading-relaxed max-w-[200px] mx-auto animate-pulse">{message}</p>
                            </div>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="py-6 space-y-8 animate-in fade-in zoom-in duration-500">
                            <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-500 shadow-sm border border-green-100">
                                <CheckCircle2 className="w-12 h-12" />
                            </div>
                            <div className="space-y-3">
                                <h2 className="text-2xl font-black text-gray-900 tracking-tight">Thành Công!</h2>
                                <p className="text-sm text-gray-600 leading-relaxed font-medium">{message}</p>
                            </div>
                            <div className="pt-4">
                                <button 
                                    onClick={() => navigate('/')} 
                                    className="w-full py-4 bg-gray-900 hover:bg-black text-white rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95"
                                >
                                    Về Trang Chủ
                                </button>
                                <p className="mt-6 text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                                    Mã phiên: #{id?.slice(-8).toUpperCase()}
                                </p>
                            </div>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="py-6 space-y-8 animate-in fade-in zoom-in duration-500">
                            <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500 shadow-sm border border-red-100">
                                <AlertTriangle className="w-12 h-12" />
                            </div>
                            <div className="space-y-3">
                                <h2 className="text-2xl font-black tracking-tight text-red-600 uppercase">Thất Bại</h2>
                                <p className="text-sm text-red-500 leading-relaxed font-bold">{message}</p>
                                {errorDetail && (
                                    <div className="p-3 bg-red-50/50 rounded-xl text-[11px] text-red-400 font-medium break-all mt-2">
                                        {errorDetail}
                                    </div>
                                )}
                            </div>
                            <div className="pt-4 space-y-3">
                                <button 
                                    onClick={() => {
                                        hasCheckedIn.current = false;
                                        handleConfirmCheckIn();
                                    }} 
                                    className="w-full py-4 bg-gray-900 hover:bg-black text-white rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <Clock className="w-4 h-4" /> Thử Lại
                                </button>
                                <button 
                                    onClick={() => navigate('/')} 
                                    className="w-full py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-2xl font-black text-sm uppercase tracking-widest transition-all"
                                >
                                    Quay Lại
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CheckInVerifyPage;
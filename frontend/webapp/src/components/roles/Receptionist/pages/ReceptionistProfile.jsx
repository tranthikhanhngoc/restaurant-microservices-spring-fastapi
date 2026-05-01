import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { X, Camera, Save, MapPin, User, Shield, Mail } from 'lucide-react';
import { useUser, useAuth } from '@clerk/clerk-react';
import { employeesAPI } from '../../../../services/hrAPI'; 
import { toast } from '../../../../utils/toast';

const ReceptionistProfile = ({ isOpen, onClose }) => {
    const { user } = useUser();
    
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
    }, [isOpen]);

    const DEFAULT_AVATAR = "https://placehold.co/150?text=Avatar";

    if (typeof document === 'undefined') return null;

    return ReactDOM.createPortal(
        <div className={`fixed inset-0 z-[9999] overflow-hidden ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}>
            <div 
                className={`absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
                onClick={onClose}
            ></div>

            <div className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                
                {/* Header Panel */}
                <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">Hồ Sơ Của Tôi</h2>
                        <p className="text-xs text-gray-500 mt-1">Thông tin cá nhân từ hệ thống Clerk</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 text-gray-500"><X className="w-5 h-5" /></button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    {/* Avatar Display */}
                    <div className="flex flex-col items-center">
                        <div className="w-28 h-28 rounded-full p-1 border-2 border-admin-primary-100 bg-white shadow-sm">
                            <img 
                                src={user?.imageUrl || DEFAULT_AVATAR} 
                                onError={(e) => { e.target.src = DEFAULT_AVATAR; e.target.onerror = null; }}
                                alt="Avatar" 
                                className="w-full h-full rounded-full object-cover shadow-sm"
                            />
                        </div>
                        <p className="mt-3 text-sm font-medium text-gray-500">{user?.fullName}</p>
                    </div>

                    {/* Read-only Info */}
                    <div className="space-y-4">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Thông tin tài khoản</h3>
                        <div className="space-y-3">
                            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                                <label className="text-[10px] text-gray-500 font-bold uppercase mb-1">Họ tên</label>
                                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                    <User className="w-4 h-4 text-admin-primary-500" /> {user?.fullName}
                                </div>
                            </div>
                            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                                <label className="text-[10px] text-gray-500 font-bold uppercase mb-1">Email</label>
                                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                    <Mail className="w-4 h-4 text-admin-primary-500" /> {user?.primaryEmailAddress?.emailAddress}
                                </div>
                            </div>
                            <div className="bg-admin-primary-50 p-3 rounded-xl border border-admin-primary-100">
                                <label className="text-[10px] text-admin-primary-600 font-bold uppercase mb-1">Vai trò</label>
                                <div className="flex items-center gap-2 text-sm font-bold text-admin-primary-700">
                                    <Shield className="w-4 h-4" /> {user?.publicMetadata?.role || "Nhân viên"}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-700 leading-relaxed italic">
                        Lưu ý: Bạn không thể thay đổi thông tin tại đây. Vui lòng liên hệ Admin nếu cần cập nhật hồ sơ cá nhân.
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end sticky bottom-0">
                    <button onClick={onClose} className="px-6 py-2.5 text-sm font-bold text-white bg-admin-primary-600 hover:bg-admin-primary-700 rounded-lg shadow-md transition-all active:scale-95">
                        Đóng
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ReceptionistProfile;
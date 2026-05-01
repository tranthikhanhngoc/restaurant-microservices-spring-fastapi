// src/components/guards/RoleGuard.jsx
// BẢO MẬT: Component kiểm tra role trước khi cho phép truy cập route
// Ngăn người dùng truy cập giao diện admin/staff bằng cách gõ URL trực tiếp

import React from 'react';
import { useUser } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { Loader2, ShieldX } from 'lucide-react';

const RoleGuard = ({ allowedRoles, children }) => {
    const { user, isLoaded, isSignedIn } = useUser();

    // Chờ Clerk load xong
    if (!isLoaded) {
        return (
            <div className="h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <Loader2 className="animate-spin text-red-500 w-10 h-10 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">Đang xác thực quyền truy cập...</p>
                </div>
            </div>
        );
    }

    // Chưa đăng nhập → chuyển về login
    if (!isSignedIn) {
        return <Navigate to="/login" replace />;
    }

    // Lấy role từ Clerk publicMetadata
    const userRole = (user?.publicMetadata?.role || 'customer').toLowerCase();

    // Kiểm tra role có nằm trong danh sách cho phép không
    if (!allowedRoles.includes(userRole)) {
        return (
            <div className="h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center max-w-md mx-auto px-6">
                    <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <ShieldX className="w-8 h-8 text-red-500" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-800 mb-2">Không có quyền truy cập</h2>
                    <p className="text-gray-500 text-sm mb-6">
                        Tài khoản của bạn (role: <strong>{userRole}</strong>) không được phép truy cập khu vực này.
                    </p>
                    <button
                        onClick={() => window.location.href = '/'}
                        className="px-6 py-2.5 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-colors"
                    >
                        Về trang chủ
                    </button>
                </div>
            </div>
        );
    }

    // Role hợp lệ → render children
    return children;
};

export default RoleGuard;

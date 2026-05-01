// src/components/AuthRedirect.jsx
import React, { useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const AuthRedirect = () => {
  const { isLoaded, isSignedIn, user } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    // 1. Chờ Clerk tải xong thông tin user
    if (!isLoaded) return;

    // 2. Nếu chưa đăng nhập -> Đá về trang Login hoặc Trang chủ
    if (!isSignedIn) {
      navigate('/login'); // Hoặc '/' tùy bạn
      return;
    }

    // 3. Lấy Role từ public_metadata
    const role = user.publicMetadata?.role; 
    
    // Chuẩn hóa role về chữ thường để so sánh cho dễ (tránh Admin vs admin)
    const normalizedRole = role ? role.toLowerCase() : 'customer';

    // 4. Logic điều hướng
    if (normalizedRole === 'receptionist') {
      navigate('/receptionist', { replace: true });
    }
    else if (normalizedRole === 'admin') {
      navigate('/admin', { replace: true });
    }
    else if (normalizedRole === 'chef') {
      navigate('/chef', { replace: true });
    }
    else if (normalizedRole === 'shipper') {
      navigate('/shipper', { replace: true });
    }
    else if (normalizedRole === 'waiter') {
      navigate('/waiter', { replace: true });
    }
    else {
      // Nếu là Khách -> Vào trang chủ mua hàng
      navigate('/', { replace: true });
    }

  }, [isLoaded, isSignedIn, user, navigate]);

  return (
    <div className="h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Loader2 className="animate-spin text-[#FF3F33] w-12 h-12 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-700">Đang xác thực...</h3>
        <p className="text-gray-500 text-sm">Vui lòng đợi trong giây lát</p>
      </div>
    </div>
  );
};

export default AuthRedirect;
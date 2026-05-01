import React from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar/Navbar'; // Đảm bảo đường dẫn import Navbar đúng với dự án của bạn
import Footer from './Footer/Footer'; // Đảm bảo đường dẫn import Footer đúng

const Layout = ({ children }) => {
    const location = useLocation();

    // Danh sách các trang KHÔNG muốn hiện Nav và Footer
    const hiddenPaths = ['/admin', '/receptionist'];

    // Kiểm tra xem đường dẫn hiện tại có nằm trong danh sách ẩn không
    // (Dùng startsWith để chặn cả các trang con ví dụ /admin/settings)
    const shouldHide = hiddenPaths.some(path => location.pathname.startsWith(path));

    return (
        <div className="flex flex-col min-h-screen">
            {/* Chỉ hiện Navbar nếu không phải trang admin/staff */}
            {!shouldHide && <Navbar />}

            <main className="flex-1">
                {children}
            </main>

            {/* Chỉ hiện Footer nếu không phải trang admin/staff */}
            {!shouldHide && <Footer />}
        </div>
    );
};

export default Layout;
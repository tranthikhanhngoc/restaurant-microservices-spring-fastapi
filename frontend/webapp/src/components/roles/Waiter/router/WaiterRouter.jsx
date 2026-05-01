import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import WaiterSidebar from '../components/WaiterSidebar';
import WaiterTopBar from '../components/WaiterTopBar';
import WaiterBottomBar from '../components/WaiterBottomBar';
import DashboardPage from '../pages/DashboardPage';
import TablesPage from '../pages/TablesPage';
import OrdersPage from '../pages/OrdersPage';
import ServedOrdersPage from '../pages/ServedOrdersPage';
import CreateOrderPage from '../pages/CreateOrderPage';
import GlobalNotificationPage from '../../../common/GlobalNotificationPage';
import SchedulePage from '../pages/SchedulePage';
import WaiterReportsPage from '../pages/WaiterReportsPage';

const PageWrapper = ({ children }) => (
    <div className="h-full overflow-auto p-4 md:p-6 pb-24 md:pb-6 custom-scrollbar">
        {children}
    </div>
);

const WaiterRouter = () => {
    return (
        <div className="h-screen bg-gradient-to-br from-admin-primary-100 to-admin-secondary-50 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif] overflow-hidden flex flex-col">
            {/* Sidebar: chỉ hiện trên desktop (md+) */}
            <WaiterSidebar />

            {/* Main Content */}
            <div className="md:ml-64 flex flex-col flex-1 min-h-0 overflow-hidden">
                {/* Header */}
                <WaiterTopBar />

                {/* Page Content */}
                <main className="flex-1 min-h-0 relative">
                    <Routes>
                        <Route index element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="dashboard" element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="tables" element={<PageWrapper><TablesPage /></PageWrapper>} />
                        <Route path="create-order" element={<PageWrapper><CreateOrderPage /></PageWrapper>} />
                        <Route path="orders" element={<PageWrapper><OrdersPage /></PageWrapper>} />
                        <Route path="served-orders" element={<PageWrapper><ServedOrdersPage /></PageWrapper>} />
                        <Route path="notifications" element={<PageWrapper><GlobalNotificationPage /></PageWrapper>} />
                        <Route path="schedule" element={<PageWrapper><SchedulePage /></PageWrapper>} />
                        <Route path="reports" element={<PageWrapper><WaiterReportsPage /></PageWrapper>} />

                        <Route path="*" element={<Navigate to="/waiter" replace />} />
                    </Routes>
                </main>
            </div>

            {/* Bottom bar: chỉ hiện trên mobile (< md) */}
            <WaiterBottomBar />
        </div>
    );
};

export default WaiterRouter;

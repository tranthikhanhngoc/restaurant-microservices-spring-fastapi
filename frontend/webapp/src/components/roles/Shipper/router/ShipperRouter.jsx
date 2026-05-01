import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ShipperSidebar from '../components/ShipperSidebar';
import ShipperTopBar from '../components/ShipperTopBar';
import ShipperBottomBar from '../components/ShipperBottomBar';
import DashboardPage from '../pages/DashboardPage';
import OrdersPage from '../pages/OrdersPage';
import DeliveryPage from '../pages/DeliveryPage';
import HistoryPage from '../pages/HistoryPage';
import GlobalNotificationPage from '../../../common/GlobalNotificationPage';
import SchedulePage from '../pages/SchedulePage';
import ShipperReportsPage from '../pages/ShipperReportsPage';

const PageWrapper = ({ children }) => (
    <div className="h-full overflow-auto p-4 md:p-6 pb-24 md:pb-6 custom-scrollbar">
        {children}
    </div>
);

const ShipperRouter = () => {
    return (
        <div className="h-screen bg-gradient-to-br from-admin-primary-100 to-admin-secondary-50 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif] overflow-hidden flex flex-col">
            {/* Sidebar: chỉ hiện trên desktop (md+) */}
            <SidebarContainer>
              <ShipperSidebar />
            </SidebarContainer>

            {/* Main Content */}
            <div className="md:ml-64 flex flex-col flex-1 min-h-0 overflow-hidden">
                {/* Header */}
                <ShipperTopBar />

                {/* Page Content */}
                <main className="flex-1 min-h-0 relative">
                    <Routes>
                        <Route index element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="dashboard" element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="orders" element={<PageWrapper><OrdersPage /></PageWrapper>} />
                        <Route path="delivery" element={<PageWrapper><DeliveryPage /></PageWrapper>} />
                        <Route path="history" element={<PageWrapper><HistoryPage /></PageWrapper>} />
                        <Route path="notifications" element={<PageWrapper><GlobalNotificationPage /></PageWrapper>} />
                        <Route path="schedule" element={<PageWrapper><SchedulePage /></PageWrapper>} />
                        <Route path="reports" element={<PageWrapper><ShipperReportsPage /></PageWrapper>} />

                        <Route path="*" element={<Navigate to="/shipper" replace />} />
                    </Routes>
                </main>
            </div>

            {/* BottomBar: chỉ hiện trên mobile (< md) */}
            <ShipperBottomBar />
        </div>
    );
};

// Simple container to hide/show sidebar based on screen size (standard behavior)
const SidebarContainer = ({ children }) => (
    <div className="hidden md:block">
        {children}
    </div>
);

export default ShipperRouter;

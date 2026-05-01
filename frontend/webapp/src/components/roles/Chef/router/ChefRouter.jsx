import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ChefSidebar from '../components/ChefSidebar';
import ChefTopBar from '../components/ChefTopBar';
import DashboardPage from '../pages/DashboardPage';
import PendingOrderPage from '../pages/PendingOrderPage';
import ProcessingOrderPage from '../pages/ProcessingOrderPage';
import OrderHistoryPage from '../pages/OrderHistoryPage';
import GlobalNotificationPage from '../../../common/GlobalNotificationPage';
import SchedulePage from '../pages/SchedulePage';
import ChefReportsPage from '../pages/ChefReportsPage';

const PageWrapper = ({ children }) => (
    <div className="h-full overflow-auto p-4 md:p-6 custom-scrollbar">
        {children}
    </div>
);

const ChefRouter = () => {
    return (
        <div className="h-screen bg-gradient-to-br from-admin-primary-100 to-admin-secondary-50 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif] overflow-hidden flex flex-col">
            {/* Sidebar */}
            <ChefSidebar />

            {/* Main Content */}
            <div className="ml-64 flex flex-col flex-1 min-h-0 overflow-hidden">
                {/* Header */}
                <ChefTopBar />

                {/* Page Content */}
                <main className="flex-1 min-h-0 relative">
                    <Routes>
                        <Route index element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="dashboard" element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="pending-orders" element={<PageWrapper><PendingOrderPage /></PageWrapper>} />
                        <Route path="processing" element={<PageWrapper><ProcessingOrderPage /></PageWrapper>} />
                        <Route path="history" element={<PageWrapper><OrderHistoryPage /></PageWrapper>} />
                        <Route path="notifications" element={<PageWrapper><GlobalNotificationPage /></PageWrapper>} />
                        <Route path="schedule" element={<PageWrapper><SchedulePage /></PageWrapper>} />
                        <Route path="reports" element={<PageWrapper><ChefReportsPage /></PageWrapper>} />

                        <Route path="*" element={<Navigate to="/chef" replace />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
};

export default ChefRouter;

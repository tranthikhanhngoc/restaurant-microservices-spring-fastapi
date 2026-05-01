import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import ReceptionistBottomBar from '../components/layout/ReceptionistBottomBar';
import DashboardPage from '../pages/DashboardPage';
import MessagesPage from '../pages/MessagesPage';
import ReservationsPage from '../pages/ReservationsPage';
import TableMapPage from '../pages/TableMapPage';
import OrderItemsPage from '../pages/OrderItemsPage';
import OrderWebsitePage from '../pages/OrderWebsitePage';
import TakeawayOrderPage from '../pages/TakeawayOrderPage';
import PaymentHistoryPage from '../pages/PaymentHistoryPage';
import SchedulePage from '../pages/SchedulePage';
import ReceptionistReportsPage from '../pages/ReceptionistReportsPage';
import GlobalNotificationPage from '../../../common/GlobalNotificationPage';

// Helper component to add standard padding and scroll for regular pages
const PageWrapper = ({ children }) => (
    <div className="h-full overflow-auto p-4 md:p-6 pb-24 md:pb-6 custom-scrollbar">
        {children}
    </div>
);

const ReceptionistRouter = () => {
    return (
        <div className="h-screen flex flex-col bg-gradient-to-br from-admin-primary-100 to-admin-secondary-50 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif] overflow-hidden">
            {/* Sidebar: chỉ hiện trên desktop (md+) */}
            <Sidebar />

            {/* Main Content */}
            <div className="md:ml-64 flex flex-col flex-1 min-h-0 overflow-hidden">
                {/* Header */}
                <Header />

                {/* Page Content */}
                <main className="flex-1 min-h-0 relative">
                    <Routes>
                        <Route index element={<PageWrapper><DashboardPage /></PageWrapper>} />
                        <Route path="messages" element={<MessagesPage />} />
                        <Route path="reservations" element={<PageWrapper><ReservationsPage /></PageWrapper>} />
                        <Route path="tablemap" element={<PageWrapper><TableMapPage /></PageWrapper>} />
                        <Route path="serving/order-items" element={<PageWrapper><OrderItemsPage /></PageWrapper>} />
                        <Route path="serving/order-website" element={<PageWrapper><OrderWebsitePage /></PageWrapper>} />
                        <Route path="serving/takeaway" element={<PageWrapper><TakeawayOrderPage /></PageWrapper>} />
                        <Route path="serving/payment-history" element={<PageWrapper><PaymentHistoryPage /></PageWrapper>} />
                        <Route path="notifications" element={<PageWrapper><GlobalNotificationPage /></PageWrapper>} />
                        <Route path="schedule" element={<PageWrapper><SchedulePage /></PageWrapper>} />
                        <Route path="reports" element={<PageWrapper><ReceptionistReportsPage /></PageWrapper>} />
                        <Route path="*" element={<Navigate to="/receptionist" replace />} />
                    </Routes>
                </main>
            </div>

            {/* BottomBar: chỉ hiện trên mobile (< md) */}
            <ReceptionistBottomBar />
        </div>
    );
};

export default ReceptionistRouter;

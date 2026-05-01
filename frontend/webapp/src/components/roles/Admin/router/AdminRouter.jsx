import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import DashboardPage from '../pages/DashboardPage';
import TableManagementPage from '../pages/TableManagementPage';
import AddTablePage from '../pages/AddTablePage';
import EditTablePage from '../pages/EditTablePage';
import AddTableTypePage from '../pages/AddTableTypePage';
import EditTableTypePage from '../pages/EditTableTypePage';
import AreaManagementPage from '../pages/AreaManagementPage';
import EditAreaPage from '../pages/EditAreaPage';
import StaffManagementPage from '../pages/StaffManagementPage';
import ReportsPage from '../pages/ReportsPage';
import SettingsPage from '../pages/SettingsPage';
import AddStaffPage from '../pages/AddStaffPage';
import ListStaffPage from '../pages/ListStaffPage';
import AddMenuPage from '../pages/AddMenuPage';
import MenuDashboardPage from '../pages/MenuDashboardPage';
import ListMenuPage from '../pages/ListMenuPage';
import AddSchedulePage from '../pages/AddSchedulePage';
import SliderManagePage from '../pages/SliderManagePage';
import NewsManagePage from '../pages/NewsManagePage';
import ChatbotManagePage from '../pages/ChatbotManagePage';
import ReviewManagementPage from '../pages/ReviewManagementPage';
import PayrollPage from '../pages/PayrollPage';
import WalletManagementPage from '../pages/WalletManagementPage';
import GlobalNotificationPage from '../../../common/GlobalNotificationPage';

const AdminRouter = () => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-admin-primary-100 to-admin-secondary-50">
            {/* Sidebar */}
            <Sidebar />

            {/* Main Content */}
            <div className="ml-64">
                {/* Header */}
                <Header />

                {/* Page Content */}
                <main className="p-6">
                    <Routes>
                        <Route index element={<DashboardPage />} />
                        <Route path="tables/add" element={<AddTablePage />} />
                        <Route path="tables/edit/:tableId" element={<EditTablePage />} />
                        <Route path="tables/types/add" element={<AddTableTypePage />} />
                        <Route path="tables/types/edit/:typeId" element={<EditTableTypePage />} />
                        <Route path="tables" element={<TableManagementPage />} />
                        <Route path="areas" element={<AreaManagementPage />} />
                        <Route path="areas/edit/:areaId" element={<EditAreaPage />} />
                        <Route path="staff" element={<StaffManagementPage />} />
                        <Route path="staff/add" element={<AddStaffPage />} />
                        <Route path="staff/list" element={<ListStaffPage />} />
                        <Route path="staff/schedules" element={<AddSchedulePage />} />
                        <Route path="menu" element={<MenuDashboardPage />} />
                        <Route path="menu/manager" element={<AddMenuPage />} />
                        <Route path="menu/list" element={<ListMenuPage />} />
                        <Route path="slider" element={<SliderManagePage />} />
                        <Route path="news" element={<NewsManagePage />} />
                        <Route path="chatbot" element={<ChatbotManagePage />} />
                        <Route path="reviews" element={<ReviewManagementPage />} />
                        <Route path="reports" element={<ReportsPage />} />
                        <Route path="wallets" element={<WalletManagementPage />} />
                        <Route path="staff/payroll" element={<PayrollPage />} />
                        <Route path="notifications" element={<GlobalNotificationPage />} />

                        <Route path="settings" element={<SettingsPage />} />
                        <Route path="*" element={<Navigate to="/admin" replace />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
};

export default AdminRouter;

import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';

// --- Layout Components (luôn cần - load tĩnh) ---
import Navbar from '../components/layout/Navbar/Navbar';
import Footer from '../components/layout/Footer/Footer';
import FloatingChatButtons from '../components/layout/FloatingChatButtons';
import AuthRedirect from '../components/AuthRedirect';
import AuthPromptFallback from '../components/guards/AuthPromptFallback';
import RoleGuard from '../components/guards/RoleGuard';

// --- Trang công khai nhẹ (load tĩnh) ---
import Home from '../pages/Home';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';

// ─── Lazy load: Role-based Routers ───────────────────────────────────────────
const Admin        = lazy(() => import('../components/roles/Admin/Admin'));
const Receptionist = lazy(() => import('../components/roles/Receptionist/Receptionist'));
const Chef         = lazy(() => import('../components/roles/Chef/Chef'));
const Waiter       = lazy(() => import('../components/roles/Waiter/Waiter'));
const Shipper      = lazy(() => import('../components/roles/Shipper/Shipper'));

// ─── Lazy load: Trang khách hàng nặng ────────────────────────────────────────
const MenuPage          = lazy(() => import('../pages/MenuPage'));
const ShoppingCart      = lazy(() => import('../pages/ShoppingCart'));
const CheckoutPage      = lazy(() => import('../pages/CheckoutPage'));
const ReservationPage   = lazy(() => import('../pages/ReservationPage'));
const NewsPage          = lazy(() => import('../pages/NewsPage'));
const NewsDetailPage    = lazy(() => import('../pages/NewsDetailPage'));
const UserProfile       = lazy(() => import('../pages/UserProfile'));
const InvoicePage       = lazy(() => import('../pages/InvoicePage'));
const InvoicePrintPage  = lazy(() => import('../pages/InvoicePrintPage'));
const Contact           = lazy(() => import('../pages/Contact'));

// ─── Lazy load: Trang đặt hàng online ────────────────────────────────────────
const CheckOut          = lazy(() => import('../pages/OrderOnline/CheckOut'));
const OrderConfirmation = lazy(() => import('../pages/OrderOnline/OrderConfirmation'));
const OrderSuccessfull  = lazy(() => import('../pages/OrderOnline/OrderSuccessfull'));
const PaymentReturnPage = lazy(() => import('../pages/OrderOnline/PaymentReturnPage'));

// ─── Lazy load: Misc ──────────────────────────────────────────────────────────
const Payment           = lazy(() => import('../components/shop/payment/Payment'));
const CheckInVerifyPage = lazy(() => import('../components/roles/Receptionist/pages/CheckInVerifyPage'));
const TableScanner      = lazy(() => import('../components/roles/Admin/components/tables/TableScanner'));
const WalletTestPage    = lazy(() => import('../pages/WalletTestPage'));

// Loading spinner chung
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="flex flex-col items-center gap-3">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-orange-500 border-t-transparent" />
      <p className="text-sm text-gray-400">Đang tải...</p>
    </div>
  </div>
);

const AppRouter = () => {
  return (
    <Router>
      <FloatingChatButtons />

      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* === Role-based routes === */}
          <Route path="/receptionist/*" element={
            <RoleGuard allowedRoles={['receptionist', 'admin']}>
              <Receptionist />
            </RoleGuard>
          } />

          <Route path="/admin/*" element={
            <RoleGuard allowedRoles={['admin']}>
              <Admin />
            </RoleGuard>
          } />

          <Route path='/chef/*' element={
            <RoleGuard allowedRoles={['chef', 'admin']}>
              <Chef />
            </RoleGuard>
          } />

          <Route path='/shipper/*' element={
            <RoleGuard allowedRoles={['shipper', 'admin']}>
              <Shipper />
            </RoleGuard>
          } />

          <Route path="/waiter/*" element={
            <RoleGuard allowedRoles={['waiter', 'admin']}>
              <Waiter />
            </RoleGuard>
          } />

          {/* Misc */}
          <Route path="/payment/*"     element={<Payment />} />
          <Route path="/scan-table"    element={<TableScanner />} />
          <Route path="/test-vi"       element={<WalletTestPage />} />
          <Route path="/invoice-print" element={<InvoicePrintPage />} />

          <Route path="/verify-checkin/:id" element={<CheckInVerifyPage />} />

          <Route path="/auth-callback" element={<AuthRedirect />} />

          {/* Layout công khai (Navbar + Footer) */}
          <Route path="*" element={
            <>
              <Navbar />
              <Routes>
                <Route path="/"         element={<Home />} />
                <Route path="/about"    element={<Home />} />
                <Route path="/menu/*"   element={<MenuPage />} />
                <Route path="/news"     element={<NewsPage />} />
                <Route path="/news/:id" element={<NewsDetailPage />} />
                <Route path="/contact"  element={<Contact />} />

                <Route path="/cart" element={
                  <><SignedIn><ShoppingCart /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/reservation" element={
                  <><SignedIn><ReservationPage /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/checkout" element={
                  <><SignedIn><CheckoutPage /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/order/checkout" element={
                  <><SignedIn><CheckOut /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/order/confirmation/:orderId" element={
                  <><SignedIn><OrderConfirmation /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/order/success/:orderId" element={
                  <><SignedIn><OrderSuccessfull /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/payment-return" element={<PaymentReturnPage />} />
                <Route path="/login/*"    element={<LoginPage />} />
                <Route path="/register/*" element={<RegisterPage />} />
                <Route path="/profile" element={
                  <><SignedIn><UserProfile /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />
                <Route path="/invoice" element={
                  <><SignedIn><InvoicePage /></SignedIn><SignedOut><AuthPromptFallback /></SignedOut></>
                } />

                <Route path="*" element={
                  <div className="min-h-screen flex items-center justify-center bg-gray-50">
                    <div className="text-center px-4">
                      <h1 className="text-6xl md:text-8xl font-bold text-gray-800 mb-4">404</h1>
                      <p className="text-xl md:text-2xl text-gray-600 mb-8">Trang không tồn tại</p>
                      <a href="/" className="inline-block px-8 py-3 bg-fuchsia-600 text-white font-medium rounded-xl hover:bg-fuchsia-700 transition-colors">
                        Quay về trang chủ
                      </a>
                    </div>
                  </div>
                } />
              </Routes>
              <Footer />
            </>
          } />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default AppRouter;
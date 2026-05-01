// src/hooks/useRoleBasedHome.js

export const getRoleBasedHome = (isSignedIn, user) => {
  // 1. Nếu chưa đăng nhập -> Về trang chủ khách hàng
  if (!isSignedIn) {
    return "/";
  }

  // 2. Lấy role
  const role = user?.publicMetadata?.role?.toLowerCase();

  // 3. Logic điều hướng trang chủ dựa trên role
  if (role === 'admin') return "/admin";
  if (role === 'receptionist') return "/receptionist";
  if (role === 'chef') return "/chef";
  if (role === 'shipper') return "/shipper";
  if (role === 'waiter') return "/waiter";
  if (role === 'staff') return "/staff";

  // 4. Các trường hợp còn lại -> Về trang chủ khách hàng
  return "/";
};
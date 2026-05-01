import React, { createContext, useContext, useEffect } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const { user, isLoaded, isSignedIn } = useUser();
    const { signOut, openSignIn, openSignUp } = useClerk();

    // Effect: Đồng bộ thông tin user từ Clerk sang localStorage để các service API cũ (như paymentAPI, orderAPI) có thể sử dụng
    useEffect(() => {
        if (isLoaded) {
            if (isSignedIn && user) {
                const role = user.publicMetadata?.role;
                const normalizedRole = role ? role.toLowerCase() : 'customer';
                
                const userDataToStore = {
                    userId: user.id,
                    email: user.primaryEmailAddress?.emailAddress || '',
                    role: normalizedRole.toUpperCase(), // Gộp thành dạng viết hoa như API mong muốn
                    name: user.fullName || '',
                };
                localStorage.setItem('user', JSON.stringify(userDataToStore));
            } else {
                localStorage.removeItem('user');
                localStorage.removeItem('token'); // Đảm bảo clear token cũ nếu có
            }
        }
    }, [isLoaded, isSignedIn, user]);

    // Mapping dữ liệu từ Clerk sang format mà app cũ có thể hiểu được (nếu cần)
    const value = {
        user: user, // Object user của Clerk
        loading: !isLoaded,
        isAuthenticated: isSignedIn,
        
        // Các hàm tiện ích
        logout: () => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            return signOut();
        },
        login: () => openSignIn(), // Mở modal hoặc chuyển trang
        register: () => openSignUp(),
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;
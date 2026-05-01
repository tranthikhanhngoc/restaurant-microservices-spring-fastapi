import React from 'react';
import { ClerkProvider } from '@clerk/clerk-react';
import { viVN } from '@clerk/localizations';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { DineInProvider } from './context/DineInContext';
import AppRouter from './router/AppRouter.jsx';
import { Toaster } from 'react-hot-toast';

// Lấy Key từ biến môi trường
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error("Missing Publishable Key");
}

function App() {
  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY}
      signInForceRedirectUrl="/auth-callback"
      signUpForceRedirectUrl="/auth-callback"
      localization={viVN}
    >
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <DineInProvider>
              <AppRouter />
              <Toaster position="top-right" />
            </DineInProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}

export default App;

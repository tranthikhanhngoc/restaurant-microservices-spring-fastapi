import React from 'react';
import { Link } from 'react-router-dom';
import { SignUp } from '@clerk/clerk-react';
import { useTheme } from '../context/ThemeContext';
import { dark } from '@clerk/themes';

const colors = {
    red: '#FF3F33',
    darkGreen: '#075B5E',
};

const RegisterPage = () => {
    const { isDark } = useTheme();

    return (
        <div 
            className={`min-h-screen w-full flex items-center justify-center p-4 sm:p-8 transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}
        >
            {/* Main Card Container */}
            <div className={`w-full max-w-6xl flex flex-col md:flex-row rounded-[2rem] overflow-hidden shadow-2xl ${isDark ? 'bg-[#1e2126]' : 'bg-white'}`}>
                
                {/* Left Side: Image & Branding (Hidden on small screens) */}
                <div className="hidden md:flex md:w-1/2 relative flex-col justify-end p-12 overflow-hidden">
                    {/* Background Image with dark overlay */}
                    <div 
                        className="absolute inset-0 z-0 bg-cover bg-center"
                        style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1974&auto=format&fit=crop")' }}
                    >
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1e2126] via-[#1e2126]/80 to-transparent z-10"></div>
                    </div>

                    <div className="relative z-20">
                        {/* Logo / Brand Name */}
                        <div className="mb-8">
                            <Link to="/" className="inline-block hover:opacity-80 transition-opacity">
                                <span style={{ color: colors.red }} className="text-3xl font-serif font-black uppercase tracking-tighter block">
                                    Certified Flavor
                                </span>
                                <span className="text-white text-xs font-bold tracking-[0.4em] uppercase mt-1 block">
                                    Restaurant
                                </span>
                            </Link>
                        </div>

                        <h2 className="text-sm font-bold tracking-widest uppercase text-gray-300 mb-2">Đăng Ký Miễn Phí</h2>
                        <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight mb-6">
                            Khơi dậy đam mê ẩm thực trong <span style={{ color: colors.red }}>BẠN</span>.
                        </h1>
                        <p className="text-gray-300 text-sm mb-8 max-w-sm leading-relaxed">
                            Tạo tài khoản miễn phí để đặt món trực tuyến, đặt bàn dễ dàng và nhận vô vàn ưu đãi độc quyền.
                        </p>
                    </div>
                </div>

                {/* Right Side: Clerk Auth Form */}
                <div className="w-full md:w-1/2 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
                    
                    {/* Mobile Logo (Visible only on small screens) */}
                    <div className="md:hidden text-center mb-8">
                        <Link to="/" className="inline-block hover:opacity-80 transition-opacity">
                            <span style={{ color: colors.red }} className="text-3xl font-serif font-black uppercase tracking-tighter block">
                                Certified Flavor
                            </span>
                            <span style={{ color: colors.darkGreen }} className="text-xs font-bold tracking-[0.4em] uppercase mt-1 block">
                                Restaurant
                            </span>
                        </Link>
                    </div>

                    <div className="w-full max-w-md mx-auto">
                        <SignUp 
                            path="/register"
                            routing="path"
                            signInUrl="/login"
                            appearance={{
                                baseTheme: isDark ? dark : undefined,
                                layout: {
                                    socialButtonsPlacement: "bottom",
                                    logoPlacement: "none",
                                },
                                elements: {
                                    rootBox: "w-full",
                                    cardBox: "w-full shadow-none",
                                    card: "bg-transparent border-none shadow-none p-0", // Remove default Clerk card formatting
                                    headerTitle: `text-3xl md:text-4xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`,
                                    headerSubtitle: `text-base ${isDark ? 'text-gray-400' : 'text-gray-500'}`,
                                    socialButtonsBlockButton: `rounded-xl py-3 border ${isDark ? 'bg-[#2a2d35] border-gray-700 hover:bg-[#343842] text-white' : 'bg-white border-gray-200 hover:bg-gray-50'}`,
                                    formFieldLabel: `font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`,
                                    formFieldInput: `rounded-xl py-3 px-4 outline-none transition-all ${isDark ? 'bg-[#2a2d35] border-transparent text-white focus:border-red-500 focus:ring-1 focus:ring-red-500' : 'bg-gray-50 border-gray-200 text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500'}`,
                                    formButtonPrimary: {
                                        backgroundColor: colors.darkGreen,
                                        color: "white",
                                        borderRadius: "9999px", // Pill shape
                                        fontSize: "1rem",
                                        fontWeight: "600",
                                        padding: "0.8rem 1.5rem",
                                        marginTop: "1rem",
                                        "&:hover": { backgroundColor: "#064e50" }
                                    },
                                    footerActionText: isDark ? 'text-gray-400' : 'text-gray-600',
                                    footerActionLink: {
                                        color: colors.red,
                                        fontWeight: "600",
                                        "&:hover": { color: "#e6392e" }
                                    },
                                    identityPreviewEditButtonIcon: {
                                        color: colors.darkGreen
                                    },
                                    formFieldAction: {
                                        color: colors.red,
                                        "&:hover": { color: "#e6392e" }
                                    }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;
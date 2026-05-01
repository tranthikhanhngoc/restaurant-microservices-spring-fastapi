import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, LogIn, UserPlus } from 'lucide-react';

const AuthPromptFallback = () => {
    const navigate = useNavigate();

    return (
        <div className="py-24 w-full flex items-center justify-center bg-gray-50/50 px-4 min-h-[70vh]">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white p-8 md:p-10 rounded-[2rem] shadow-2xl max-w-md w-full text-center border border-gray-100"
            >
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500 shadow-sm">
                    <Lock size={36} />
                </div>
                <h2 className="text-3xl font-black text-gray-900 mb-3 tracking-tight">Cần đăng nhập</h2>
                <p className="text-gray-500 mb-8 leading-relaxed">
                    Bạn cần đăng nhập để tiến hành đặt bàn hoặc thanh toán giỏ hàng. Vui lòng đăng nhập hoặc tạo tài khoản mới để tiếp tục!
                </p>
                <div className="flex flex-col gap-3">
                    <button 
                        onClick={() => navigate('/login')}
                        className="w-full flex items-center justify-center gap-2 py-4 bg-[#FF3F33] text-white rounded-xl font-bold hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
                    >
                        <LogIn size={20} />
                        Đi đến Đăng Nhập
                    </button>
                    <button 
                        onClick={() => navigate('/register')}
                        className="w-full flex items-center justify-center gap-2 py-4 bg-white text-gray-700 border-2 border-gray-100 rounded-xl font-bold hover:bg-gray-50 hover:border-gray-200 transition-colors"
                    >
                        <UserPlus size={20} />
                        Đăng Ký Tài Khoản Mới
                    </button>
                    <button 
                        onClick={() => navigate(-1)}
                        className="mt-4 text-sm text-gray-400 hover:text-gray-600 font-medium transition-colors"
                    >
                        Quay lại trang trước
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default AuthPromptFallback;

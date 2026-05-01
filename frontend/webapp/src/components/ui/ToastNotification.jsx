import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

// ===================== TOAST CONTEXT =====================
const ToastContext = createContext(null);

let toastId = 0;

// ===================== TOAST PROVIDER =====================
export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 400);
    }, []);

    const addToast = useCallback(({ type = 'info', title, message, duration = 4000 }) => {
        const id = ++toastId;
        setToasts(prev => [...prev, { id, type, title, message, exiting: false }]);
        if (duration > 0) {
            setTimeout(() => removeToast(id), duration);
        }
        return id;
    }, [removeToast]);

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <ToastContainer toasts={toasts} onRemove={removeToast} />
        </ToastContext.Provider>
    );
};

// ===================== HOOK =====================
export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
};

// ===================== TOAST CONFIG =====================
const toastConfig = {
    success: {
        icon: CheckCircle,
        bg: 'bg-white',
        border: 'border-l-4 border-l-emerald-500',
        iconColor: 'text-emerald-500',
        titleColor: 'text-gray-800',
        progressColor: 'bg-emerald-500',
        badge: 'bg-emerald-50 text-emerald-700',
        shadow: 'shadow-emerald-100',
    },
    error: {
        icon: XCircle,
        bg: 'bg-white',
        border: 'border-l-4 border-l-red-500',
        iconColor: 'text-red-500',
        titleColor: 'text-gray-800',
        progressColor: 'bg-red-500',
        badge: 'bg-red-50 text-red-700',
        shadow: 'shadow-red-100',
    },
    warning: {
        icon: AlertTriangle,
        bg: 'bg-white',
        border: 'border-l-4 border-l-amber-500',
        iconColor: 'text-amber-500',
        titleColor: 'text-gray-800',
        progressColor: 'bg-amber-500',
        badge: 'bg-amber-50 text-amber-700',
        shadow: 'shadow-amber-100',
    },
    info: {
        icon: Info,
        bg: 'bg-white',
        border: 'border-l-4 border-l-blue-500',
        iconColor: 'text-blue-500',
        titleColor: 'text-gray-800',
        progressColor: 'bg-blue-500',
        badge: 'bg-blue-50 text-blue-700',
        shadow: 'shadow-blue-100',
    },
};

// ===================== SINGLE TOAST =====================
const Toast = ({ toast, onRemove }) => {
    const cfg = toastConfig[toast.type] || toastConfig.info;
    const Icon = cfg.icon;

    return (
        <div
            className={`
                relative flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg ${cfg.shadow}
                ${cfg.bg} ${cfg.border} w-80 max-w-sm
                transition-all duration-400
                ${toast.exiting
                    ? 'opacity-0 translate-x-8 scale-95'
                    : 'opacity-100 translate-x-0 scale-100'
                }
            `}
            style={{ transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)' }}
        >
            {/* Icon */}
            <div className={`shrink-0 mt-0.5 ${cfg.iconColor}`}>
                <Icon className="w-5 h-5" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                {toast.title && (
                    <p className={`text-sm font-semibold leading-tight ${cfg.titleColor}`}>
                        {toast.title}
                    </p>
                )}
                {toast.message && (
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {toast.message}
                    </p>
                )}
            </div>

            {/* Close */}
            <button
                onClick={() => onRemove(toast.id)}
                className="shrink-0 text-gray-300 hover:text-gray-500 transition-colors mt-0.5"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
};

// ===================== CONTAINER =====================
const ToastContainer = ({ toasts, onRemove }) => {
    if (toasts.length === 0) return null;
    return (
        <div className="fixed top-5 right-5 z-[99999] flex flex-col gap-2.5 pointer-events-none">
            {toasts.map(t => (
                <div key={t.id} className="pointer-events-auto">
                    <Toast toast={t} onRemove={onRemove} />
                </div>
            ))}
        </div>
    );
};

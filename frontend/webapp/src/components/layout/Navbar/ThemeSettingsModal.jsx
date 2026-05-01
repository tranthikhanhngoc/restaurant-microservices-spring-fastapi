import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Settings, RotateCcw, Moon, Clock, Check } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

const ThemeSettingsModal = ({ isOpen, onClose }) => {
    const { isDark, isAutoMode, autoTimeRange, updateThemeSettings } = useTheme();

    // Local state to manage changes before applying
    const [localIsDark, setLocalIsDark] = useState(isDark);
    const [localIsAuto, setLocalIsAuto] = useState(isAutoMode);
    const [localTimeRange, setLocalTimeRange] = useState(autoTimeRange);

    // Sync local state when modal opens
    useEffect(() => {
        if (isOpen) {
            setLocalIsDark(isDark);
            setLocalIsAuto(isAutoMode);
            setLocalTimeRange(autoTimeRange);
        }
    }, [isOpen, isDark, isAutoMode, autoTimeRange]);

    const handleApply = () => {
        updateThemeSettings(localIsDark, localIsAuto, localTimeRange);
        onClose();
    };

    const handleReset = () => {
        setLocalIsDark(false);
        setLocalIsAuto(false);
        setLocalTimeRange({ start: '18:00', end: '06:00' });
    };

    const ToggleSwitch = ({ checked, onChange }) => (
        <button
            onClick={() => onChange(!checked)}
            className={`w-12 h-6 rounded-full transition-colors flex items-center shrink-0 px-1 hover:opacity-90 ${
                checked ? 'bg-red-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
        >
            <motion.div
                layout
                className="w-4 h-4 rounded-full bg-white shadow-sm"
                animate={{
                    x: checked ? 24 : 0,
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
        </button>
    );

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Invisible backdrop to capture outside clicks */}
                    <div className="fixed inset-0 z-[100]" onClick={onClose} />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="absolute right-0 top-full mt-2 w-[320px] max-w-[calc(100vw-32px)] sm:w-[360px] z-[110] bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden origin-top-right"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
                            <div className="flex items-center gap-2 text-gray-800 dark:text-white">
                                <Settings className="text-red-500" size={20} />
                                <h2 className="font-semibold text-lg">Cài đặt giao diện</h2>
                            </div>
                            <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-5 space-y-6">
                            {/* Manual Dark Mode */}
                            <div className="flex items-center justify-between border-b dark:border-gray-700 pb-5">
                                <div>
                                    <div className="flex items-center gap-2 text-gray-800 dark:text-white font-medium mb-1">
                                        <Moon size={20} className="text-gray-500 dark:text-gray-400" />
                                        Chế độ tối
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Ghi đè thủ công</p>
                                </div>
                                <ToggleSwitch checked={localIsDark} onChange={(val) => {
                                    setLocalIsDark(val);
                                    if (val !== isDark) setLocalIsAuto(false); // Disable auto if manually changed
                                }} />
                            </div>

                            {/* Auto Dark Mode */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="flex items-center gap-2 text-gray-800 dark:text-white font-medium mb-1">
                                            <Clock size={20} className="text-gray-500 dark:text-gray-400" />
                                            Chế độ tối tự động
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Tự động chuyển sang chế độ tối theo thời gian</p>
                                    </div>
                                    <ToggleSwitch checked={localIsAuto} onChange={setLocalIsAuto} />
                                </div>

                                {/* Time Range Inputs */}
                                <AnimatePresence>
                                    {localIsAuto && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="flex items-center gap-3 pt-2 pb-1">
                                                <div className="flex-1 relative flex items-center">
                                                    <input
                                                        type="time"
                                                        value={localTimeRange.start}
                                                        onChange={(e) => setLocalTimeRange({ ...localTimeRange, start: e.target.value })}
                                                        className="w-full pl-3 pr-10 py-2.5 bg-white dark:bg-gray-800 border dark:border-gray-600 rounded-xl text-sm text-gray-800 dark:text-white focus:outline-none focus:border-red-500 dark:focus:border-red-500"
                                                    />
                                                </div>
                                                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">đến</span>
                                                <div className="flex-1 relative flex items-center">
                                                    <input
                                                        type="time"
                                                        value={localTimeRange.end}
                                                        onChange={(e) => setLocalTimeRange({ ...localTimeRange, end: e.target.value })}
                                                        className="w-full pl-3 pr-10 py-2.5 bg-white dark:bg-gray-800 border dark:border-gray-600 rounded-xl text-sm text-gray-800 dark:text-white focus:outline-none focus:border-red-500 dark:focus:border-red-500"
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center gap-3 p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                            <button
                                onClick={handleReset}
                                className="flex-1 flex justify-center items-center gap-2 py-2.5 px-4 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-200 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                            >
                                <RotateCcw size={16} /> Đặt lại mặc định
                            </button>
                            <button
                                onClick={handleApply}
                                className="flex-1 flex justify-center items-center gap-2 py-2.5 px-4 bg-red-600 rounded-xl text-white font-semibold text-sm hover:bg-red-700 transition-colors shadow-sm"
                            >
                                <Check size={16} />
                                Áp dụng
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default ThemeSettingsModal;

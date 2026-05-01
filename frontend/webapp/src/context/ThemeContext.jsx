import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

export const ThemeProvider = ({ children }) => {
    const [isDark, setIsDark] = useState(() => {
        // Check localStorage for saved preference
        const saved = localStorage.getItem('theme');
        if (saved) return saved === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    });

    const [isAutoMode, setIsAutoMode] = useState(() => {
        const savedAuto = localStorage.getItem('autoTheme');
        return savedAuto ? savedAuto === 'true' : false;
    });

    const [autoTimeRange, setAutoTimeRange] = useState(() => {
        const savedTime = localStorage.getItem('autoThemeTime');
        return savedTime ? JSON.parse(savedTime) : { start: '18:00', end: '06:00' };
    });

    // Hàm kiểm tra xem giờ hiện tại có nằm trong khung giờ auto hay không
    const checkAutoThemeMatch = useCallback(() => {
        if (!isAutoMode) return false;
        
        const now = new Date();
        const currentHours = now.getHours();
        const currentMinutes = now.getMinutes();
        const currentTime = currentHours * 60 + currentMinutes;

        const parseTime = (timeStr) => {
            const [h, m] = timeStr.split(':').map(Number);
            return h * 60 + m;
        };

        const start = parseTime(autoTimeRange.start);
        const end = parseTime(autoTimeRange.end);

        if (start < end) {
            // VD: 08:00 -> 17:00
            return currentTime >= start && currentTime < end;
        } else {
            // VD: 18:00 -> 06:00 (qua đêm)
            return currentTime >= start || currentTime < end;
        }
    }, [isAutoMode, autoTimeRange]);

    // Interval để tự động cập nhật theme mỗi phút nếu auto mode đang bật
    useEffect(() => {
        if (!isAutoMode) return;
        
        const applyAutoTheme = () => {
            const shouldBeDark = checkAutoThemeMatch();
            if (shouldBeDark !== isDark) {
                setIsDark(shouldBeDark);
            }
        };

        // Chạy ngay lần đầu
        applyAutoTheme();

        // Check mỗi phút
        const interval = setInterval(applyAutoTheme, 60000);
        return () => clearInterval(interval);
    }, [isAutoMode, checkAutoThemeMatch, isDark]);

    useEffect(() => {
        // Update document class and localStorage when theme changes
        if (isDark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [isDark]);

    const toggleTheme = () => {
        setIsDark(!isDark);
        // Tắt auto mode nếu người dùng tự toggle tay
        if (isAutoMode) {
            setIsAutoMode(false);
            localStorage.setItem('autoTheme', 'false');
        }
    };

    const updateThemeSettings = (newIsDark, newIsAuto, newTimeRange) => {
        setIsDark(newIsDark);
        setIsAutoMode(newIsAuto);
        setAutoTimeRange(newTimeRange);
        
        localStorage.setItem('autoTheme', newIsAuto ? 'true' : 'false');
        localStorage.setItem('autoThemeTime', JSON.stringify(newTimeRange));
    };

    return (
        <ThemeContext.Provider value={{ 
            isDark, 
            toggleTheme, 
            isAutoMode, 
            autoTimeRange,
            updateThemeSettings 
        }}>
            {children}
        </ThemeContext.Provider>
    );
};

export default ThemeContext;

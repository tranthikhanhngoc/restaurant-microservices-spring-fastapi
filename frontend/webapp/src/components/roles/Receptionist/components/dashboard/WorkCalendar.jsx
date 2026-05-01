import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { hrAPI } from '../../../../../services/hrAPI';

// Component WorkCalendar - Lịch làm việc cá nhân của nhân viên
// Hiển thị lịch tháng hiện tại, đánh dấu ngày trực ca lấy từ database
const WorkCalendar = () => {
    // Lấy ngày hiện tại
    const today = new Date();
    const [currentMonth, setCurrentMonth] = useState(today.getMonth());
    const [currentYear, setCurrentYear] = useState(today.getFullYear());

    const { getToken } = useAuth();
    const { user } = useUser();

    const [schedules, setSchedules] = useState([]);
    const [loading, setLoading] = useState(false);

    // Fetch data
    useEffect(() => {
        const fetchSchedules = async () => {
            if (!user?.id) return;
            setLoading(true);
            try {
                const token = await getToken();
                localStorage.setItem('token', token);
                // Backend dùng tháng 1-12
                const data = await hrAPI.schedules.getByMonth(currentMonth + 1, currentYear, user.id);
                setSchedules(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Lỗi lấy ca làm: ", err);
            } finally {
                setLoading(false);
            }
        };
        fetchSchedules();
    }, [currentMonth, currentYear, user?.id]);

    // Format dữ liệu theo ngày
    const workDaysMap = {};
    schedules.forEach(schedule => {
        if (!schedule.date) return;
        const sDate = new Date(schedule.date);
        if (sDate.getMonth() === currentMonth && sDate.getFullYear() === currentYear) {
            const day = sDate.getDate();
            if (!workDaysMap[day]) workDaysMap[day] = [];
            workDaysMap[day].push(schedule);
        }
    });

    const daysOfWeek = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

    const getDaysInMonth = (month, year) => {
        return new Date(year, month + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (month, year) => {
        const day = new Date(year, month, 1).getDay();
        return day === 0 ? 6 : day - 1; 
    };

    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    const firstDay = getFirstDayOfMonth(currentMonth, currentYear);
    const prevMonthDays = getDaysInMonth(currentMonth - 1, currentYear);

    const handlePrevMonth = () => {
        if (currentMonth === 0) {
            setCurrentMonth(11);
            setCurrentYear(currentYear - 1);
        } else {
            setCurrentMonth(currentMonth - 1);
        }
    };

    const handleNextMonth = () => {
        if (currentMonth === 11) {
            setCurrentMonth(0);
            setCurrentYear(currentYear + 1);
        } else {
            setCurrentMonth(currentMonth + 1);
        }
    };

    const renderCalendarDays = () => {
        const days = [];

        // 1. Các ngày của tháng trước (mờ, màu xám)
        for (let i = firstDay - 1; i >= 0; i--) {
            days.push(
                <div key={`prev-${i}`} className="h-10 flex items-center justify-center text-gray-300 text-sm">
                    {prevMonthDays - i}
                </div>
            );
        }

        // 2. Các ngày của tháng hiện tại
        for (let day = 1; day <= daysInMonth; day++) {
            const daySchedules = workDaysMap[day];
            const isWorkDay = !!daySchedules && daySchedules.length > 0;

            days.push(
                <div key={day} className="h-10 flex flex-col items-center justify-center relative group">
                    <span 
                        className={`
                            w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium
                            transition-all duration-200 cursor-pointer
                            ${isWorkDay ? 'bg-admin-primary-200 text-gray-800 hover:bg-admin-primary-300' : 'text-gray-700 hover:bg-gray-100'}
                        `}
                    >
                        {day}
                    </span>

                    {/* Hiển thị tooltip thời gian bắt đầu làm việc */}
                    {isWorkDay && (
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col gap-1 bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                            {daySchedules.map((s, idx) => (
                                <span key={idx}>Ca làm: {s.startTime ? s.startTime.substring(0, 5) : '?'} - {s.endTime ? s.endTime.substring(0, 5) : '?'}</span>
                            ))}
                        </div>
                    )}
                </div>
            );
        }

        // 3. Các ngày của tháng sau (mờ, màu xám)
        const remainingDays = 42 - days.length; 
        for (let i = 1; i <= remainingDays; i++) {
            days.push(
                <div key={`next-${i}`} className="h-10 flex items-center justify-center text-gray-300 text-sm">
                    {i}
                </div>
            );
        }

        return days;
    };

    const monthNames = [
        'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
        'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];

    return (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-800 text-lg">Lịch làm việc của tôi</h3>
                    {loading && <Loader2 className="w-4 h-4 animate-spin text-admin-primary-500" />}
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-600 font-medium">
                        {monthNames[currentMonth]}, {currentYear}
                    </span>
                    <div className="flex gap-1">
                        <button
                            onClick={handlePrevMonth}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5 text-gray-500" />
                        </button>
                        <button
                            onClick={handleNextMonth}
                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <ChevronRight className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-7 mb-2">
                {daysOfWeek.map((day) => (
                    <div key={day} className="h-8 flex items-center justify-center text-xs text-gray-400 font-medium">
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {renderCalendarDays()}
            </div>

            <div className="flex flex-wrap items-center gap-6 mt-5 pt-4 border-t border-gray-100 text-sm">
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-admin-primary-200"></span>
                    <span className="text-gray-600">Ca trực dự kiến</span>
                </div>
            </div>
        </div>
    );
};

export default WorkCalendar;
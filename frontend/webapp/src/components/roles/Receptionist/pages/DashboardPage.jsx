import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Import các component con trong dashboard
import StatsSection from '../components/dashboard/StatsSection';
import ChartsSection from '../components/dashboard/ChartsSection';
import WorkCalendar from '../components/dashboard/WorkCalendar';
import AreaCards from '../components/dashboard/AreaCards';

const DashboardPage = () => {
    const location = useLocation();

    useEffect(() => {
        if (location.hash === '#calendar') {
            const el = document.getElementById('calendar');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
    }, [location]);

    return (
        <div className="space-y-6 p-4 md:p-6 lg:p-8">
            {/* Phần 1: 4 chỉ số quan trọng */}
            <StatsSection />

            {/* Phần 2: Biểu đồ phân tích */}
            <ChartsSection />

            {/* Phần 3: Lịch làm việc */}
            <div id="calendar" className="scroll-mt-20">
                <WorkCalendar />
            </div>

            {/* Phần 4: Khu vực bàn - dữ liệu thực, click để mở tablemap */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                <AreaCards />
            </div>
        </div>
    );
};

export default DashboardPage;
import React from 'react';
import { FaCheckCircle, FaClock, FaFire } from 'react-icons/fa';

const StatCard = ({ icon, label, value, unit, iconColor }) => (
  // <div className="flex-1 min-w-[140px] bg-white rounded-2xl shadow-md px-5 sm:px-6 py-5 flex items-center gap-4 hover:shadow-lg transition-shadow duration-200 font-['Be_Vietnam_Pro','Inter',system-ui,sans-serif]">
  //   <div
  //     className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center flex-shrink-0"
  //     style={{
  //       background: `${iconColor}1a`, // opacity ~10%
  //       boxShadow: `0 0 0 1px ${iconColor}33 inset`, // viền nhẹ trong suốt
  //     }}
  //   >
  //     <div style={{ color: iconColor, fontSize: '1.5rem' }}>{icon}</div>
  //   </div>
  //   <div className="flex-1">
  //     <p className="text-xs sm:text-sm text-gray-500 uppercase tracking-wide font-medium">
  //       {label}
  //     </p>
  //     <p className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight mt-0.5">
  //       {value}
  //       {unit && <span className="text-lg sm:text-xl font-normal text-gray-500 ml-1.5">{unit}</span>}
  //     </p>
  //   </div>
  // </div>
  <div className="flex-1 min-w-[140px] bg-white rounded-2xl shadow border border-gray-100/80 px-5 sm:px-6 py-6 flex items-center gap-5 hover:shadow-lg transition-all duration-200">
  <div
    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm"
    style={{ background: `${iconColor}15`, color: iconColor }}
  >
    {React.cloneElement(icon, { className: "text-2xl sm:text-3xl" })}
  </div>
  <div>
    <p className="text-xs sm:text-sm text-gray-500 font-medium tracking-wider uppercase">
      {label}
    </p>
    <p className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-1 leading-none">
      {value}
      {unit && <span className="text-xl font-semibold text-gray-500 ml-2">{unit}</span>}
    </p>
  </div>
</div>
);

const StatsCards = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-6 font-['Be_Vietnam_Pro','Inter',system-ui,sans-serif]">
      <StatCard
        icon={<FaCheckCircle />}
        label="Hoàn thành"
        value={stats?.completed ?? 18}
        unit="đơn"
        iconColor="#e91e63"
      />
      <StatCard
        icon={<FaClock />}
        label="Thời gian TB"
        value={stats?.avgTime ?? 14}
        unit="phút"
        iconColor="#9c27b0"
      />
      <StatCard
        icon={<FaFire />}
        label="Hiệu suất"
        value={stats?.efficiency ?? '92%'}
        unit=""
        iconColor="#ff9800"
      />
    </div>
  );
};

export default StatsCards;
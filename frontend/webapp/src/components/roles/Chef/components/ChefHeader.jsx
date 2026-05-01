import React from 'react';
import { Bell } from 'lucide-react';
import { RiRestaurantLine } from 'react-icons/ri';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { notificationNavigator } from '../../../../utils/notificationNavigator';
import NotificationPanel from '../../../common/NotificationPanel';
import { useNotifications } from '../../../../hooks/useNotifications';

const ChefHeader = ({ chef, onAttendance }) => {
  const { user, isLoaded, isSignedIn } = useUser();
  const navigate = useNavigate();
  const { 
    notifications, 
    unreadCount, 
    notificationOpen, 
    setNotificationOpen, 
    handleMarkAsRead, 
    handleMarkAllAsRead 
  } = useNotifications(user, isSignedIn);

  const handleNotificationClick = (notif) => {
    notificationNavigator(notif, navigate);
    setNotificationOpen(false);
  };
  return (
    <header className="flex items-center justify-between px-5 sm:px-6 py-4 bg-white rounded-2xl shadow-md mb-6 font-['Be_Vietnam_Pro','Inter',system-ui,sans-serif]">
      {/* Left: avatar + info */}
      <div className="flex items-center gap-4">
        <div
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-sm"
          style={{
            background: 'linear-gradient(135deg, #e91e63, #f06292)',
          }}
        >
          <RiRestaurantLine className="text-white text-2xl" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 leading-tight">
            {chef?.name || 'Trần Văn A'}
          </h1>
          <p className="text-sm text-gray-600 flex items-center gap-2 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block flex-shrink-0"></span>
            Bếp trưởng • Ca sáng (08:00 – 16:00)
          </p>
        </div>
      </div>

      {/* Right: bell + attendance */}
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="relative">
          <button 
            onClick={() => setNotificationOpen(!notificationOpen)}
            className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-200 ${
              notificationOpen ? 'bg-red-50 text-red-500' : 'bg-gray-100 hover:bg-gray-200'
            }`}
          >
            <Bell className={`w-5 h-5 ${notificationOpen ? 'text-red-500' : 'text-gray-600'}`} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
            )}
          </button>

          {notificationOpen && (
            <NotificationPanel 
              notifications={notifications}
              unreadCount={unreadCount}
              isDark={false}
              onClose={() => setNotificationOpen(false)}
              onMarkAsRead={handleMarkAsRead}
              onMarkAllAsRead={handleMarkAllAsRead}
              onNavigate={handleNotificationClick}
            />
          )}
        </div>

        <button
          onClick={onAttendance}
          className="flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-white font-medium text-sm sm:text-base shadow-md hover:shadow-lg hover:opacity-95 active:opacity-90 transition-all duration-200"
          style={{
            background: 'linear-gradient(135deg, #e91e63, #f06292)',
          }}
        >
          <RiRestaurantLine className="text-base sm:text-lg" />
          Điểm danh ngay
        </button>
      </div>
    </header>
  );
};

export default ChefHeader;

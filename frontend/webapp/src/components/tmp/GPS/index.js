// --- EXPORT TẤT CẢ COMPONENTS GPS ---
// Dùng để import dễ dàng: import { CustomerMap, DriverTracker } from './GPS'

// Component bản đồ cho khách hàng theo dõi tài xế
export { default as CustomerMap } from './CustomerMap';

// Component cho tài xế gửi vị trí GPS
export { default as DriverTracker } from './DriverTracker';

// Export mặc định object chứa tất cả components
export default {
    CustomerMap: require('./CustomerMap').default,
    DriverTracker: require('./DriverTracker').default
};

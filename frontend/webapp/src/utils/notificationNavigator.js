export const notificationNavigator = (notif, navigate, role = 'CUSTOMER') => {
  if (!notif || !notif.type) return;

  const userRole = (role || 'CUSTOMER').toUpperCase();

  const isPathAllowedForCustomer = (path) => {
    if (!path) return false;
    const staffPrefixes = ['/admin', '/receptionist', '/chef', '/waiter', '/shipper', '/scan-table', '/invoice-print'];
    return !staffPrefixes.some(prefix => path.startsWith(prefix));
  };

  const safeNavigate = (path) => {
    if (userRole === 'CUSTOMER' && !isPathAllowedForCustomer(path)) {
      console.warn(`[Notification] Navigation blocked: Path ${path} is not accessible for CUSTOMER.`);
      return;
    }
    try {
      navigate(path);
    } catch (e) {
      console.error('Notification navigate error', e);
    }
  };

  // Helper flags based on actual role passed
  const isChef = userRole === 'CHEF';
  const isWaiter = userRole === 'WAITER';
  const isShipper = userRole === 'SHIPPER';
  const isReceptionist = userRole === 'RECEPTIONIST' || userRole === 'ADMIN';
  const isCustomer = userRole === 'CUSTOMER';

  const getRoleDefaultPath = () => {
    if (isReceptionist) return '/receptionist';
    if (isChef) return '/chef/pending-orders';
    if (isWaiter) return '/waiter/tables';
    if (isShipper) return '/shipper/orders';
    return '/'; // Default for customers or unknown
  };

  switch (notif.type) {
    case 'RESERVATION_CREATED':
    case 'RESERVATION_CANCELLED':
    case 'RESERVATION_CONFIRMED':
    case 'RESERVATION_COMPLETED':
      // Customer receives notification - navigate to their profile's reservation section
      if (isCustomer || notif.userId) {
        // For RESERVATION_CANCELLED, show only cancelled reservations and auto-filter
        if (notif.type === 'RESERVATION_CANCELLED' && notif.targetId) {
          safeNavigate(`/profile?tab=reservations&reservationId=${encodeURIComponent(notif.targetId)}&status=CANCELLED`);
        } else if (notif.targetId) {
          safeNavigate(`/profile?tab=reservations&reservationId=${encodeURIComponent(notif.targetId)}`);
        } else {
          safeNavigate('/profile?tab=reservations');
        }
      } else {
        // Receptionist/Staff - navigate to reservations management page
        if (notif.targetId) {
          safeNavigate(`/receptionist/reservations?reservationId=${encodeURIComponent(notif.targetId)}`);
        } else {
          safeNavigate('/receptionist/reservations');
        }
      }
      break;

    case 'ORDER_CREATED':
    case 'ORDER_UPDATED':
    case 'ORDER_READY':
    case 'ORDER_CANCELLED':
    case 'READY_FOR_DELIVERY':
    case 'PAYMENT_WAITING':
      if (isReceptionist) {
        safeNavigate('/receptionist/serving/order-website');
      } else if (isChef) {
        if (notif.type === 'ORDER_CREATED') {
          safeNavigate('/chef/pending-orders');
        } else if (notif.type === 'ORDER_READY') {
          safeNavigate('/chef/processing');
        } else {
          safeNavigate('/chef/pending-orders');
        }
      } else if (isWaiter) {
        if (notif.targetId) {
          safeNavigate(`/waiter/orders?orderId=${encodeURIComponent(notif.targetId)}`);
        } else {
          safeNavigate('/waiter/orders');
        }
      } else if (isCustomer && notif.targetId) {
        // Customers might want to see their order history or success page
        safeNavigate(`/order/success/${notif.targetId}`);
      } else {
        safeNavigate(getRoleDefaultPath());
      }
      break;

    case 'NEW_SHIPMENT':
    case 'SHIPPER_ACCEPTED':
    case 'SHIPPER_ARRIVED':
      if (isShipper) {
        safeNavigate('/shipper/orders');
      } else {
        safeNavigate(getRoleDefaultPath());
      }
      break;

    case 'SHIPPER_AT_RESTAURANT':
      if (isReceptionist) {
        safeNavigate('/receptionist/serving/order-website');
      } else {
        safeNavigate(getRoleDefaultPath());
      }
      break;

    case 'SHIFT_ASSIGNED':
    case 'SHIFT_CANCEL_APPROVED':
    case 'CHECKIN_SUCCESS':
      if (isReceptionist) safeNavigate('/receptionist/schedule');
      else if (isChef) safeNavigate('/chef/schedule');
      else if (isWaiter) safeNavigate('/waiter/schedule');
      else if (isShipper) safeNavigate('/shipper/schedule');
      else if (!isCustomer) safeNavigate('/schedule');
      break;

    case 'SHIFT_CANCEL_APPROVAL_REQUEST':
      if (isReceptionist || userRole === 'ADMIN') {
         if (notif.metadata && notif.metadata.date) {
           safeNavigate(`/admin/staff/schedules?date=${notif.metadata.date}`);
         } else {
           safeNavigate('/admin/staff/schedules');
         }
      }
      break;

    case 'REVIEW_CREATED':
      if (userRole === 'ADMIN') {
        if (notif.metadata && notif.metadata.menuItemId) {
          safeNavigate(`/admin/reviews?menuItemId=${notif.metadata.menuItemId}&reviewId=${notif.metadata.reviewId || ''}`);
        } else {
          safeNavigate('/admin/reviews');
        }
      }
      break;

    case 'REVIEW_REPLIED':
      if (notif.metadata && notif.metadata.menuItemId) {
        safeNavigate(`/menu?menuItemId=${notif.metadata.menuItemId}#review-${notif.metadata.reviewId || ''}`);
      } else {
        safeNavigate('/menu');
      }
      break;

    default:
      if (!isCustomer) {
        safeNavigate(getRoleDefaultPath());
      }
      break;
  }
};

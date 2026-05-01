// src/utils/toast.js
import Swal from 'sweetalert2';

const Toast = Swal.mixin({
  toast: true,
  position: 'top-right',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.addEventListener('mouseenter', Swal.stopTimer);
    toast.addEventListener('mouseleave', Swal.resumeTimer);
  },
});

export const toast = {
  success: (message, options = {}) => {
    const config = typeof options === 'string' 
      ? { icon: 'success', title: options || message, text: options ? message : '' }
      : { icon: 'success', title: message, timer: options.autoClose || options.timer || 3000, ...options };
    return Toast.fire(config);
  },

  error: (message, options = {}) => {
    const config = typeof options === 'string' 
      ? { icon: 'error', title: options || message, text: options ? message : '' }
      : { icon: 'error', title: message, timer: options.autoClose || options.timer || 3000, ...options };
    return Toast.fire(config);
  },

  warning: (message, options = {}) => {
    const config = typeof options === 'string' 
      ? { icon: 'warning', title: options || message, text: options ? message : '' }
      : { icon: 'warning', title: message, timer: options.autoClose || options.timer || 3000, ...options };
    return Toast.fire(config);
  },

  info: (message, options = {}) => {
    const config = typeof options === 'string' 
      ? { icon: 'info', title: options || message, text: options ? message : '' }
      : { icon: 'info', title: message, timer: options.autoClose || options.timer || 3000, ...options };
    return Toast.fire(config);
  },
};

/**
 * Hộp thoại xác nhận (thay thế window.confirm)
 * @returns {Promise<boolean>}
 */
export const confirm = async (options = {}) => {
  const result = await Swal.fire({
    icon: 'question',
    title: options.title || 'Xác nhận',
    text: options.text || 'Bạn có chắc chắn không?',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#6b7280',
    confirmButtonText: options.confirmButtonText || options.confirmText || 'Đồng ý',
    cancelButtonText: options.cancelButtonText || options.cancelText || 'Hủy',
    reverseButtons: true,
    ...options,
  });
  return result.isConfirmed;
};

export default toast;

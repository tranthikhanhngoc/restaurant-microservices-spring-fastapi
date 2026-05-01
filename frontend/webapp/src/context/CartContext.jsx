import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { cartAPI } from '../services/orderAPI';
import { toast } from '../utils/toast';

const CartContext = createContext(null);

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

export const CartProvider = ({ children }) => {
    const [items, setItems] = useState([]);
    const [subtotal, setSubtotal] = useState(0);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(false);
    const [cartLoaded, setCartLoaded] = useState(false);

    // ★ SỬA: Dùng Clerk useUser() thay vì localStorage
    const { user, isSignedIn, isLoaded } = useUser();

    // Lấy userId từ Clerk (clerkId)
    const getUserId = useCallback(() => {
        if (!isSignedIn || !user) return null;
        return user.id; // Clerk user ID (clerkId)
    }, [isSignedIn, user]);

    const getUserName = useCallback(() => {
        if (!isSignedIn || !user) return '';
        return user.fullName || user.username || user.primaryEmailAddress?.emailAddress || '';
    }, [isSignedIn, user]);

    // Đồng bộ state từ response backend
    const syncFromResponse = (response) => {
        const data = response?.data || response;
        if (data && data.items) {
            setItems(data.items);
            setSubtotal(data.subtotal || 0);
            setTotalItems(data.totalItems || 0);
        }
    };

    // Load giỏ hàng từ backend
    const loadCart = useCallback(async () => {
        const userId = isSignedIn && user ? user.id : null;
        if (!userId) {
            setCartLoaded(true);
            return;
        }

        try {
            setLoading(true);
            const response = await cartAPI.getCart(userId);
            syncFromResponse(response);
            setCartLoaded(true);
        } catch (error) {
            console.error('Lỗi load giỏ hàng:', error);
            // Nếu lỗi 404 = chưa có giỏ → OK, giữ rỗng
            if (error.response?.status !== 404) {
                console.warn('Cart load failed:', error.message);
            }
            setCartLoaded(true);
        } finally {
            setLoading(false);
        }
    }, [isSignedIn, user]);

    // ★ Load giỏ hàng khi user đăng nhập / thay đổi
    useEffect(() => {
        if (isLoaded) {
            if (isSignedIn && user) {
                loadCart();
            } else {
                // User logged out → reset cart
                setItems([]);
                setSubtotal(0);
                setTotalItems(0);
                setCartLoaded(true);
            }
        }
    }, [isLoaded, isSignedIn, user, loadCart]);

    // Thêm món vào giỏ
    const addItem = async (menuItem) => {
        const userId = getUserId();
        if (!userId) {
            toast.warning('Vui lòng đăng nhập để thêm vào giỏ hàng!');
            return false;
        }

        try {
            setLoading(true);
            const response = await cartAPI.addToCart(userId, {
                menuItemId: menuItem.id || menuItem.menuItemId,
                quantity: menuItem.quantity || 1,
                note: menuItem.note || '',
                userName: getUserName(),
            });
            syncFromResponse(response);
            return true;
        } catch (error) {
            console.error('Lỗi thêm vào giỏ:', error);
            toast.error('Không thể thêm vào giỏ hàng. Vui lòng thử lại!');
            return false;
        } finally {
            setLoading(false);
        }
    };

    // Cập nhật số lượng (optimistic update: cập nhật UI ngay, gọi API sau)
    const updateQuantity = async (menuItemId, quantity) => {
        const userId = getUserId();
        if (!userId) return;

        // Lưu trạng thái cũ để rollback nếu API lỗi
        const prevItems = items;
        const prevSubtotal = subtotal;
        const prevTotalItems = totalItems;

        if (quantity <= 0) {
            // Optimistic: xóa khỏi danh sách ngay
            const filtered = items.filter((i) => i.menuItemId !== menuItemId);
            const newSubtotal = filtered.reduce((s, i) => s + (i.subtotal || i.unitPrice * i.quantity), 0);
            setItems(filtered);
            setSubtotal(newSubtotal);
            setTotalItems(filtered.reduce((s, i) => s + i.quantity, 0));
            try {
                const response = await cartAPI.removeFromCart(userId, menuItemId);
                syncFromResponse(response);
            } catch (error) {
                console.error('Lỗi xóa món:', error);
                // Rollback
                setItems(prevItems);
                setSubtotal(prevSubtotal);
                setTotalItems(prevTotalItems);
            }
        } else {
            // Optimistic: cập nhật số lượng ngay
            const updated = items.map((i) => {
                if (i.menuItemId !== menuItemId) return i;
                return { ...i, quantity, subtotal: i.unitPrice * quantity };
            });
            const newSubtotal = updated.reduce((s, i) => s + (i.subtotal || i.unitPrice * i.quantity), 0);
            setItems(updated);
            setSubtotal(newSubtotal);
            setTotalItems(updated.reduce((s, i) => s + i.quantity, 0));
            try {
                const response = await cartAPI.updateCartItem(userId, menuItemId, quantity);
                syncFromResponse(response);
            } catch (error) {
                console.error('Lỗi cập nhật giỏ:', error);
                // Rollback
                setItems(prevItems);
                setSubtotal(prevSubtotal);
                setTotalItems(prevTotalItems);
            }
        }
    };

    // Xóa món
    const removeItem = async (menuItemId) => {
        const userId = getUserId();
        if (!userId) return;

        try {
            setLoading(true);
            const response = await cartAPI.removeFromCart(userId, menuItemId);
            syncFromResponse(response);
        } catch (error) {
            console.error('Lỗi xóa món:', error);
        } finally {
            setLoading(false);
        }
    };

    // Xóa toàn bộ giỏ
    const clearCart = async () => {
        const userId = getUserId();
        if (!userId) return;

        try {
            setLoading(true);
            await cartAPI.clearCart(userId);
            setItems([]);
            setSubtotal(0);
            setTotalItems(0);
        } catch (error) {
            console.error('Lỗi xóa giỏ:', error);
        } finally {
            setLoading(false);
        }
    };

    const value = {
        items,
        subtotal,
        totalItems,
        loading,
        cartLoaded,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        loadCart,
        getUserId,
        getUserName,
    };

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
};

export default CartContext;


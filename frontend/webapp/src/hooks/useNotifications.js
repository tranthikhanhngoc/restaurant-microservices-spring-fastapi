import { useState, useEffect, useRef } from 'react';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { notificationAPI } from '../services/notificationAPI';

export const useNotifications = (user, isSignedIn) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notificationOpen, setNotificationOpen] = useState(false);
    const stompClientRef = useRef(null);
    
    const userId = user?.id;
    const rawRole = user?.publicMetadata?.role?.toUpperCase() || 'CUSTOMER';
    
    // Normalize roles to match backend expectations (e.g. ADMINISTRATOR -> ADMIN)
    const normalizeRole = (role) => {
        if (role === 'ADMINISTRATOR') return 'ADMIN';
        return role;
    };
    const userRole = normalizeRole(rawRole);

    const roleBasedNotificationRoles = new Set(['ADMIN', 'RECEPTIONIST', 'WAITER', 'CHEF', 'SHIPPER']);
    
    // For authenticated staff, fetch by userId (to get both personal + role-based via WebSocket)
    // For customers, fetch by userId
    const queryParams = { userId, role: userRole };

    const dedupeById = (list) => {
        const seen = new Set();
        return (Array.isArray(list) ? list : []).filter((item) => {
            const key = item?.id;
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    };

    useEffect(() => {
        if (!isSignedIn || !userId) return;
        let isAlive = true;

        // Ensure we only keep one active websocket client.
        if (stompClientRef.current) {
            try {
                stompClientRef.current.disconnect();
            } catch (e) {
                // no-op
            }
            stompClientRef.current = null;
        }

        // 1. Initial Fetch (also dedupes in case backend returns duplicates)
        const fetchInitialData = async () => {
            try {
                const [countData, listData] = await Promise.all([
                    notificationAPI.getUnreadCount(queryParams),
                    notificationAPI.getNotifications(queryParams)
                ]);
                if (!isAlive) return;
                const normalized = dedupeById(listData);
                setNotifications(normalized);
                setUnreadCount(typeof countData === 'number'
                    ? countData
                    : normalized.filter(n => n.status === 'UNREAD').length);
            } catch (err) {
                console.error("Failed to fetch notifications:", err);
            }
        };

        fetchInitialData();
        const socket = new SockJS(`${import.meta.env.VITE_API_BASE_URL}/ws-notifications`);
        const stompClient = Stomp.over(socket);
        stompClient.debug = null; // Disable logging

        stompClient.connect({}, 
            () => {
                if (!isAlive) {
                    try {
                        stompClient.disconnect();
                    } catch (e) {
                        // no-op
                    }
                    return;
                }
                stompClientRef.current = stompClient;

                // Subscribe to user-specific channel
                stompClient.subscribe(`/topic/user/${userId}`, (message) => {
                    try {
                        const newNotif = JSON.parse(message.body);
                        console.debug('[WebSocket] Received notification from /topic/user:', newNotif.id, newNotif.type);
                        handleNewNotification(newNotif);
                    } catch (e) {
                        console.error('[WebSocket] Failed to parse user notification:', e);
                    }
                });

                // Subscribe to role-specific channel
                stompClient.subscribe(`/topic/role/${userRole}`, (message) => {
                    try {
                        const newNotif = JSON.parse(message.body);
                        console.debug('[WebSocket] Received notification from /topic/role:', newNotif.id, newNotif.type);
                        handleNewNotification(newNotif);
                    } catch (e) {
                        console.error('[WebSocket] Failed to parse role notification:', e);
                    }
                });

                // Public topic is useful for anonymous/general pages.
                // For authenticated staff roles, role/user channels are enough and avoid duplicate payloads.
                if (!roleBasedNotificationRoles.has(userRole)) {
                    stompClient.subscribe(`/topic/public`, (message) => {
                        try {
                            const newNotif = JSON.parse(message.body);
                            console.debug('[WebSocket] Received notification from /topic/public:', newNotif.id, newNotif.type);
                            handleNewNotification(newNotif);
                        } catch (e) {
                            console.error('[WebSocket] Failed to parse public notification:', e);
                        }
                    });
                }
                
                console.info('[WebSocket] Connected and subscribed to channels:', { userId, userRole });
            },
            (error) => {
                console.error("WebSocket connection error:", error);
            }
        );

        const handleNewNotification = (notif) => {
            if (!notif?.id) {
                console.warn('Received notification without ID, skipping');
                return;
            }
            
            setNotifications(prev => {
                // Check if this notification already exists
                const isDuplicate = prev.some(n => n?.id === notif.id);
                if (isDuplicate) {
                    console.debug('[Notification] Duplicate detected, skipping:', notif.id);
                    return prev;
                }

                // Prepend new notification and limit to 50 items
                const newList = [notif, ...prev].slice(0, 50);
                
                // Only increment unread count if it's actually a new unread notification
                if (notif.status === 'UNREAD') {
                    setUnreadCount(count => count + 1);
                }
                
                return newList;
            });
        };

        return () => {
            isAlive = false;
            try {
                stompClient.disconnect();
            } catch (e) {
                // no-op
            }
            if (stompClientRef.current === stompClient) {
                stompClientRef.current = null;
            }
        };
    }, [isSignedIn, userId, userRole]);

    const handleMarkAsRead = async (id) => {
        try {
            await notificationAPI.markAsRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: 'READ' } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error("Mark as read failed:", err);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            // Backend currently exposes mark-single endpoint only.
            // Mark all unread notifications sequentially to keep UI/backend consistent.
            const unreadIds = notifications
                .filter(n => n.status === 'UNREAD')
                .map(n => n.id);

            await Promise.all(unreadIds.map(id => notificationAPI.markAsRead(id)));
            setNotifications(prev => prev.map(n => ({ ...n, status: 'READ' })));
            setUnreadCount(0);
        } catch (err) {
            console.error("Mark all as read failed:", err);
        }
    };

    return {
        notifications,
        unreadCount,
        notificationOpen,
        setNotificationOpen,
        handleMarkAsRead,
        handleMarkAllAsRead
    };
};

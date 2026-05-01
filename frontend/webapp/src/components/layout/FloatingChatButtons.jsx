import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, User, Headphones, ChevronDown, ShoppingCart } from 'lucide-react';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import axios from 'axios';
import { authAPI } from '../../services/authAPI';
import { toast } from '../../utils/toast';
import { useUser } from '@clerk/clerk-react';
import chatbotAPI from '../../services/chatbotAPI';
import { orderAPI } from '../../services/orderAPI';

const CHAT_API_BASE = `${import.meta.env.VITE_API_BASE_URL}/api/chatsocket`;

// --- Menu Item Card (hiển thị trong chat khi intent MENU) ---
const MenuItemCard = ({ item, onNavigate }) => (
    <div
        onClick={() => onNavigate(item.id)}
        className="flex items-center gap-2.5 bg-white border border-gray-100 rounded-xl p-2 cursor-pointer hover:shadow-md hover:border-red-200 transition-all group"
    >
        {/* Ảnh món ăn */}
        <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-gray-100">
            {item.image
                ? <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                : <div className="w-full h-full flex items-center justify-center text-xl">🍽️</div>
            }
        </div>
        {/* Thông tin */}
        <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-800 truncate leading-tight">{item.name}</p>
            {item.category && <p className="text-[10px] text-gray-400 mt-0.5">{item.category}</p>}
            <p className="text-xs font-semibold text-red-600 mt-1">
                {item.price ? `${Number(item.price).toLocaleString('vi-VN')}đ` : 'Liên hệ'}
            </p>
        </div>
        {/* Nút xem */}
        <div className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center bg-red-50 group-hover:bg-red-500 transition-colors">
            <ShoppingCart size={13} className="text-red-500 group-hover:text-white transition-colors" />
        </div>
    </div>
);

const FloatingChatButtons = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // Kiểm tra trang admin / receptionist (sẽ ẩn component)
    const path = location.pathname.toLowerCase();
    const shouldHide = path.startsWith('/admin') || path.startsWith('/receptionist');

    // State
    const [showAiChat, setShowAiChat] = useState(false);
    const [showSocketChat, setShowSocketChat] = useState(false);

    // Refs
    const aiChatRef = useRef(null);
    const socketChatRef = useRef(null);
    const aiBtnRef = useRef(null);
    const socketBtnRef = useRef(null);

    // Socket Chat (chat với nhân viên)
    const [messages, setMessages] = useState([]);
    const [messageInput, setMessageInput] = useState('');
    const [stompClient, setStompClient] = useState(null);
    const [connected, setConnected] = useState(false);
    const [conversationId, setConversationId] = useState(null);
    const [pendingMessages, setPendingMessages] = useState([]);
    const [staffTyping, setStaffTyping] = useState(false);
    const staffTypingTimerRef = useRef(null);
    const messagesEndRef = useRef(null);
    const conversationSubRef = useRef(null);
    const stompClientRef = useRef(null);

    // AI Chat
    const [aiMessages, setAiMessages] = useState([
        { id: 'welcome', role: 'ai', text: 'Xin chào! Tôi là trợ lý AI của nhà hàng. Bạn cần hỗ trợ gì hôm nay? 😊' }
    ]);
    const [aiInput, setAiInput] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiHistoryLoaded, setAiHistoryLoaded] = useState(false);
    const [userOrderContext, setUserOrderContext] = useState('');
    const aiMessagesEndRef = useRef(null);

    const { user, isSignedIn } = useUser();
    const currentUser = authAPI.getCurrentUser();

    const userId = (isSignedIn && user)
        ? user.id
        : (currentUser?.userId || currentUser?.id || null);

    const userIdRef = useRef(null);
    useEffect(() => { userIdRef.current = userId; }, [userId]);

    const userName = (isSignedIn && user)
        ? (user.fullName || user.username || user.primaryEmailAddress?.emailAddress || '')
        : (currentUser?.username || currentUser?.fullName || currentUser?.email || '');

    // Click outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (showAiChat &&
                aiChatRef.current && !aiChatRef.current.contains(e.target) &&
                aiBtnRef.current && !aiBtnRef.current.contains(e.target)) {
                setShowAiChat(false);
            }
            if (showSocketChat &&
                socketChatRef.current && !socketChatRef.current.contains(e.target) &&
                socketBtnRef.current && !socketBtnRef.current.contains(e.target)) {
                setShowSocketChat(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showAiChat, showSocketChat]);

    const handleToggleSocketChat = () => {
        if (!userId) {
            toast.warning('Vui lòng đăng nhập để nhắn tin với lễ tân!');
            return;
        }
        setShowSocketChat(prev => !prev);
    };

    // Auto scroll
    useEffect(() => {
        if (showSocketChat) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, showSocketChat]);

    useEffect(() => {
        if (showAiChat) aiMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [aiMessages, showAiChat]);

    // Load AI History & Order Context
    useEffect(() => {
        if (!showAiChat || !userId) return;

        // 1. Load Chat history (once)
        if (!aiHistoryLoaded) {
            const loadAiHistory = async () => {
                try {
                    const data = await chatbotAPI.getHistory(userId);
                    if (data?.messages && data.messages.length > 0) {
                        const historyMsgs = data.messages.map((m, idx) => [
                            {
                                id: `h-user-${idx}`, role: 'user', text: m.question,
                                time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''
                            },
                            {
                                id: `h-ai-${idx}`, role: 'ai', text: m.answer,
                                time: m.createdAt ? new Date(m.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''
                            },
                        ]).flat();
                        setAiMessages(prev => [prev[0], ...historyMsgs]);
                    }
                } catch (err) {
                    console.warn('Không thể load lịch sử AI:', err);
                } finally {
                    setAiHistoryLoaded(true);
                }
            };
            loadAiHistory();
        }

        // 2. Load Order Context (mỗi khi mở chat để cập nhật mới nhất)
        const loadOrderContext = async () => {
            try {
                const [orders, favorites] = await Promise.all([
                    orderAPI.getOrdersByCustomer(userId),
                    orderAPI.getFavoriteItems(userId)
                ]);

                let contextStr = '';
                
                // Format favorites
                if (favorites && favorites.length > 0) {
                    const favList = favorites.slice(0, 3).map(f => `${f.menuItemName} (ăn ${f.orderCount} lần)`).join(', ');
                    contextStr += `Món ăn yêu thích nhất: ${favList}.\n`;
                }

                // Format recent orders
                if (orders && orders.length > 0) {
                    const recent = orders.slice(0, 5).map(o => {
                        const date = new Date(o.createdAt).toLocaleDateString('vi-VN');
                        const dishes = o.items.map(i => i.menuItemName).join(', ');
                        return `- Ngày ${date}: ${dishes}`;
                    }).join('\n');
                    contextStr += `Lịch sử đơn hàng gần đây:\n${recent}`;
                }

                if (contextStr) {
                    setUserOrderContext(contextStr);
                    console.log('Chatbot Order Context Loaded');
                }
            } catch (err) {
                console.warn('Không thể load ngữ cảnh đơn hàng cho chatbot:', err);
            }
        };
        loadOrderContext();

    }, [showAiChat, userId, aiHistoryLoaded]);

    // Send AI Message
    const sendAiMessage = async (e) => {
        e?.preventDefault();
        const question = aiInput.trim();
        if (!question || aiLoading) return;

        setAiInput('');
        const userMsg = { id: Date.now(), role: 'user', text: question };
        setAiMessages(prev => [...prev, userMsg]);
        setAiLoading(true);

        try {
            const data = await chatbotAPI.ask(question, userId, userOrderContext);
            const aiMsg = {
                id: Date.now() + 1,
                role: 'ai',
                text: data.answer,
                // Lưu menu_items nếu backend trả về (intent MENU)
                menuItems: Array.isArray(data.menu_items) && data.menu_items.length > 0
                    ? data.menu_items
                    : null,
            };
            setAiMessages(prev => [...prev, aiMsg]);
        } catch (err) {
            const errMsg = {
                id: Date.now() + 1,
                role: 'ai',
                text: '⚠️ Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại hoặc liên hệ trực tiếp với nhà hàng.'
            };
            setAiMessages(prev => [...prev, errMsg]);
        } finally {
            setAiLoading(false);
        }
    };

    const handleAiKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendAiMessage();
        }
    };

    // Socket Chat functions (giữ nguyên logic)
    const loadMessageHistory = useCallback(async (convId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`${CHAT_API_BASE}/conversations/${convId}/messages`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            const history = (response.data || []).map(msg => ({
                id: msg.id || Date.now(),
                sender: msg.senderId === userId ? 'me' : 'staff',
                text: msg.content,
                time: msg.createdAt
                    ? new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    : ''
            }));
            setMessages(history);
        } catch (error) {
            console.error('Lỗi load lịch sử chat:', error);
        }
    }, [userId]);

    const subscribeToConversation = useCallback((client, convId) => {
        if (conversationSubRef.current) {
            try { conversationSubRef.current.unsubscribe(); } catch (e) { }
        }
        conversationSubRef.current = client.subscribe(`/topic/conversation/${convId}`, (payload) => {
            const message = JSON.parse(payload.body);
            handleReceivedMessage(message);
        });
        loadMessageHistory(convId);
    }, [loadMessageHistory]);

    // WebSocket connection
    useEffect(() => {
        if (showSocketChat && !stompClient) {
            const socket = new SockJS(import.meta.env.VITE_WS_URL);
            const client = Stomp.over(socket);
            client.debug = null;

            client.connect({}, () => {
                setConnected(true);
                setStompClient(client);
                stompClientRef.current = client;

                client.subscribe(`/topic/user/${userId}/conversation`, (payload) => {
                    const conversation = JSON.parse(payload.body);
                    if (conversation?.id) {
                        setConversationId(conversation.id);
                        subscribeToConversation(client, conversation.id);
                    }
                });

                client.send('/app/chat.addUser', {}, JSON.stringify({
                    id: userId,
                    fullName: userName,
                    role: 'CUSTOMER'
                }));

                const token = localStorage.getItem('token');
                axios.get(`${CHAT_API_BASE}/conversations/customer/${userId}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                }).then(res => {
                    if (res.data?.id) {
                        setConversationId(prev => {
                            if (!prev) {
                                subscribeToConversation(client, res.data.id);
                                return res.data.id;
                            }
                            return prev;
                        });
                    }
                }).catch(() => { });
            }, (error) => {
                console.error('Socket connection error:', error);
                setConnected(false);
            });

            return () => {
                if (conversationSubRef.current) conversationSubRef.current.unsubscribe();
                if (client && client.connected) client.disconnect();
                setStompClient(null);
                setConnected(false);
            };
        }
    }, [showSocketChat, userId, userName]);

    const handleReceivedMessage = (message) => {
        const myId = userIdRef.current;
        if (message.senderId !== myId) {
            setStaffTyping(false);
            if (staffTypingTimerRef.current) {
                clearTimeout(staffTypingTimerRef.current);
                staffTypingTimerRef.current = null;
            }
        }
        setMessages(prev => {
            if (message.id && prev.some(m => m.id === message.id)) return prev;
            return [...prev, {
                id: message.id || Date.now(),
                sender: message.senderId === myId ? 'me' : 'staff',
                text: message.content,
                time: message.createdAt
                    ? new Date(message.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    : new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
            }];
        });
    };

    useEffect(() => {
        if (conversationId && stompClientRef.current && pendingMessages.length > 0) {
            pendingMessages.forEach(content => {
                const chatMessage = { senderId: userId, senderRole: 'CUSTOMER', content, messageType: 'TEXT' };
                stompClientRef.current.send(`/app/chat.sendMessage/${conversationId}`, {}, JSON.stringify(chatMessage));
            });
            setPendingMessages([]);
        }
    }, [conversationId, userId]);

    const showStaffTyping = () => {
        setStaffTyping(true);
        if (staffTypingTimerRef.current) clearTimeout(staffTypingTimerRef.current);
        staffTypingTimerRef.current = setTimeout(() => {
            setStaffTyping(false);
            staffTypingTimerRef.current = null;
        }, 6000);
    };

    const sendMessage = (e) => {
        e.preventDefault();
        const content = messageInput.trim();
        if (!content || !connected) return;
        setMessageInput('');

        if (conversationId && stompClientRef.current) {
            const chatMessage = { senderId: userId, senderRole: 'CUSTOMER', content, messageType: 'TEXT' };
            stompClientRef.current.send(`/app/chat.sendMessage/${conversationId}`, {}, JSON.stringify(chatMessage));
            showStaffTyping();
        } else {
            const optimisticMsg = {
                id: `opt-${Date.now()}`, sender: 'me', text: content,
                time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
            };
            setMessages(prev => [...prev, optimisticMsg]);
            setPendingMessages(prev => [...prev, content]);
        }
    };

    const suggestedQuestions = [
        'Menu hôm nay có gì?',
        'Giờ mở cửa nhà hàng?',
        ...(userId ? [
            'Món tôi hay ăn nhất?', 
            'Hôm qua tôi đã ăn gì?', 
            'Bữa gần nhất tôi gọi gì?',
            'Gợi ý món dựa theo sở thích?'
        ] : ['Đặt bàn thế nào?'])
    ];

    if (shouldHide) return null;

    return (
        <>
            {/* Overlay mobile */}
            <AnimatePresence>
                {(showAiChat || showSocketChat) && (
                    <motion.div
                        key="overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-30 sm:hidden"
                        style={{ background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(2px)' }}
                    />
                )}
            </AnimatePresence>

            {/* Floating Buttons - Tone ĐỎ */}
            <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 items-end">
                {/* Nút AI Chat – tone teal (màu "flavor" trong logo) */}
                <motion.button
                    ref={aiBtnRef}
                    onClick={() => setShowAiChat(v => !v)}
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.93 }}
                    title="Trò chuyện với AI"
                    className="relative group w-14 h-14 rounded-full shadow-xl flex items-center justify-center overflow-hidden"
                    style={{
                        background: showAiChat
                            ? 'linear-gradient(135deg, #0d9488, #0f766e)'   /* teal-600 → teal-700 */
                            : 'linear-gradient(135deg, #2dd4bf, #14b8a6)',  /* teal-300 → teal-500 */
                        boxShadow: showAiChat
                            ? '0 10px 40px rgba(13,148,136,0.6)'
                            : '0 10px 35px rgba(20,184,166,0.5)',
                    }}
                >
                    <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{ background: 'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.45) 0%, transparent 70%)' }} />
                    <AnimatePresence mode="wait">
                        {showAiChat ? (
                            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                                <X size={22} className="text-white" />
                            </motion.span>
                        ) : (
                            <motion.span key="bot" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                                <Bot size={24} className="text-white" />
                            </motion.span>
                        )}
                    </AnimatePresence>
                    <span className="pointer-events-none absolute right-16 whitespace-nowrap bg-gray-900/90 text-white text-xs px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-md">
                        Chat với AI
                    </span>
                </motion.button>

                {/* Nút Chat Nhân Viên – tone đỏ (màu "CERTIFIED" trong logo) */}
                <motion.button
                    ref={socketBtnRef}
                    onClick={handleToggleSocketChat}
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.93 }}
                    title="Nhắn tin với nhân viên"
                    className="relative group w-14 h-14 rounded-full shadow-xl flex items-center justify-center overflow-hidden"
                    style={{
                        background: showSocketChat
                            ? 'linear-gradient(135deg, #b91c1c, #7f1d1d)'   /* red-700 → red-900 */
                            : 'linear-gradient(135deg, #ef4444, #dc2626)',   /* red-500 → red-600 */
                        boxShadow: showSocketChat
                            ? '0 10px 40px rgba(185,28,28,0.65)'
                            : '0 10px 35px rgba(220,38,38,0.5)',
                    }}
                >
                    <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{ background: 'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.45) 0%, transparent 70%)' }} />
                    <AnimatePresence mode="wait">
                        {showSocketChat ? (
                            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                                <X size={22} className="text-white" />
                            </motion.span>
                        ) : (
                            <motion.span key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                                <Headphones size={22} className="text-white" />
                            </motion.span>
                        )}
                    </AnimatePresence>
                    {!showSocketChat && (
                        <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full shadow" />
                    )}
                    <span className="pointer-events-none absolute right-16 whitespace-nowrap bg-gray-900/90 text-white text-xs px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-md">
                        Nhân viên hỗ trợ
                    </span>
                </motion.button>
            </div>

            {/* Panels Container - on mobile anchored ABOVE the buttons */}
            <div className="fixed bottom-[5.5rem] sm:bottom-6 right-[1.5rem] sm:right-[5.5rem] z-40 flex flex-col sm:flex-row-reverse gap-4 items-end pointer-events-none">
                {/* Pointer events none for container, but auto for children to allow clicking through empty space */}

                {/* Socket Chat Panel - Tone Đỏ */}
                <AnimatePresence>
                    {showSocketChat && (
                        <motion.div
                            ref={socketChatRef}
                            initial={{ opacity: 0, x: 30, scale: 0.95 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 30, scale: 0.95 }}
                            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                            className="pointer-events-auto w-[calc(100vw-3rem)] sm:w-[360px] flex flex-col overflow-hidden"
                            style={{
                                height: 'min(500px, calc(100vh - 9rem))',
                                borderRadius: 20,
                                background: 'rgba(255,255,255,0.95)',
                                backdropFilter: 'blur(20px)',
                                boxShadow: '0 25px 70px rgba(185, 28, 28, 0.25), 0 0 0 1px rgba(255,255,255,0.7)',
                            }}
                        >
                            {/* Header */}
                            <div
                                className="flex items-center justify-between px-4 py-3.5 shrink-0"
                                style={{ background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)' }}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="relative w-10 h-10 shrink-0">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md"
                                            style={{ background: 'rgba(255,255,255,0.25)' }}>
                                            <User size={20} className="text-white" />
                                        </div>
                                        <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-red-300 ${connected ? 'bg-green-400' : 'bg-gray-400'}`} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-sm">Lễ Tân Nhà Hàng</h3>
                                        <p className="text-xs text-red-100 font-medium">
                                            {connected ? '● Đang trực tuyến' : '○ Đang kết nối...'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowSocketChat(false)}
                                    className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/20 transition-colors"
                                >
                                    <ChevronDown size={18} />
                                </button>
                            </div>

                            {/* Messages Area */}
                            <div
                                className="flex-1 overflow-y-auto p-4 space-y-3"
                                style={{ background: 'linear-gradient(180deg, #fff1f1 0%, #fff 100%)' }}
                            >
                                {messages.length === 0 && (
                                    <div className="flex flex-col items-center justify-center h-full text-center gap-3">
                                        <div className="w-16 h-16 rounded-full flex items-center justify-center"
                                            style={{ background: 'linear-gradient(135deg, #fee2e2, #fecaca)' }}>
                                            <Headphones size={32} className="text-red-500" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-gray-700">Hỗ trợ trực tiếp</p>
                                            <p className="text-sm text-gray-500 mt-1">Nhắn tin bên dưới, lễ tân sẽ phản hồi sớm nhất có thể.</p>
                                        </div>
                                    </div>
                                )}

                                {pendingMessages.length > 0 && !conversationId && (
                                    <div className="flex justify-center">
                                        <span className="text-xs text-red-600 italic bg-red-50 border border-red-200 px-4 py-1.5 rounded-full">
                                            ⏳ Đang chờ lễ tân kết nối...
                                        </span>
                                    </div>
                                )}

                                {messages.map(msg => (
                                    <div key={msg.id} className={`flex items-end gap-2 ${msg.sender === 'me' ? 'flex-row-reverse' : ''}`}>
                                        {msg.sender !== 'me' && (
                                            <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center"
                                                style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}>
                                                <User size={13} className="text-white" />
                                            </div>
                                        )}
                                        <div
                                            className={`max-w-[75%] px-3.5 py-2.5 text-sm leading-relaxed rounded-2xl ${msg.sender === 'me'
                                                ? 'text-white rounded-br-sm'
                                                : 'text-gray-800 bg-white rounded-bl-sm shadow-sm border border-gray-100'
                                                }`}
                                            style={msg.sender === 'me' ? { background: 'linear-gradient(135deg, #ef4444, #b91c1c)' } : {}}
                                        >
                                            <p>{msg.text}</p>
                                            <p className={`text-[10px] mt-1 text-right ${msg.sender === 'me' ? 'text-red-200' : 'text-gray-400'}`}>
                                                {msg.time}
                                            </p>
                                        </div>
                                    </div>
                                ))}

                                {/* Removed staff typing indicator as requested */}

                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area */}
                            <form
                                onSubmit={sendMessage}
                                className="p-3 border-t border-gray-100 bg-white rounded-b-[20px]"
                            >
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={messageInput}
                                        onChange={(e) => setMessageInput(e.target.value)}
                                        placeholder="Nhập tin nhắn..."
                                        className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 placeholder:text-gray-400"
                                    />
                                    <motion.button
                                        type="submit"
                                        disabled={!messageInput.trim() || !connected}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-50 transition-all"
                                        style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}
                                    >
                                        <Send size={17} className="text-white" />
                                    </motion.button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* AI Chat Panel - Tone Đỏ */}
                <AnimatePresence>
                    {showAiChat && (
                        <motion.div
                            ref={aiChatRef}
                            initial={{ opacity: 0, x: 30, scale: 0.95 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 30, scale: 0.95 }}
                            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                            className="pointer-events-auto w-[calc(100vw-3rem)] sm:w-[360px] flex flex-col overflow-hidden"
                            style={{
                                height: 'min(520px, calc(100vh - 9rem))',
                                borderRadius: 20,
                                background: 'rgba(255,255,255,0.95)',
                                backdropFilter: 'blur(20px)',
                                boxShadow: '0 25px 70px rgba(185, 28, 28, 0.25), 0 0 0 1px rgba(255,255,255,0.7)',
                            }}
                        >
                            {/* Header AI */}
                            <div
                                className="flex items-center justify-between px-4 py-3.5 shrink-0"
                                style={{ background: 'linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)' }}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="relative w-10 h-10 shrink-0">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md"
                                            style={{ background: 'rgba(255,255,255,0.25)' }}>
                                            <Bot size={20} className="text-white" />
                                        </div>
                                        {aiLoading && (
                                            <span className="absolute inset-0 rounded-full border-2 border-red-300 animate-ping opacity-60" />
                                        )}
                                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-red-400 bg-green-400" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-sm">AI Assistant</h3>
                                        <p className="text-xs text-red-100 font-medium">
                                            {aiLoading ? '✦ Đang suy nghĩ...' : '✦ Luôn sẵn sàng hỗ trợ'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowAiChat(false)}
                                    className="w-8 h-8 flex items-center justify-center rounded-full text-white hover:bg-white/20 transition-colors"
                                >
                                    <ChevronDown size={18} />
                                </button>
                            </div>

                            {/* Messages Area AI */}
                            <div
                                className="flex-1 overflow-y-auto p-4 space-y-3"
                                style={{ background: 'linear-gradient(180deg, #fef2f2 0%, #fff 100%)' }}
                            >
                                {aiMessages.map((msg, idx) => {
                                    // Tìm index của tin nhắn AI cuối cùng có menu_items
                                    const lastMenuMsgIdx = aiMessages.reduceRight((found, m, i) => {
                                        if (found !== -1) return found;
                                        return (m.role === 'ai' && m.menuItems && m.menuItems.length > 0) ? i : -1;
                                    }, -1);
                                    const isLatestMenuMsg = idx === lastMenuMsgIdx;

                                    return (
                                        <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                                            {msg.role === 'ai' && (
                                                <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center mt-auto"
                                                    style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}>
                                                    <Bot size={13} className="text-white" />
                                                </div>
                                            )}
                                            <div className={`${msg.menuItems ? 'max-w-[88%]' : 'max-w-[76%]'} flex flex-col gap-2`}>
                                                {/* Bubble text */}
                                                <div
                                                    className={`px-3.5 py-2.5 text-sm leading-relaxed rounded-2xl ${
                                                        msg.role === 'user'
                                                            ? 'text-white rounded-br-sm'
                                                            : 'text-gray-800 bg-white rounded-bl-sm shadow-sm border border-gray-100'
                                                    }`}
                                                    style={msg.role === 'user' ? { background: 'linear-gradient(135deg, #ef4444, #b91c1c)' } : {}}
                                                >
                                                    <p className="whitespace-pre-wrap">{msg.text}</p>
                                                    {msg.time && (
                                                        <p className={`text-[10px] mt-1 text-right ${msg.role === 'user' ? 'text-red-200' : 'text-gray-400'}`}>
                                                            {msg.time}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Menu item cards — chỉ hiển thị cho tin nhắn AI CÓ menu_items MỚI NHẤT */}
                                                {isLatestMenuMsg && msg.menuItems && msg.menuItems.length > 0 && (
                                                    <div className="flex flex-col gap-1.5">
                                                        <p className="text-[10px] text-gray-400 font-medium pl-1">Nhấn vào món ăn để xem chi tiết:</p>
                                                        {msg.menuItems.map(item => (
                                                            <MenuItemCard
                                                                key={item.id || item.name}
                                                                item={item}
                                                                onNavigate={(id) => {
                                                                    navigate(`/menu?highlight=${id}`);
                                                                    setShowAiChat(false);
                                                                }}
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}


                                {aiLoading && (
                                    <div className="flex items-end gap-2">
                                        <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center"
                                            style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}>
                                            <Bot size={13} className="text-white" />
                                        </div>
                                        <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm border border-gray-100">
                                            <div className="flex gap-1.5 items-center h-4">
                                                {[0, 150, 300].map(delay => (
                                                    <span key={delay} className="w-2 h-2 rounded-full animate-bounce bg-red-500"
                                                        style={{ animationDelay: `${delay}ms` }} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div ref={aiMessagesEndRef} />
                            </div>

                            {/* Suggested Questions */}
                            {aiMessages.length <= 1 && !aiLoading && (
                                <div className="px-3 pb-2 flex gap-1.5 flex-wrap">
                                    {suggestedQuestions.map((q) => (
                                        <button
                                            key={q}
                                            onClick={() => setAiInput(q)}
                                            className="text-xs px-3 py-1.5 rounded-full border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Input AI */}
                            <form
                                onSubmit={sendAiMessage}
                                className="p-3 border-t border-gray-100 bg-white rounded-b-[20px]"
                            >
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={aiInput}
                                        onChange={(e) => setAiInput(e.target.value)}
                                        onKeyDown={handleAiKeyDown}
                                        placeholder="Hỏi tôi bất cứ điều gì..."
                                        disabled={aiLoading}
                                        className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 disabled:opacity-60 placeholder:text-gray-400"
                                    />
                                    <motion.button
                                        type="submit"
                                        disabled={!aiInput.trim() || aiLoading}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-50 transition-all"
                                        style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}
                                    >
                                        <Send size={17} className="text-white" />
                                    </motion.button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </>
    );
};

export default FloatingChatButtons;
import React, { useState, useEffect, useRef, useMemo } from 'react';
import chatAPI from '../../../../services/chatsocketAPI';
import { useUser } from '@clerk/clerk-react';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import {
    Search,
    Send,
    MessageSquare,
    User,
    Clock,
    ChevronRight,
    Inbox,
    Wifi,
    WifiOff,
} from 'lucide-react';

// Component MessagesPage - Trang chat realtime giữa nhân viên lễ tân và khách
const MessagesPage = () => {
    const { user, isLoaded } = useUser();

    const [threads, setThreads] = useState([]);
    const [selectedThread, setSelectedThread] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageInput, setMessageInput] = useState('');
    const [activeTab, setActiveTab] = useState('all');
    const [connected, setConnected] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const typingTimerRef = useRef(null);

    const stompClientRef = useRef(null);
    const messagesEndRef = useRef(null);
    const subscriptionsRef = useRef({});
    const selectedThreadRef = useRef(null);

    const staffId = user?.id || '';
    const staffName = user?.fullName || 'Lễ Tân';

    // Sync ref với state để tránh stale closure trong WebSocket callback
    useEffect(() => {
        selectedThreadRef.current = selectedThread;
    }, [selectedThread]);

    // Auto scroll xuống cuối khi có tin nhắn mới
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Lọc danh sách conversations
    const filteredThreads = useMemo(() => {
        let list = threads || [];
        if (activeTab === 'unread') list = list.filter(t => t.unread > 0);
        if (searchQuery.trim()) {
            list = list.filter(t =>
                (t.customerName || '').toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        return list;
    }, [threads, activeTab, searchQuery]);

    // Stats cho header cards
    const stats = useMemo(() => ({
        total: threads.length,
        unread: threads.filter(t => t.unread > 0).length,
        open: threads.filter(t => t.status === 'OPEN').length,
    }), [threads]);

    // 1. Kết nối WebSocket khi load
    useEffect(() => {
        if (!isLoaded || !staffId) return;

        const connectWebSocket = () => {
            const socket = new SockJS(import.meta.env.VITE_WS_URL);
            const client = Stomp.over(socket);
            client.debug = null;

            client.connect({}, () => {
                setConnected(true);
                stompClientRef.current = client;
                loadAllConversations(client);
                client.send('/app/chat.addUser', {}, JSON.stringify({
                    id: staffId,
                    fullName: staffName,
                    role: 'RECEPTIONIST'
                }));
            }, (err) => {
                console.error('Socket err:', err);
                setConnected(false);
            });
        };

        connectWebSocket();

        return () => {
            Object.values(subscriptionsRef.current).forEach(sub => {
                try { sub.unsubscribe(); } catch (e) { }
            });
            if (stompClientRef.current?.connected) {
                stompClientRef.current.disconnect();
            }
            setConnected(false);
        };
    }, [isLoaded, staffId]);

    // Tải tất cả cuộc trò chuyện
    const loadAllConversations = async (client) => {
        try {
            const res = await chatAPI.conversations.getAll();
            const formattedConvs = (res || []).map(c => chatAPI.transformConversation(c));
            setThreads(formattedConvs);
            formattedConvs.forEach(conv => subscribeToThread(client, conv.id));
        } catch (e) {
            console.error('Lỗi lấy conversations:', e);
        }
    };

    // Subscribe vào một conversation cụ thể
    const subscribeToThread = (client, convId) => {
        if (!client || !client.connected) return;
        if (subscriptionsRef.current[convId]) return;

        const sub = client.subscribe(`/topic/conversation/${convId}`, (payload) => {
            const rawMsg = JSON.parse(payload.body);
            const msg = chatAPI.transformMessage(rawMsg, staffId);
            const currentThread = selectedThreadRef.current;

            if (currentThread && currentThread.id === convId) {
                setMessages(prev => {
                    if (!prev.some(m => m.id === msg.id)) return [...prev, msg];
                    return prev;
                });
            }

            setThreads(prev => prev.map(t => {
                if (t.id !== convId) return t;
                return {
                    ...t,
                    preview: msg.text,
                    time: msg.time,
                    unread: (!currentThread || currentThread.id !== convId) ? (t.unread || 0) + 1 : 0
                };
            }));
        });

        subscriptionsRef.current[convId] = sub;
    };

    // Khi click chọn 1 thread
    useEffect(() => {
        if (!selectedThread) return;
        // Reset unread trên UI ngay lập tức
        setThreads(prev => prev.map(t => t.id === selectedThread.id ? { ...t, unread: 0 } : t));

        const fetchAndMarkRead = async () => {
            try {
                // Load tin nhắn
                const data = await chatAPI.messages.getByConversation(selectedThread.id);
                setMessages((data || []).map(m => chatAPI.transformMessage(m, staffId)));

                // Đánh dấu đã đọc trong DB (chỉ những tin khách gửi, không phải của lễ tân)
                if (staffId && selectedThread.unread > 0) {
                    await chatAPI.messages.markAsRead(selectedThread.id, staffId);
                }
            } catch (e) {
                console.error('Lỗi load tin nhắn hoặc markAsRead', e);
            }
        };
        fetchAndMarkRead();
    }, [selectedThread]);

    // Gửi tin nhắn qua stompClientRef (không qua webSocketManager)
    const sendMessage = () => {
        if (!messageInput.trim() || !connected || !stompClientRef.current || !selectedThread) return;

        stompClientRef.current.send(
            `/app/chat.sendMessage/${selectedThread.id}`,
            {},
            JSON.stringify({
                senderId: staffId,
                senderRole: 'RECEPTIONIST',
                content: messageInput.trim(),
                messageType: 'TEXT'
            })
        );

        setMessageInput('');
        setIsTyping(false);
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };

    // Xử lý khi gõ — hiện ba chấm, tự ẩn sau 1.5s không gõ
    const handleInputChange = (e) => {
        setMessageInput(e.target.value);
        if (!isTyping) setIsTyping(true);
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => setIsTyping(false), 1500);
    };

    const tabs = [
        { id: 'all', label: 'Tất cả' },
        // { id: 'unread', label: 'Chưa đọc' },
    ];

    return (
        <div className="flex flex-col h-full overflow-hidden">

            {/* ── Main Body ── */}
            <div className="flex flex-1 overflow-hidden gap-0">

                {/* ── Left: Thread List ── */}
                <div className="w-96 bg-white border-r-2 border-gray-100 flex flex-col flex-shrink-0">

                    {/* Search + Tabs */}
                    <div className="p-4 border-b border-gray-100 space-y-3">
                        {/* Search */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Tìm khách hàng..."
                                className="w-full pl-9 pr-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-admin-primary-400 transition-colors"
                            />
                        </div>
                        {/* Tabs */}
                        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${activeTab === tab.id
                                        ? 'bg-white text-admin-primary-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                                >
                                    {tab.label}
                                    {tab.id === 'unread' && stats.unread > 0 && (
                                        <span className="ml-1.5 bg-admin-primary-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">
                                            {stats.unread}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Section header */}
                    <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-admin-primary-50 to-admin-primary-50 border-b border-admin-primary-100">
                        <span className="w-1.5 h-5 rounded-full bg-gradient-to-b from-admin-primary-500 to-admin-primary-600 inline-block" />
                        <span className="text-sm font-extrabold text-gray-800">Hội thoại</span>
                        <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-admin-primary-100 text-admin-primary-700 border border-admin-primary-200">
                            {filteredThreads.length}
                        </span>
                    </div>

                    {/* Thread items */}
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
                        {filteredThreads.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
                                <div className="w-12 h-12 bg-admin-primary-50 rounded-2xl flex items-center justify-center mb-3">
                                    <MessageSquare className="w-6 h-6 text-admin-primary-300" />
                                </div>
                                <p className="font-medium text-gray-500">Không có hội thoại nào</p>
                            </div>
                        ) : (
                            filteredThreads.map(thread => (
                                <div
                                    key={thread.id}
                                    onClick={() => {
                                        setSelectedThread(thread);
                                        setThreads(prev => prev.map(t => t.id === thread.id ? { ...t, unread: 0 } : t));
                                    }}
                                    className={`p-4 cursor-pointer transition-all ${selectedThread?.id === thread.id
                                        ? 'bg-admin-primary-50 border-l-4 border-l-admin-primary-500'
                                        : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        {/* Avatar */}
                                        <div className="relative flex-shrink-0">
                                            {thread.avatar ? (
                                                <img src={thread.avatar} alt={thread.customerName} className="w-11 h-11 rounded-xl object-cover" />
                                            ) : (
                                                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-admin-primary-400 to-admin-primary-500 flex items-center justify-center text-white font-bold text-base">
                                                    {thread.customerName?.charAt(0) || 'K'}
                                                </div>
                                            )}
                                            {thread.isOnline && (
                                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-0.5">
                                                <h4 className={`text-sm truncate ${thread.unread > 0 ? 'font-extrabold text-gray-900' : 'font-semibold text-gray-700'}`}>
                                                    {thread.customerName}
                                                </h4>
                                                <div className="flex items-center gap-1.5 ml-2 flex-shrink-0">
                                                    {thread.unread > 0 ? (
                                                        <span className="bg-admin-primary-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                                                            {thread.unread}
                                                        </span>
                                                    ) : (
                                                        thread.time && (
                                                            <span className="text-[10px] text-gray-400 font-medium">{thread.time}</span>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                            <p className={`text-xs truncate ${thread.unread > 0 ? 'text-gray-700 font-medium' : 'text-gray-400'}`}>
                                                {thread.preview || <span className="italic">Chưa có tin nhắn</span>}
                                            </p>
                                        </div>

                                        {selectedThread?.id === thread.id && (
                                            <ChevronRight className="w-4 h-4 text-admin-primary-400 flex-shrink-0" />
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* ── Center: Chat Area ── */}
                <div className="flex-1 flex flex-col bg-gray-50 min-w-0">
                    {selectedThread ? (
                        <>
                            {/* Chat Header */}
                            <div className="bg-white border-b-2 border-gray-100 px-6 py-4 flex items-center gap-4 flex-shrink-0">
                                {selectedThread.avatar ? (
                                    <img src={selectedThread.avatar} alt={selectedThread.customerName} className="w-11 h-11 rounded-xl object-cover shadow-sm" />
                                ) : (
                                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-admin-primary-400 to-admin-primary-500 flex items-center justify-center text-white font-bold shadow-sm">
                                        {selectedThread.customerName?.charAt(0) || 'K'}
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-bold text-gray-900 truncate">{selectedThread.customerName}</h3>
                                    <p className="text-xs text-gray-400 mt-0.5 truncate">{selectedThread.roomName || 'Hỗ trợ khách hàng'}</p>
                                </div>
                            </div>

                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-2">
                                {messages.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center">
                                        <div className="w-16 h-16 bg-admin-primary-100 rounded-2xl flex items-center justify-center mb-4">
                                            <MessageSquare className="w-8 h-8 text-admin-primary-300" />
                                        </div>
                                        <p className="font-semibold text-gray-500">Chưa có tin nhắn nào</p>
                                        <p className="text-sm text-gray-400 mt-1">Hãy bắt đầu cuộc trò chuyện!</p>
                                    </div>
                                ) : (
                                    messages.map((message, index) => (
                                        <div key={message.id}>
                                            {/* Date divider */}
                                            {(index === 0 || messages[index - 1].date !== message.date) && (
                                                <div className="flex items-center justify-center my-5">
                                                    <span className="bg-white px-4 py-1.5 rounded-full text-xs font-semibold text-gray-500 shadow-sm border-2 border-gray-100">
                                                        {message.date}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Message bubble */}
                                            <div className={`flex ${message.sender === 'staff' ? 'justify-end' : 'justify-start'} mb-1.5`}>
                                                {message.sender === 'customer' && (
                                                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-admin-primary-400 to-admin-primary-500 flex items-center justify-center text-white text-xs font-bold mr-2 mt-auto flex-shrink-0">
                                                        {selectedThread.customerName?.charAt(0) || 'K'}
                                                    </div>
                                                )}

                                                <div className={`max-w-lg lg:max-w-2xl`}>
                                                    <div className={`px-4 py-2.5 rounded-2xl shadow-sm text-sm leading-relaxed ${message.sender === 'staff'
                                                        ? 'bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white rounded-tr-sm'
                                                        : 'bg-white border-2 border-gray-100 text-gray-800 rounded-tl-sm'
                                                    }`}>
                                                        {message.text}
                                                    </div>
                                                    <div className={`flex items-center gap-1.5 mt-1 text-[10px] text-gray-400 ${message.sender === 'staff' ? 'justify-end' : 'justify-start'}`}>
                                                        <Clock className="w-3 h-3" />
                                                        <span>{message.time}</span>
                                                        {message.sender === 'staff' && (
                                                            <span className="font-medium text-gray-500">· {message.senderName || staffName}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Typing indicator */}
                            {isTyping && (
                                <div className="flex justify-end px-6 pb-1">
                                    <div className="flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 rounded-2xl rounded-tr-sm shadow-sm">
                                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay:'0ms'}} />
                                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay:'150ms'}} />
                                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{animationDelay:'300ms'}} />
                                    </div>
                                </div>
                            )}

                            {/* Input Area */}
                            <div className="bg-white border-t-2 border-gray-100 p-4 flex-shrink-0">
                                <form
                                    onSubmit={e => { e.preventDefault(); sendMessage(); }}
                                    className="flex items-center gap-3"
                                >
                                    <input
                                        type="text"
                                        value={messageInput}
                                        onChange={handleInputChange}
                                        onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                                        placeholder="Nhập tin nhắn..."
                                        disabled={!connected}
                                        className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-admin-primary-400 transition-colors disabled:bg-gray-50 disabled:text-gray-400"
                                    />
                                    <button
                                        type="submit"
                                        disabled={!messageInput.trim() || !connected}
                                        className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all ${messageInput.trim() && connected
                                            ? 'bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white hover:shadow-lg hover:from-admin-primary-600 hover:to-admin-primary-700'
                                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        }`}
                                    >
                                        <Send className="w-4 h-4" />
                                        Gửi
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        /* Empty state khi chưa chọn thread */
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                            <div className="w-20 h-20 bg-admin-primary-100 rounded-2xl flex items-center justify-center mb-5">
                                <MessageSquare className="w-10 h-10 text-admin-primary-400" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-700 mb-2">Chọn một hội thoại</h3>
                            <p className="text-sm text-gray-400 max-w-xs">
                                Chọn khách hàng từ danh sách bên trái để bắt đầu nhắn tin
                            </p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default MessagesPage;
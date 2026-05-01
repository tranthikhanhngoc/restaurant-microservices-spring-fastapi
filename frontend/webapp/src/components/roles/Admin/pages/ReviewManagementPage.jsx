import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Trash2, MessageSquareReply, Star, X } from 'lucide-react';
import { menuAPI } from '../../../../services/menuAPI';
import { reviewAPI } from '../../../../services/reviewAPI';
import { useAuth } from '@clerk/clerk-react';

const ReviewManagementPage = () => {
    const navigate = useNavigate();
    const { getToken } = useAuth();

    const [menuItems, setMenuItems] = useState([]);
    const [filteredItems, setFilteredItems] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedItem, setSelectedItem] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    const [replyingTo, setReplyingTo] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [submittingReply, setSubmittingReply] = useState(false);

    // Initial load: Menu items
    useEffect(() => {
        const fetchMenu = async () => {
            try {
                const items = await menuAPI.getAll();
                setMenuItems(items);
                setFilteredItems(items);
            } catch (error) {
                console.error("Lỗi khi tải danh sách món ăn:", error);
            }
        };
        fetchMenu();
    }, []);

    // Filter menu items on search
    useEffect(() => {
        const lowerQ = searchQuery.toLowerCase();
        setFilteredItems(menuItems.filter(item =>
            item.name.toLowerCase().includes(lowerQ)
        ));
    }, [searchQuery, menuItems]);

    // Polling logic
    useEffect(() => {
        const loadReviews = async () => {
            try {
                if (selectedItem) {
                    const [reviewsData, statsData] = await Promise.all([
                        reviewAPI.getByMenuItemId(selectedItem.id),
                        reviewAPI.getStats(selectedItem.id)
                    ]);
                    setReviews(reviewsData);
                    setStats(statsData);
                } else {
                    const allRvs = await reviewAPI.getAll();
                    setReviews(allRvs);
                    setStats(null);
                }
            } catch (error) {
                console.error("Lỗi tải đánh giá:", error);
            } finally {
                setLoading(false);
            }
        };

        loadReviews();
        // Polling every 5 seconds
        const intervalId = setInterval(loadReviews, 5000);

        return () => clearInterval(intervalId);
    }, [selectedItem]);

    const handleItemSelect = (item) => {
        setLoading(true);
        setSelectedItem(item);
        setReplyingTo(null);
    };

    const handleDelete = async (reviewId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa đánh giá này không?")) return;
        try {
            const token = await getToken();
            await reviewAPI.delete(reviewId, token);
            // Cập nhật state cục bộ để UI mượt mà hơn trước chu kỳ poll tiếp theo
            setReviews(reviews.filter(r => r.id !== reviewId));
        } catch (error) {
            console.error("Lỗi xóa đánh giá:", error);
            alert("Lỗi khi xóa đánh giá.");
        }
    };

    const submitReply = async (reviewId) => {
        if (!replyText.trim()) return;
        setSubmittingReply(true);
        try {
            const token = await getToken();
            await reviewAPI.reply(reviewId, replyText, token);
            setReplyingTo(null);
            setReplyText('');
            // Optional: force an immediate fetch here
        } catch (error) {
            console.error("Lỗi phản hồi:", error);
            alert("Không thể gửi phản hồi.");
        } finally {
            setSubmittingReply(false);
        }
    };

    const renderStars = (num) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <span key={i} className={`text-base ${i <= num ? 'text-orange-400' : 'text-gray-300'}`}>★</span>
            );
        }
        return stars;
    };

    return (
        <div className="flex h-[calc(100vh-100px)] bg-gray-50 rounded-2xl overflow-hidden border border-gray-100 shadow-sm">

            {/* Cột trái: Danh sách món ăn */}
            <div className="w-1/3 min-w-[300px] border-r border-gray-200 bg-white flex flex-col">
                <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-cyan-50 to-blue-50">
                    <button
                        onClick={() => navigate('/admin/menu')}
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        <span className="font-medium text-sm">Quay Lại Dashboard</span>
                    </button>
                    <h2 className="text-xl font-bold text-gray-800 mb-4">Quản Lý Đánh Giá</h2>
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Tìm kiếm món ăn..."
                            className="w-full pl-10 pr-4 py-2 border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 text-sm"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {/* Item "Tất cả đánh giá" */}
                    <button
                        onClick={() => handleItemSelect(null)}
                        className={`w-full text-left p-4 border-b border-gray-50 transition-colors hover:bg-cyan-50 flex items-center gap-3 ${selectedItem === null ? 'bg-cyan-100 border-l-4 border-l-cyan-500' : ''}`}
                    >
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                            <Star className="w-5 h-5 text-gray-500" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-800 text-sm">Tổng quan (Tất cả món)</h3>
                            <p className="text-xs text-gray-500">Xem tất cả đánh giá mới nhất</p>
                        </div>
                    </button>

                    {/* Danh sách món */}
                    {filteredItems.map(item => (
                        <button
                            key={item.id}
                            onClick={() => handleItemSelect(item)}
                            className={`w-full text-left p-4 border-b border-gray-50 transition-colors hover:bg-cyan-50 flex items-center gap-3 ${selectedItem?.id === item.id ? 'bg-cyan-100 border-l-4 border-l-cyan-500' : ''}`}
                        >
                            <img src={item.image || "https://via.placeholder.com/150"} alt={item.name} className="w-12 h-12 object-cover rounded-lg flex-shrink-0" />
                            <div className="flex-1 overflow-hidden">
                                <h3 className="font-bold text-gray-800 text-sm truncate">{item.name}</h3>
                                <p className="text-xs text-gray-500 truncate">{item.category}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Cột phải: Panel quản lý */}
            <div className="w-2/3 bg-gray-50 flex flex-col relative">

                {/* Header Panel */}
                <div className="p-6 bg-white border-b border-gray-200 flex items-center gap-4 shadow-sm z-10">
                    {selectedItem ? (
                        <>
                            <img src={selectedItem.image || "https://via.placeholder.com/150"} alt={selectedItem.name} className="w-14 h-14 rounded-xl object-cover border border-gray-100 hidden sm:block" />
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">{selectedItem.name}</h2>
                                <p className="text-sm text-gray-500">Chi tiết đánh giá món ăn</p>
                            </div>
                        </>
                    ) : (
                        <div>
                            <h2 className="text-xl font-bold text-gray-800">Tất Cả Đánh Giá</h2>
                            <p className="text-sm text-gray-500">Giám sát hoạt động đánh giá toàn hệ thống</p>
                        </div>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    {/* Mục Thống kê (chỉ hiện khi chọn 1 món) */}
                    {selectedItem && stats && !loading && (
                        <div className="mb-8 p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-6 items-center">
                            <div className="text-center md:border-r border-gray-200 md:pr-8">
                                <span className="text-5xl font-black text-orange-500">{stats.averageRating}</span>
                                <div className="flex justify-center my-2 text-xl">{renderStars(Math.round(stats.averageRating))}</div>
                                <span className="text-sm text-gray-500">{stats.totalReviews} lượt đánh giá</span>
                            </div>
                            <div className="flex-1 w-full space-y-2">
                                {[5, 4, 3, 2, 1].map(star => {
                                    const count = stats.ratingDistribution[star] || 0;
                                    const pct = stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;
                                    return (
                                        <div key={star} className="flex items-center text-sm text-gray-600">
                                            <span className="w-8 font-medium">{star} ★</span>
                                            <div className="flex-1 h-3 bg-gray-100 rounded-full mx-3 overflow-hidden">
                                                <div className="h-full bg-orange-400 rounded-full" style={{ width: `${pct}%` }}></div>
                                            </div>
                                            <span className="w-8 text-right text-xs text-gray-400">{count}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Danh sách review */}
                    {loading ? (
                        <div className="flex items-center justify-center p-12 text-gray-400">Đang tải dữ liệu...</div>
                    ) : reviews.length === 0 ? (
                        <div className="text-center p-12 bg-white rounded-2xl border border-gray-100">
                            <Star className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">Chưa có đánh giá nào.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {reviews.map(review => (
                                <div key={review.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 transition-all hover:shadow-md">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <img src={review.userAvatar || "https://via.placeholder.com/150"} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                                            <div>
                                                <div className="font-bold text-gray-800 text-sm">{review.userName}</div>
                                                <div className="flex items-center gap-2">
                                                    <div className="flex">{renderStars(review.rating)}</div>
                                                    <span className="text-xs text-gray-400">
                                                        {new Date(review.createdAt).toLocaleString('vi-VN')}
                                                    </span>
                                                    {!selectedItem && (
                                                        <span className="text-xs bg-cyan-50 text-cyan-600 px-2 flex items-center rounded-full border border-cyan-100">
                                                            {menuItems.find(m => m.id === review.menuItemId)?.name || 'Món ăn'}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {!review.adminReply && (
                                                <button
                                                    onClick={() => { setReplyingTo(review.id); setReplyText(''); }}
                                                    className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors tooltip"
                                                    title="Tranh luận / Phản hồi"
                                                >
                                                    <MessageSquareReply className="w-5 h-5" />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDelete(review.id)}
                                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors tooltip"
                                                title="Xóa đánh giá"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>

                                    <p className="text-gray-700 text-sm whitespace-pre-wrap">{review.comment}</p>

                                    {review.images && review.images.length > 0 && (
                                        <div className="flex gap-2 mt-3 mb-2 flex-wrap">
                                            {review.images.map((img, idx) => (
                                                <img
                                                    key={idx}
                                                    src={img}
                                                    className="w-20 h-20 object-cover rounded-lg border border-gray-200 cursor-pointer hover:opacity-90"
                                                    onClick={() => window.open(img, '_blank')}
                                                />
                                            ))}
                                        </div>
                                    )}

                                    {/* Admin Reply Block */}
                                    {review.adminReply && (
                                        <div className="mt-4 p-4 bg-orange-50 border-l-4 border-orange-400 rounded-r-xl">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-bold text-orange-800 text-xs uppercase flex items-center gap-1">
                                                    <MessageSquareReply className="w-4 h-4" /> Phản hồi từ Nhà Hàng
                                                </span>
                                                <span className="text-[10px] text-gray-400">
                                                    {new Date(review.adminReplyAt).toLocaleString('vi-VN')}
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-700">{review.adminReply}</p>
                                        </div>
                                    )}

                                    {/* Review Reply Form */}
                                    {replyingTo === review.id && (
                                        <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-xl relative animate-fadeIn">
                                            <button
                                                onClick={() => setReplyingTo(null)}
                                                className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                            <h4 className="text-xs font-bold text-gray-600 mb-2 uppercase flex items-center gap-1">
                                                <MessageSquareReply className="w-4 h-4" /> Viết Phản Hồi
                                            </h4>
                                            <textarea
                                                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 mb-3"
                                                placeholder="Nhập nội dung trả lời..."
                                                rows="3"
                                                value={replyText}
                                                onChange={(e) => setReplyText(e.target.value)}
                                            ></textarea>
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={() => submitReply(review.id)}
                                                    disabled={submittingReply || !replyText.trim()}
                                                    className={`px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-bold shadow-sm transition-colors ${submittingReply ? 'opacity-50' : ''}`}
                                                >
                                                    {submittingReply ? 'Đang gửi...' : 'Gửi Phản Hồi'}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default ReviewManagementPage;

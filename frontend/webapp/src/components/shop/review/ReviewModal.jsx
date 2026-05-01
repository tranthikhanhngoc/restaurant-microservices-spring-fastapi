import React, { useState, useEffect, useRef } from 'react';
import { X, Star, MessageSquarePlus, Send, ArrowLeft, Loader2, ImagePlus, Edit2, Trash2 } from 'lucide-react';
import { reviewAPI } from '../../../services/reviewAPI';
import { useUser, useAuth } from '@clerk/clerk-react';
import { toast } from 'react-hot-toast';

const ReviewModal = ({ menuItemId, onClose, highlightReviewId }) => {
    const { user } = useUser();
    const { getToken } = useAuth();
    
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [avgRating, setAvgRating] = useState(null);
    
    // State cho form review mới
    const [isWriting, setIsWriting] = useState(false);
    const [newRating, setNewRating] = useState(5);
    const [newComment, setNewComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [selectedImages, setSelectedImages] = useState([]);
    const [imagePreviews, setImagePreviews] = useState([]);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [existingImages, setExistingImages] = useState([]);
    const [editingReviewId, setEditingReviewId] = useState(null);
    const [isDeletingId, setIsDeletingId] = useState(null);
    
    // Ref for scrolling to highlighted review
    const highlightedReviewRef = useRef(null);

    // Cleanup resources
    useEffect(() => {
        if (!isWriting) {
            imagePreviews.forEach(url => URL.revokeObjectURL(url));
            setSelectedImages([]);
            setImagePreviews([]);
            setExistingImages([]);
            setEditingReviewId(null);
        }
    }, [isWriting]);

    const handleImageChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length + selectedImages.length + existingImages.length > 5) {
            toast.error("Chỉ được chọn tối đa 5 ảnh.");
            return;
        }
        
        const newSelectedImages = [...selectedImages, ...files];
        setSelectedImages(newSelectedImages);
        
        const newPreviews = files.map(file => URL.createObjectURL(file));
        setImagePreviews(prev => [...prev, ...newPreviews]);
        e.target.value = null; // reset input
    };

    const removeExistingImage = (index) => {
        const remaining = [...existingImages];
        remaining.splice(index, 1);
        setExistingImages(remaining);
    };

    const removeImage = (index) => {
        const newImages = [...selectedImages];
        newImages.splice(index, 1);
        setSelectedImages(newImages);
        
        const newPreviews = [...imagePreviews];
        URL.revokeObjectURL(newPreviews[index]); 
        newPreviews.splice(index, 1);
        setImagePreviews(newPreviews);
    };

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const data = await reviewAPI.getByMenuItemId(menuItemId);
            const reviewList = Array.isArray(data) ? data : (data?.data ?? []);
            
            // Sắp xếp mới nhất lên đầu
            const sorted = [...reviewList].sort((a, b) => 
                new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            );
            
            setReviews(sorted);
            if (reviewList.length > 0) {
                const avg = reviewList.reduce((sum, r) => sum + (r.rating ?? 0), 0) / reviewList.length;
                setAvgRating(avg.toFixed(1));
            } else {
                setAvgRating(null);
            }
        } catch (err) {
            console.error("Error fetching reviews:", err);
            setReviews([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (menuItemId) fetchReviews();
    }, [menuItemId]);

    // Scroll to highlighted review when reviews are loaded
    useEffect(() => {
        if (!loading && highlightReviewId && highlightedReviewRef.current) {
            // Small delay to ensure DOM is fully rendered
            setTimeout(() => {
                if (highlightedReviewRef.current) {
                    const contentContainer = highlightedReviewRef.current.closest('[class*="overflow-y-auto"]');
                    if (contentContainer) {
                        const reviewElement = highlightedReviewRef.current;
                        const scrollTop = reviewElement.offsetTop - contentContainer.offsetTop - 50;
                        contentContainer.scrollTop = scrollTop;
                    }
                }
            }, 100);
        }
    }, [loading, highlightReviewId]);

    const handleEditClick = (review) => {
        setIsWriting(true);
        setEditingReviewId(review.id);
        setNewRating(review.rating || 5);
        setNewComment(review.comment || '');
        setExistingImages(review.images || []);
        setSelectedImages([]);
        setImagePreviews([]);
    };

    const handleDeleteClick = async (reviewId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa đánh giá này không?")) return;
        setIsDeletingId(reviewId);
        try {
            const token = await getToken();
            await reviewAPI.delete(reviewId, token);
            toast.success("Đã xóa đánh giá thành công.");
            fetchReviews();
        } catch (e) {
            toast.error("Xóa đánh giá thất bại.");
        } finally {
            setIsDeletingId(null);
        }
    };

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        if (!user) {
            toast.error("Vui lòng đăng nhập để đánh giá.");
            return;
        }
        if (!newComment.trim()) {
            toast.error("Vui lòng nhập nội dung đánh giá.");
            return;
        }

        setSubmitting(true);
        try {
            const token = await getToken();
            let uploadedImageUrls = [];
            
            if (selectedImages.length > 0) {
                setUploadingImages(true);
                try {
                    const uploadPromises = selectedImages.map(file => 
                        reviewAPI.uploadImage(file, token)
                    );
                    uploadedImageUrls = await Promise.all(uploadPromises);
                } catch (uploadErr) {
                    toast.error("Lỗi khi tải ảnh lên. Rất tiếc, vui lòng thử lại.");
                    setUploadingImages(false);
                    setSubmitting(false);
                    return;
                }
                setUploadingImages(false);
            }

            const finalImages = [...existingImages, ...uploadedImageUrls];

            const payload = {
                menuItemId,
                userId: user.id,
                userName: user.fullName || user.username || 'Khách hàng',
                userAvatar: user.imageUrl,
                rating: newRating,
                comment: newComment.trim(),
                images: finalImages
            };
            
            if (editingReviewId) {
                await reviewAPI.update(editingReviewId, payload, token);
                toast.success("Đã cập nhật đánh giá thành công!");
            } else {
                await reviewAPI.create(payload, token);
                toast.success("Cảm ơn bạn đã đánh giá!");
            }
            
            // Reset form và quay lại danh sách
            setNewComment('');
            setNewRating(5);
            setSelectedImages([]);
            setImagePreviews([]);
            setExistingImages([]);
            setEditingReviewId(null);
            setIsWriting(false);
            
            // Reload danh sách
            await fetchReviews();
        } catch (err) {
            const status = err?.response?.status;
            const serverMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message;
            if (status === 403) {
                window.alert("Bạn cần mua món này trước khi đánh giá.");
            } else {
                toast.error(
                    serverMessage ||
                    (editingReviewId ? "Cập nhật đánh giá thất bại." : "Gửi đánh giá thất bại.")
                );
                if (status >= 500 || !status) {
                    console.error("Lỗi khi xử lý đánh giá:", err.response?.data || err.message || err);
                }
            }
        } finally {
            setSubmitting(false);
        }
    };

    const renderStars = (rating, interactive = false) => {
        return Array.from({ length: 5 }, (_, i) => (
            <Star
                key={i}
                onClick={() => interactive && setNewRating(i + 1)}
                className={`w-4 h-4 transition-all ${i < Math.round(rating) ? 'text-orange-400 fill-orange-400' : 'text-gray-300'} ${interactive ? 'cursor-pointer hover:scale-110 active:scale-90' : ''}`}
            />
        ));
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg min-h-[400px] max-h-[80vh] flex flex-col overflow-hidden animate-scaleIn">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/30">
                    <div className="flex items-center gap-3">
                        {isWriting && (
                            <button onClick={() => setIsWriting(false)} className="p-1 hover:bg-gray-200 rounded-full transition-colors mr-1">
                                <ArrowLeft size={18} className="text-gray-600" />
                            </button>
                        )}
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 font-serif">
                                {isWriting ? (editingReviewId ? 'Chỉnh sửa đánh giá' : 'Viết đánh giá mới') : 'Đánh giá món ăn'}
                            </h3>
                            {!isWriting && avgRating && (
                                <div className="flex items-center gap-2 mt-0.5">
                                    <div className="flex">{renderStars(parseFloat(avgRating))}</div>
                                    <span className="text-sm font-semibold text-orange-500">{avgRating}</span>
                                    <span className="text-xs text-gray-400">({reviews.length})</span>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        {!isWriting && user && (
                            <button
                                onClick={() => setIsWriting(true)}
                                className="flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                            >
                                <MessageSquarePlus size={14} /> Viết đánh giá
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors shadow-sm"
                        >
                            <X className="w-4 h-4 text-gray-600" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="overflow-y-auto flex-1 px-6 py-4 custom-scrollbar">
                    {isWriting ? (
                        <div className="space-y-6 py-2 animate-fadeIn">
                            <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100 flex flex-col items-center gap-3">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Bạn cảm thấy món ăn này thế nào?</span>
                                <div className="flex gap-2.5">
                                    {Array.from({ length: 5 }, (_, i) => (
                                        <button key={i} onClick={() => setNewRating(i + 1)} className="transition-transform active:scale-90">
                                            <Star 
                                                size={32} 
                                                className={`${i < newRating ? 'text-orange-400 fill-orange-400' : 'text-gray-300'} transition-colors`} 
                                            />
                                        </button>
                                    ))}
                                </div>
                                <span className="text-sm font-bold text-orange-600">
                                    {newRating === 5 ? 'Tuyệt vời!' : newRating === 4 ? 'Rất ngon' : newRating === 3 ? 'Bình thường' : newRating === 2 ? 'Tạm được' : 'Không hài lòng'}
                                </span>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase text-gray-400 ml-1">Cảm nghĩ của bạn</label>
                                    <textarea
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Chia sẻ hương vị bạn đã trải nghiệm..."
                                        className="w-full min-h-[120px] bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-orange-500 transition-all resize-none shadow-inner"
                                    />
                                </div>
                                
                                <div>
                                    <div className="flex items-center gap-2 mb-2 ml-1">
                                        <label htmlFor="review-image-upload" className="cursor-pointer flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-50 px-3 py-1.5 rounded-lg transition-colors">
                                            <ImagePlus size={14} /> Thêm ảnh đính kèm
                                        </label>
                                        <input 
                                            id="review-image-upload" 
                                            type="file" 
                                            accept="image/*" 
                                            multiple 
                                            className="hidden" 
                                            onChange={handleImageChange}
                                        />
                                        <span className="text-[10px] text-gray-400 font-medium">Tối đa 5 ảnh</span>
                                    </div>
                                    
                                    {(existingImages.length > 0 || imagePreviews.length > 0) && (
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {existingImages.map((url, idx) => (
                                                <div key={`exist-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 shadow-sm group/img">
                                                    <img src={url} alt="preview" className="w-full h-full object-cover" />
                                                    <button 
                                                        onClick={() => removeExistingImage(idx)}
                                                        className="absolute top-1 right-1 bg-black/60 hover:bg-black text-white rounded-full p-1 transition-colors opacity-0 group-hover/img:opacity-100"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                            {imagePreviews.map((url, idx) => (
                                                <div key={`new-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 shadow-sm group/img">
                                                    <img src={url} alt="preview" className="w-full h-full object-cover" />
                                                    <button 
                                                        onClick={() => removeImage(idx)}
                                                        className="absolute top-1 right-1 bg-black/60 hover:bg-black text-white rounded-full p-1 transition-colors opacity-0 group-hover/img:opacity-100"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <button
                                onClick={handleSubmitReview}
                                disabled={submitting || uploadingImages}
                                className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-orange-600 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {(submitting || uploadingImages) ? <Loader2 size={18} className="animate-spin" /> : <Send size={16} />}
                                {uploadingImages ? 'Đang tải ảnh...' : (editingReviewId ? 'Lưu chỉnh sửa' : 'Gửi đánh giá ngay')}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-5 py-2">
                            {loading ? (
                                <div className="flex flex-col items-center justify-center py-20 gap-3">
                                    <div className="w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full animate-spin" />
                                    <span className="text-[10px] font-bold text-gray-400 uppercase">Đang tải đánh giá...</span>
                                </div>
                            ) : reviews.length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Star className="w-10 h-10 text-gray-200" />
                                    </div>
                                    <p className="text-gray-400 text-sm font-serif italic">"Chưa có tâm hồn ăn uống nào để lại cảm nhận ở đây."</p>
                                    {user && (
                                        <button onClick={() => setIsWriting(true)} className="mt-4 text-orange-500 text-xs font-bold hover:underline">Hãy là người đầu tiên đánh giá!</button>
                                    )}
                                </div>
                            ) : (
                                reviews.map((review, idx) => {
                                    const isHighlighted = highlightReviewId && review.id === highlightReviewId;
                                    return (
                                    <div 
                                        key={idx}
                                        ref={isHighlighted ? highlightedReviewRef : null}
                                        className={`group border-b border-gray-100 last:border-0 pb-5 -mx-2 px-2 rounded-xl transition-all ${
                                            isHighlighted 
                                                ? 'bg-yellow-50/80 ring-2 ring-yellow-300 ring-inset' 
                                                : 'hover:bg-gray-50/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2.5">
                                                {review.userAvatar ? (
                                                    <img src={review.userAvatar} alt="" className="w-8 h-8 rounded-full border border-orange-100 p-0.5 object-cover" />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-black text-xs">
                                                        {(review.userName ?? review.userId ?? 'K')[0].toUpperCase()}
                                                    </div>
                                                )}
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-sm text-gray-800 leading-tight">
                                                        {review.userName ?? review.userId ?? 'Khách hàng'}
                                                    </span>
                                                    {review.createdAt && (
                                                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">
                                                            {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center">
                                                <div className="flex gap-0.5">{renderStars(review.rating ?? 5)}</div>
                                                
                                                {/* Edit / Delete Buttons */}
                                                {user && user.id === review.userId && (
                                                    <div className="flex items-center gap-1.5 ml-3">
                                                        <button 
                                                            onClick={() => handleEditClick(review)} 
                                                            className="p-1 hover:bg-blue-50 rounded text-gray-400 hover:text-blue-500 transition-colors"
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Edit2 size={14} />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteClick(review.id)} 
                                                            disabled={isDeletingId === review.id}
                                                            className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                                                            title="Xóa"
                                                        >
                                                            {isDeletingId === review.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        {review.comment && (
                                            <p className="text-sm text-gray-600 leading-relaxed font-light italic px-1 mb-2">"{review.comment}"</p>
                                        )}
                                        
                                        {review.images && review.images.length > 0 && (
                                            <div className="flex flex-wrap gap-2 px-1 mb-3">
                                                {review.images.map((imgUrl, imgIdx) => (
                                                    <img key={imgIdx} src={imgUrl} alt="review attachment" className="w-16 h-16 object-cover rounded-lg border border-gray-200 shadow-sm" />
                                                ))}
                                            </div>
                                        )}
                                        
                                        {review.adminReply && (
                                            <div className="mt-4 ml-6 bg-orange-50/40 rounded-2xl p-4 border-l-4 border-orange-200 shadow-sm">
                                                <div className="flex items-center gap-2 mb-1.5 text-orange-700">
                                                    <Star size={10} className="fill-orange-400" />
                                                    <p className="text-[10px] font-black uppercase tracking-widest">Phản hồi từ Nhà hàng</p>
                                                </div>
                                                <p className="text-xs text-gray-600 leading-relaxed italic font-medium">"{review.adminReply}"</p>
                                            </div>
                                        )}
                                    </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ReviewModal;

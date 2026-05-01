import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { newsCategoryService, newsArticleService } from '../../../../services/newsService';
import { menuAPI } from '../../../../services/menuAPI';
import { useAuth } from '../../../../context/AuthContext';
import {
    Plus, Trash2, Edit3, Eye, EyeOff, Star, StarOff,
    ChevronDown, ChevronUp, Check, X, Tag, Newspaper,
    RotateCcw, Image as ImageIcon,
} from 'lucide-react';

// ─── Danh mục mặc định không được xóa ──────────────────────────────────────────
const DEFAULT_IDS = ['tat-ca', 'xu-huong'];

// ─── Form bài viết rỗng ─────────────────────────────────────────────────────────
const EMPTY_ARTICLE = {
    categoryId: 'am-thuc',
    title: '',
    excerpt: '',
    image: '',
    author: '',
    readTime: '5 phút đọc',
    date: new Date().toLocaleDateString('vi-VN'),
    featured: false,
    active: true,
};

// ─── Toast ──────────────────────────────────────────────────────────────────────
const Toast = ({ toast }) => toast ? (
    <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold flex items-center gap-2 transition-all ${toast.type === 'error' ? 'bg-red-500 text-white' : toast.type === 'info' ? 'bg-gray-800 text-white' : 'bg-green-500 text-white'}`}>
        {toast.type === 'error' ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
        {toast.msg}
    </div>
) : null;

// ─── Article Card ────────────────────────────────────────────────────────────────
const ArticleCard = ({ article, categories, idx, total, onEdit, onDelete, onToggle, onToggleFeatured, onMoveUp, onMoveDown }) => {
    const cat = categories.find(c => c.id === article.categoryId);
    return (
        <div className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all ${article.active ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
            {/* Ảnh */}
            <div className="relative h-40 overflow-hidden">
                <img
                    src={article.image || 'https://placehold.co/800x400?text=No+Image'}
                    alt={article.title}
                    className="w-full h-full object-cover"
                    onError={e => (e.target.src = 'https://placehold.co/800x400?text=Error')}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                {/* Badges */}
                <div className="absolute top-2 left-2 flex gap-1.5">
                    {article.featured && (
                        <span className="text-[10px] font-bold bg-amber-400 text-white px-2 py-0.5 rounded-full">Nổi bật</span>
                    )}
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${article.active ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'}`}>
                        {article.active ? 'Hiện' : 'Ẩn'}
                    </span>
                </div>
                {cat && (
                    <span className="absolute bottom-2 left-2 text-[10px] font-bold uppercase tracking-widest bg-black/50 text-orange-300 px-2 py-0.5 rounded-full">
                        {cat.label}
                    </span>
                )}
            </div>

            {/* Nội dung */}
            <div className="p-4 space-y-2">
                <p className="font-bold text-gray-900 text-sm line-clamp-2 leading-snug">{article.title || '(Chưa có tiêu đề)'}</p>
                <p className="text-xs text-gray-500 line-clamp-2">{article.excerpt}</p>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span>{article.author}</span>
                    <span>·</span>
                    <span>{article.readTime}</span>
                    <span>·</span>
                    <span>{article.date}</span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 pt-2 border-t border-gray-50">
                    <button onClick={() => onMoveUp(idx)} disabled={idx === 0}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30" title="Lên">
                        <ChevronUp className="w-4 h-4" />
                    </button>
                    <button onClick={() => onMoveDown(idx)} disabled={idx === total - 1}
                        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30" title="Xuống">
                        <ChevronDown className="w-4 h-4" />
                    </button>
                    <span className="flex-1" />
                    <button onClick={() => onToggleFeatured(article.id)}
                        className={`p-1.5 rounded-lg transition-colors ${article.featured ? 'hover:bg-amber-50 text-amber-500' : 'hover:bg-gray-100 text-gray-400'}`}
                        title={article.featured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}>
                        {article.featured ? <Star className="w-4 h-4" /> : <StarOff className="w-4 h-4" />}
                    </button>
                    <button onClick={() => onToggle(article.id)}
                        className={`p-1.5 rounded-lg transition-colors ${article.active ? 'hover:bg-amber-50 text-amber-500' : 'hover:bg-green-50 text-green-500'}`}
                        title={article.active ? 'Ẩn bài viết' : 'Hiện bài viết'}>
                        {article.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button onClick={() => onEdit(article)}
                        className="p-1.5 rounded-lg hover:bg-admin-primary-50 text-admin-primary-500 transition-colors" title="Chỉnh sửa">
                        <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(article.id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors" title="Xoá">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const NewsManagePage = () => {
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [tab, setTab] = useState('articles'); // 'articles' | 'categories'
    const [categories, setCategories] = useState([]);
    const [articles, setArticles] = useState([]);
    const [filterCat, setFilterCat] = useState('tat-ca');
    const [toast, setToast] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);

    // Form article
    const [showArticleForm, setShowArticleForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_ARTICLE);

    // Form category
    const [newCatLabel, setNewCatLabel] = useState('');
    const [editingCatId, setEditingCatId] = useState(null);
    const [editingCatLabel, setEditingCatLabel] = useState('');

    const reload = async () => {
        setCategories(newsCategoryService.getAll());
        setArticles(await newsArticleService.getAll());
    };

    useEffect(() => { reload(); }, []);

    // ── Nhận prefillArticle từ AreaManagementPage navigate state ──
    useEffect(() => {
        const prefill = location.state?.prefillArticle;
        if (!prefill) return;

        // Điền sẵn dữ liệu vào form và bật modal
        setEditingId(null);
        setForm(prev => ({
            ...EMPTY_ARTICLE,
            ...prefill,
            // Nếu image là base64 preview thì dùng, nếu không để trống cho người dùng tự thêm
            image: (prefill.image && !prefill.image.startsWith('blob:')) ? prefill.image : '',
        }));
        setShowArticleForm(true);

        // Xóa state khỏi history để tránh mở lại khi F5
        navigate(location.pathname, { replace: true, state: {} });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.state]);

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 2500);
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            setUploadingImage(true);
            const imageUrl = await menuAPI.uploadImage(file);
            setForm(p => ({ ...p, image: imageUrl }));
            showToast('Tải ảnh lên thành công!', 'success');
        } catch (err) {
            showToast('Lỗi khi tải ảnh!', 'error');
        } finally {
            setUploadingImage(false);
        }
    };

    // ─── Category handlers ────────────────────────────────────────────────────
    const handleAddCategory = () => {
        const label = newCatLabel.trim();
        if (!label) return showToast('Vui lòng nhập tên danh mục!', 'error');
        if (categories.find(c => c.label.toLowerCase() === label.toLowerCase()))
            return showToast('Danh mục đã tồn tại!', 'error');
        newsCategoryService.add(label);
        setNewCatLabel('');
        reload();
        showToast(`Đã thêm danh mục "${label}"!`);
    };

    const handleDeleteCategory = (cat) => {
        if (cat.isDefault) return showToast('Không thể xóa danh mục mặc định!', 'error');
        if (!window.confirm(`Xóa danh mục "${cat.label}"? Bài viết trong danh mục này vẫn được giữ lại.`)) return;
        newsCategoryService.remove(cat.id);
        reload();
        showToast('Đã xóa danh mục.', 'info');
    };

    const handleSaveCategory = (id) => {
        if (!editingCatLabel.trim()) return;
        newsCategoryService.update(id, editingCatLabel.trim());
        setEditingCatId(null);
        setEditingCatLabel('');
        reload();
        showToast('Đã cập nhật danh mục!');
    };

    // ─── Article handlers ──────────────────────────────────────────────────────
    const handleOpenAdd = () => {
        setEditingId(null);
        setForm({ ...EMPTY_ARTICLE, categoryId: categories.find(c => c.id !== 'tat-ca')?.id || 'am-thuc' });
        setShowArticleForm(true);
    };

    const handleOpenEdit = (article) => {
        setEditingId(article.id);
        setForm({ ...article });
        setShowArticleForm(true);
    };

    const handleSaveArticle = async () => {
        if (uploadingImage) return showToast('Đang tải ảnh lên, vui lòng đợi...', 'info');
        if (!form.title?.trim()) return showToast('Vui lòng nhập tiêu đề bài viết!', 'error');
        if (!form.categoryId || form.categoryId === 'tat-ca') return showToast('Vui lòng chọn danh mục cụ thể!', 'error');
        
        try {
            // Lấy authorId từ Clerk user (user.id là clerk_id)
            const authorId = user?.id || 'admin';
            const payload = { ...form, authorId };
            
            if (editingId) {
                await newsArticleService.update(editingId, payload);
                showToast('Cập nhật bài viết thành công!');
            } else {
                await newsArticleService.add(payload);
                showToast('Đã thêm bài viết mới!');
            }
            setShowArticleForm(false);
            setEditingId(null);
            await reload();
        } catch (e) {
            showToast('Lỗi khi lưu bài viết!', 'error');
        }
    };

    const handleDeleteArticle = async (id) => {
        if (!window.confirm('Xác nhận xóa bài viết này?')) return;
        await newsArticleService.remove(id);
        showToast('Đã xóa bài viết.', 'info');
        await reload();
    };

    const handleToggle = async (id) => { 
        const a = articles.find(a => a.id === id);
        if (a) await newsArticleService.toggleActive(id, a.active); 
        await reload(); 
    };
    const handleToggleFeatured = async (id) => { 
        const a = articles.find(a => a.id === id);
        if (a) await newsArticleService.toggleFeatured(id, a.featured, a); 
        await reload(); 
    };

    const handleMoveUp = async (idx) => {
        const ids = filteredArticles.map(a => a.id);
        if (idx === 0) return;
        [ids[idx - 1], ids[idx]] = [ids[idx], ids[idx - 1]];
        // Rebuild full order list
        const all = articles.map(a => a.id);
        await Promise.all(ids.map(async (id, i) => {
            const globalIdx = all.indexOf(id);
            await newsArticleService.update(id, { order: i });
        }));
        await reload();
    };

    const handleMoveDown = async (idx) => {
        const ids = filteredArticles.map(a => a.id);
        if (idx === ids.length - 1) return;
        [ids[idx], ids[idx + 1]] = [ids[idx + 1], ids[idx]];
        await Promise.all(ids.map(async (id, i) => {
            await newsArticleService.update(id, { order: i });
        }));
        await reload();
    };

    const handleReset = () => {
        if (!window.confirm('Reset về dữ liệu mặc định? Mọi thay đổi sẽ bị mất!')) return;
        newsCategoryService.reset();
        newsArticleService.reset();
        reload();
        showToast('Đã reset về mặc định!', 'info');
    };

    const filteredArticles = filterCat === 'tat-ca'
        ? articles
        : articles.filter(a => a.categoryId === filterCat);

    // Danh mục cho select (không bao gồm "Tất Cả")
    const selectableCategories = categories.filter(c => c.id !== 'tat-ca');

    return (
        <div className="space-y-6 font-['Inter',system-ui,sans-serif]">
            <Toast toast={toast} />

            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Quản lý Tin Tức</h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Quản lý danh mục và bài viết hiển thị tại trang{' '}
                        <a href="/news" target="_blank" className="text-admin-primary-600 hover:underline font-medium">/news</a>
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all"
                    >
                        <RotateCcw className="w-4 h-4" /> Reset mặc định
                    </button>
                    {tab === 'articles' && (
                        <button
                            onClick={handleOpenAdd}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-sm font-semibold shadow-md hover:shadow-lg hover:opacity-95 transition-all"
                        >
                            <Plus className="w-4 h-4" /> Thêm bài viết
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                <button
                    onClick={() => setTab('articles')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === 'articles' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Newspaper className="w-4 h-4" /> Bài viết ({articles.length})
                </button>
                <button
                    onClick={() => setTab('categories')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === 'categories' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Tag className="w-4 h-4" /> Danh mục ({categories.length})
                </button>
            </div>

            {/* ── TAB: BÀI VIẾT ─────────────────────────────────────────────────── */}
            {tab === 'articles' && (
                <div className="space-y-5">
                    {/* Filter by category */}
                    <div className="flex flex-wrap gap-2">
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setFilterCat(cat.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${filterCat === cat.id
                                    ? 'bg-admin-primary-500 text-white shadow'
                                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                }`}
                            >
                                {cat.label}
                                {cat.id !== 'tat-ca' && (
                                    <span className="ml-1.5 opacity-70">
                                        ({articles.filter(a => a.categoryId === cat.id).length})
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    {/* Article grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredArticles.map((article, idx) => (
                            <ArticleCard
                                key={article.id}
                                article={article}
                                categories={categories}
                                idx={idx}
                                total={filteredArticles.length}
                                onEdit={handleOpenEdit}
                                onDelete={handleDeleteArticle}
                                onToggle={handleToggle}
                                onToggleFeatured={handleToggleFeatured}
                                onMoveUp={handleMoveUp}
                                onMoveDown={handleMoveDown}
                            />
                        ))}
                        {/* Add placeholder */}
                        <button
                            onClick={handleOpenAdd}
                            className="border-2 border-dashed border-gray-200 rounded-2xl min-h-[300px] flex flex-col items-center justify-center gap-3 text-gray-400 hover:border-admin-primary-300 hover:text-admin-primary-500 hover:bg-admin-primary-50/40 transition-all"
                        >
                            <Plus className="w-8 h-8" />
                            <span className="text-sm font-medium">Thêm bài viết mới</span>
                        </button>
                    </div>
                </div>
            )}

            {/* ── TAB: DANH MỤC ─────────────────────────────────────────────────── */}
            {tab === 'categories' && (
                <div className="max-w-2xl space-y-4">
                    {/* Add new category */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-700 mb-3">Thêm danh mục mới</h3>
                        <div className="flex gap-3">
                            <input
                                type="text"
                                placeholder="Tên danh mục (ví dụ: Văn Hóa)"
                                value={newCatLabel}
                                onChange={e => setNewCatLabel(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
                                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                            />
                            <button
                                onClick={handleAddCategory}
                                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all"
                            >
                                <Plus className="w-4 h-4" /> Thêm
                            </button>
                        </div>
                    </div>

                    {/* Category list */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Danh sách danh mục</span>
                        </div>
                        <ul className="divide-y divide-gray-50">
                            {categories.map(cat => (
                                <li key={cat.id} className="flex items-center gap-3 px-5 py-3.5">
                                    {/* Edit inline */}
                                    {editingCatId === cat.id ? (
                                        <>
                                            <input
                                                autoFocus
                                                value={editingCatLabel}
                                                onChange={e => setEditingCatLabel(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && handleSaveCategory(cat.id)}
                                                className="flex-1 px-3 py-1.5 border border-admin-primary-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                            />
                                            <button onClick={() => handleSaveCategory(cat.id)}
                                                className="p-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors">
                                                <Check className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => setEditingCatId(null)}
                                                className="p-1.5 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors">
                                                <X className="w-4 h-4" />
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <Tag className="w-4 h-4 text-gray-300 shrink-0" />
                                            <span className="flex-1 text-sm font-medium text-gray-800">{cat.label}</span>
                                            <span className="text-xs text-gray-400">
                                                {articles.filter(a => a.categoryId === cat.id).length} bài
                                            </span>
                                            {cat.isDefault && (
                                                <span className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">Mặc định</span>
                                            )}
                                            {/* Edit btn – chỉ cho danh mục không phải "Tất Cả" */}
                                            {cat.id !== 'tat-ca' && (
                                                <button onClick={() => { setEditingCatId(cat.id); setEditingCatLabel(cat.label); }}
                                                    className="p-1.5 rounded-lg hover:bg-admin-primary-50 text-admin-primary-500 transition-colors">
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDeleteCategory(cat)}
                                                disabled={cat.isDefault}
                                                className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                                title={cat.isDefault ? 'Danh mục mặc định, không thể xóa' : 'Xóa'}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <p className="text-xs text-gray-400">
                        💡 Danh mục có nhãn <span className="text-blue-600 font-bold">Mặc định</span> không thể bị xóa.
                    </p>
                </div>
            )}

            {/* ── FORM MODAL BÀI VIẾT ─────────────────────────────────────────── */}
            {showArticleForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={() => setShowArticleForm(false)} />
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 overflow-hidden max-h-[90vh] flex flex-col">

                        {/* Modal header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
                            <h2 className="text-lg font-bold text-gray-900">
                                {editingId ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}
                            </h2>
                            <button onClick={() => setShowArticleForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Preview ảnh */}
                        {form.image && (
                            <div className="px-6 pt-4 shrink-0">
                                <div className="relative h-32 rounded-xl overflow-hidden">
                                    <img src={form.image} alt="" className="w-full h-full object-cover"
                                        onError={e => (e.target.src = 'https://placehold.co/800x300?text=Error')} />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                                    <p className="absolute bottom-2 left-3 text-white font-bold text-sm truncate pr-4">{form.title || 'Tiêu đề bài viết'}</p>
                                </div>
                            </div>
                        )}

                        {/* Fields */}
                        <div className="px-6 py-4 grid grid-cols-2 gap-4 overflow-y-auto flex-1">

                            {/* Danh mục */}
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Danh mục *</label>
                                <select
                                    value={form.categoryId}
                                    onChange={e => setForm(p => ({ ...p, categoryId: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                >
                                    {selectableCategories.map(c => (
                                        <option key={c.id} value={c.id}>{c.label}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Tiêu đề */}
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Tiêu đề *</label>
                                <input type="text" placeholder="Tiêu đề bài viết..."
                                    value={form.title}
                                    onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                />
                            </div>

                            {/* Tóm tắt */}
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Tóm tắt</label>
                                <textarea rows={2} placeholder="Mô tả ngắn về bài viết..."
                                    value={form.excerpt}
                                    onChange={e => setForm(p => ({ ...p, excerpt: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200 resize-none"
                                />
                            </div>

                            {/* URL ảnh */}
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">URL Ảnh</label>
                                <div className="flex gap-2">
                                    <input type="text" placeholder="https://images.unsplash.com/..."
                                        value={form.image}
                                        onChange={e => setForm(p => ({ ...p, image: e.target.value }))}
                                        className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                    />
                                    
                                    <label className={`flex items-center justify-center px-4 py-2 border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl cursor-pointer transition-colors ${uploadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} />
                                        {uploadingImage ? <span className="text-xs font-semibold">...</span> : <ImageIcon className="w-4 h-4" />}
                                    </label>

                                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-gray-200 shrink-0 flex items-center justify-center bg-gray-50">
                                        {form.image
                                            ? <img src={form.image} alt="" className="w-full h-full object-cover" onError={e => (e.target.style.display = 'none')} />
                                            : <ImageIcon className="w-4 h-4 text-gray-300" />
                                        }
                                    </div>
                                </div>
                            </div>

                            {/* Tác giả + Thời gian đọc */}
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Tác giả</label>
                                <input type="text" placeholder="Nguyễn Văn A"
                                    value={form.author}
                                    onChange={e => setForm(p => ({ ...p, author: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Thời gian đọc</label>
                                <input type="text" placeholder="5 phút đọc"
                                    value={form.readTime}
                                    onChange={e => setForm(p => ({ ...p, readTime: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                />
                            </div>

                            {/* Ngày đăng */}
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Ngày đăng</label>
                                <input type="text" placeholder="20/03/2026"
                                    value={form.date}
                                    onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                />
                            </div>

                            {/* Toggles */}
                            <div className="flex flex-col gap-3 justify-center">
                                {[
                                    { field: 'active', label: 'Hiển thị bài viết', onColor: 'bg-green-500' },
                                    { field: 'featured', label: 'Đánh dấu nổi bật', onColor: 'bg-amber-400' },
                                ].map(({ field, label, onColor }) => (
                                    <div key={field} className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setForm(p => ({ ...p, [field]: !p[field] }))}
                                            className={`relative w-10 h-5 rounded-full transition-colors ${form[field] ? onColor : 'bg-gray-200'}`}
                                        >
                                            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form[field] ? 'translate-x-5' : ''}`} />
                                        </button>
                                        <span className="text-xs text-gray-600">{label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Footer actions */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 shrink-0">
                            <button onClick={() => setShowArticleForm(false)}
                                className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                                Huỷ
                            </button>
                            <button onClick={handleSaveArticle}
                                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-sm font-semibold shadow-sm hover:shadow-md hover:opacity-95 transition-all">
                                {editingId ? 'Cập nhật' : 'Thêm bài viết'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NewsManagePage;

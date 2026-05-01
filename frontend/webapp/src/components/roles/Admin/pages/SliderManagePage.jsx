import React, { useState, useEffect } from 'react';
import { sliderService } from '../../../../services/sliderService';
import { menuAPI } from '../../../../services/menuAPI';
import { useAuth } from '../../../../context/AuthContext';
import {
    Plus, Trash2, Edit3, Eye, EyeOff, RotateCcw,
    GripVertical, ChevronUp, ChevronDown, Check, X, Image
} from 'lucide-react';

const EMPTY_FORM = {
    title: '',
    subtitle: '',
    description: '',
    image: '',
    badge: '',
    cta: 'Khám phá ngay',
    ctaScroll: 'MAIN COURSES',
    active: true,
};

const SECTION_OPTIONS = ['STARTERS', 'MAIN COURSES', 'PIZZAS', 'DESSERTS', 'COCKTAILS'];

// ─── Preview card ─────────────────────────────────────────────────────────────
const SlidePreview = ({ slide }) => (
    <div className="relative h-36 rounded-xl overflow-hidden group">
        <img
            src={slide.image || 'https://placehold.co/800x400?text=No+Image'}
            alt={slide.title}
            className="w-full h-full object-cover"
            onError={e => (e.target.src = 'https://placehold.co/800x400?text=Error')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3">
            {slide.badge && (
                <span className="text-[10px] font-bold uppercase tracking-widest text-orange-300 bg-black/40 px-2 py-0.5 rounded-full">
                    {slide.badge}
                </span>
            )}
            <p className="text-white font-bold text-sm mt-1 leading-tight truncate">{slide.title || 'Tiêu đề slide'}</p>
            <p className="text-gray-300 text-xs truncate">{slide.subtitle}</p>
        </div>
    </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────
const SliderManagePage = () => {
    const { user } = useAuth();
    const [slides, setSlides] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [showForm, setShowForm] = useState(false);
    const [toast, setToast] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);

    const reload = async () => setSlides(await sliderService.getAll());

    useEffect(() => { reload(); }, []);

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
            showToast('Lỗi khi tải ảnh lên!', 'error');
        } finally {
            setUploadingImage(false);
        }
    };

    const handleOpenAdd = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setShowForm(true);
    };

    const handleOpenEdit = (slide) => {
        setEditingId(slide.id);
        setForm({ ...slide });
        setShowForm(true);
    };

    const handleSave = async () => {
        if (uploadingImage) return showToast('Đang tải ảnh lên, vui lòng đợi...', 'info');
        if (!form.title?.trim()) return showToast('Vui lòng nhập tiêu đề!', 'error');
        if (!form.image?.trim()) return showToast('Vui lòng nhập hoặc tải ảnh lên!', 'error');
        
        try {
            // Lấy authorId từ Clerk user (user.id là clerk_id)
            const authorId = user?.id || 'admin';
            const payload = { ...form, authorId };
            
            if (editingId) {
                await sliderService.update(editingId, payload);
                showToast('Cập nhật slide thành công!');
            } else {
                await sliderService.add(payload);
                showToast('Đã thêm slide mới!');
            }
            setShowForm(false);
            setEditingId(null);
            await reload();
        } catch (error) {
            showToast('Lỗi khi lưu slide!', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Xác nhận xoá slide này?')) return;
        await sliderService.remove(id);
        showToast('Đã xoá slide.', 'info');
        await reload();
    };

    const handleToggle = async (id) => {
        const slide = slides.find(s => s.id === id);
        if (slide) await sliderService.toggleActive(id, slide.active);
        await reload();
    };

    const handleMoveUp = async (idx) => {
        if (idx === 0) return;
        const newIds = slides.map(s => s.id);
        [newIds[idx - 1], newIds[idx]] = [newIds[idx], newIds[idx - 1]];
        await sliderService.reorder(newIds);
        await reload();
    };

    const handleMoveDown = async (idx) => {
        if (idx === slides.length - 1) return;
        const newIds = slides.map(s => s.id);
        [newIds[idx], newIds[idx + 1]] = [newIds[idx + 1], newIds[idx]];
        await sliderService.reorder(newIds);
        await reload();
    };

    const handleReset = () => {
        if (!window.confirm('Reset về dữ liệu mặc định? Mọi thay đổi sẽ bị mất.')) return;
        sliderService.reset();
        reload();
        showToast('Đã reset về mặc định!', 'info');
    };

    return (
        <div className="space-y-6 font-['Inter',system-ui,sans-serif]">

            {/* Toast */}
            {toast && (
                <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold flex items-center gap-2 animate-fade-in transition-all ${toast.type === 'error' ? 'bg-red-500 text-white' : toast.type === 'info' ? 'bg-gray-800 text-white' : 'bg-green-500 text-white'}`}>
                    {toast.type === 'error' ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                    {toast.msg}
                </div>
            )}

            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Quản lý Slider Menu</h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Thêm, chỉnh sửa và sắp xếp các slide hiển thị ở trang{' '}
                        <a href="/menu" target="_blank" className="text-admin-primary-600 hover:underline font-medium">/menu</a>
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all"
                    >
                        <RotateCcw className="w-4 h-4" /> Reset mặc định
                    </button>
                    <button
                        onClick={handleOpenAdd}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-sm font-semibold shadow-md hover:shadow-lg hover:opacity-95 transition-all"
                    >
                        <Plus className="w-4 h-4" /> Thêm slide
                    </button>
                </div>
            </div>

            {/* Slide list */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {slides.map((slide, idx) => (
                    <div
                        key={slide.id}
                        className={`bg-white rounded-2xl shadow-sm border transition-all ${slide.active ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}
                    >
                        <SlidePreview slide={slide} />

                        <div className="p-4 space-y-2">
                            {/* Title + badge */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="font-bold text-gray-900 truncate">{slide.title}</p>
                                    <p className="text-xs text-gray-500 truncate">{slide.subtitle}</p>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${slide.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                    {slide.active ? 'Hiện' : 'Ẩn'}
                                </span>
                            </div>

                            <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">{slide.description}</p>

                            <div className="flex items-center gap-1 text-xs text-gray-500">
                                <span className="bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full font-medium">{slide.badge}</span>
                                <span className="ml-1">→ {slide.ctaScroll}</span>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1 pt-2 border-t border-gray-50">
                                {/* Reorder */}
                                <button onClick={() => handleMoveUp(idx)} disabled={idx === 0}
                                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30 transition-colors"
                                    title="Lên">
                                    <ChevronUp className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleMoveDown(idx)} disabled={idx === slides.length - 1}
                                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30 transition-colors"
                                    title="Xuống">
                                    <ChevronDown className="w-4 h-4" />
                                </button>

                                <span className="flex-1" />

                                {/* Toggle active */}
                                <button onClick={() => handleToggle(slide.id)}
                                    className={`p-1.5 rounded-lg transition-colors ${slide.active ? 'hover:bg-amber-50 text-amber-500' : 'hover:bg-green-50 text-green-500'}`}
                                    title={slide.active ? 'Ẩn slide' : 'Hiện slide'}>
                                    {slide.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>

                                {/* Edit */}
                                <button onClick={() => handleOpenEdit(slide)}
                                    className="p-1.5 rounded-lg hover:bg-admin-primary-50 text-admin-primary-500 transition-colors"
                                    title="Chỉnh sửa">
                                    <Edit3 className="w-4 h-4" />
                                </button>

                                {/* Delete */}
                                <button onClick={() => handleDelete(slide.id)}
                                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                                    title="Xoá">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}

                {/* Add placeholder */}
                <button
                    onClick={handleOpenAdd}
                    className="border-2 border-dashed border-gray-200 rounded-2xl h-full min-h-[280px] flex flex-col items-center justify-center gap-3 text-gray-400 hover:border-admin-primary-300 hover:text-admin-primary-500 hover:bg-admin-primary-50/40 transition-all"
                >
                    <Plus className="w-8 h-8" />
                    <span className="text-sm font-medium">Thêm slide mới</span>
                </button>
            </div>

            {/* ── FORM MODAL ────────────────────────────────── */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 overflow-hidden">

                        {/* Modal header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                            <h2 className="text-lg font-bold text-gray-900">
                                {editingId ? 'Chỉnh sửa slide' : 'Thêm slide mới'}
                            </h2>
                            <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Preview */}
                        <div className="px-6 pt-4">
                            <SlidePreview slide={form} />
                        </div>

                        {/* Form fields */}
                        <div className="px-6 py-4 grid grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto">

                            {[
                                { key: 'title', label: 'Tiêu đề chính *', placeholder: 'Tinh Hoa Ẩm Thực' },
                                { key: 'subtitle', label: 'Tiêu đề phụ', placeholder: 'Refined Culinary Artistry' },
                                { key: 'badge', label: 'Badge (nhãn nhỏ)', placeholder: "Chef's Special" },
                                { key: 'cta', label: 'Text nút CTA', placeholder: 'Khám phá ngay' },
                            ].map(f => (
                                <div key={f.key}>
                                    <label className="text-xs font-semibold text-gray-600 mb-1 block">{f.label}</label>
                                    <input
                                        type="text"
                                        placeholder={f.placeholder}
                                        value={form[f.key] || ''}
                                        onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                    />
                                </div>
                            ))}

                            {/* Description */}
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Mô tả</label>
                                <textarea
                                    rows={2}
                                    placeholder="Mô tả ngắn về slide..."
                                    value={form.description || ''}
                                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200 resize-none"
                                />
                            </div>

                            {/* Image URL */}
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">URL Ảnh *</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="https://images.unsplash.com/..."
                                        value={form.image || ''}
                                        onChange={e => setForm(p => ({ ...p, image: e.target.value }))}
                                        className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                    />
                                    
                                    <label className={`flex items-center justify-center px-4 py-2 border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl cursor-pointer transition-colors ${uploadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} />
                                        {uploadingImage ? <span className="text-xs font-semibold">...</span> : <Image className="w-4 h-4" />}
                                    </label>

                                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0">
                                        <img src={form.image} alt="" className="w-full h-full object-cover"
                                            onError={e => (e.target.src = 'https://placehold.co/40x40?text=?')} />
                                    </div>
                                </div>
                            </div>

                            {/* Scroll target */}
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Cuộn đến mục</label>
                                <select
                                    value={form.ctaScroll || ''}
                                    onChange={e => setForm(p => ({ ...p, ctaScroll: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-admin-primary-200"
                                >
                                    {SECTION_OPTIONS.map(o => (
                                        <option key={o} value={o}>{o}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Active toggle */}
                            <div className="flex items-center gap-3 pt-2">
                                <label className="text-xs font-semibold text-gray-600">Hiển thị:</label>
                                <button
                                    type="button"
                                    onClick={() => setForm(p => ({ ...p, active: !p.active }))}
                                    className={`relative w-10 h-5 rounded-full transition-colors ${form.active ? 'bg-admin-primary-500' : 'bg-gray-200'}`}
                                >
                                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.active ? 'translate-x-5' : ''}`} />
                                </button>
                                <span className="text-sm text-gray-600">{form.active ? 'Đang hiện' : 'Đang ẩn'}</span>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
                            <button onClick={() => setShowForm(false)}
                                className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                                Huỷ
                            </button>
                            <button onClick={handleSave}
                                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-admin-primary-500 to-admin-primary-600 text-white text-sm font-semibold shadow-sm hover:shadow-md hover:opacity-95 transition-all">
                                {editingId ? 'Cập nhật' : 'Thêm slide'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SliderManagePage;

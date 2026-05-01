import axios from 'axios';

// ─── News Service ───────────────────────────────────────────────
const CATEGORIES_KEY = 'cf_news_categories';
const DEFAULT_CATEGORIES = [
  { id: 'tat-ca',          label: 'Tất Cả',         isDefault: true  },
  { id: 'am-thuc',         label: 'Ẩm Thực',        isDefault: false },
  { id: 'suc-khoe',        label: 'Sức Khỏe',       isDefault: false },
  { id: 'phong-cach-song', label: 'Phong Cách Sống', isDefault: false },
  { id: 'xu-huong',        label: 'Xu Hướng',       isDefault: true  },
  { id: 'dau-bep',         label: 'Đầu Bếp',        isDefault: false },
]; 

export const newsCategoryService = {
  getAll() {
    try {
      const raw = localStorage.getItem(CATEGORIES_KEY);
      if (!raw) return [...DEFAULT_CATEGORIES];
      return JSON.parse(raw);
    } catch { return [...DEFAULT_CATEGORIES]; }
  },
  add(label) {
    const cats = this.getAll();
    const id = label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const newCat = { id: `${id}-${Date.now()}`, label, isDefault: false };
    cats.push(newCat);
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
    return newCat;
  },
  remove(id) {
    const cats = this.getAll().filter(c => c.id !== id);
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
  },
  update(id, label) {
    const cats = this.getAll();
    const idx = cats.findIndex(c => c.id === id);
    if (idx !== -1) Object.assign(cats[idx], { label });
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
  },
  reset() { localStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES)); },
};

// ─── Backend Article Service ───────────────────────────────────────────

const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/news/articles`,
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const newsArticleService = {
  async getAll() {
    try {
      const res = await api.get('');
      const data = res.data.result || [];
      return data.map(this._mapToFrontend);
    } catch (e) { console.error(e); return []; }
  },

  async getById(id) {
    try {
      const res = await api.get(`/${id}`);
      return this._mapToFrontend(res.data.result);
    } catch (e) { console.error(e); return null; }
  },

  async getByCategory(categoryId) {
    const all = await this.getAll();
    if (categoryId === 'tat-ca') return all;
    return all.filter(a => a.categoryId === categoryId);
  },

  async getActive() {
    try {
      const res = await api.get('', { params: { isActiveOnly: true } });
      return (res.data.result || []).map(this._mapToFrontend);
    } catch (e) { console.error(e); return []; }
  },

  async incrementViewCount(id) {
    try {
      const res = await api.post(`/${id}/view`);
      return this._mapToFrontend(res.data.result);
    } catch (e) { console.error(e); return null; }
  },

  async add(article) {
    // Map frontend fields to backend
    // Since backend News doesn't have readTime, views, featured, categoryId explicitly, 
    // we can stringify them into the content field for now mapping as a JSON
    const contentPayload = JSON.stringify({
        text: article.excerpt || article.content,
        categoryId: article.categoryId,
        readTime: article.readTime,
        featured: article.featured
    });

    const res = await api.post('', {
        title: article.title,
        content: contentPayload,
        thumbnailUrl: article.image,
        authorId: article.authorId,
        isActive: article.active
    });
    return this._mapToFrontend(res.data.result);
  },

  async update(id, article) {
    const contentPayload = JSON.stringify({
        text: article.excerpt || article.content,
        categoryId: article.categoryId,
        readTime: article.readTime,
        featured: article.featured
    });

    const res = await api.put(`/${id}`, {
        title: article.title,
        content: contentPayload,
        thumbnailUrl: article.image,
        authorId: article.authorId,
        isActive: article.active
    });
    return this._mapToFrontend(res.data.result);
  },

  async remove(id) {
    await api.delete(`/${id}`);
  },

  async toggleActive(id, currentActive) {
    // Need to get first to update, but we can just use the update method with partial data if backend supports it.
    // Our backend requires full payload based on SliderService/NewsService updating logic (nulls are ignored properly).
    await api.put(`/${id}`, { isActive: !currentActive });
  },

  async toggleFeatured(id, currentFeatured, article) {
    const contentPayload = JSON.stringify({
        text: article.excerpt || article.content,
        categoryId: article.categoryId,
        readTime: article.readTime,
        featured: !currentFeatured
    });
    await api.put(`/${id}`, { content: contentPayload });
  },

  _mapToFrontend(backendData) {
      let parsedContent = {};
      try { parsedContent = JSON.parse(backendData.content || '{}'); } catch(e) {}
      
      return {
          id: backendData.id,
          title: backendData.title,
          excerpt: parsedContent.text || '',
          content: parsedContent.text || '',
          categoryId: parsedContent.categoryId || 'am-thuc',
          image: backendData.thumbnailUrl,
          author: backendData.authorId,
          authorId: backendData.authorId,
          readTime: parsedContent.readTime || '5 phút đọc',
          date: backendData.publishedAt ? new Date(backendData.publishedAt).toLocaleDateString('vi-VN') : new Date().toLocaleDateString('vi-VN'),
          views: backendData.viewCount || 0,
          featured: parsedContent.featured || false,
          active: backendData.isActive,
          order: 0 // Default order
      };
  }
};

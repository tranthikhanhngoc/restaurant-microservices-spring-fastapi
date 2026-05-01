import axios from 'axios';

const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/news/sliders`,
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const sliderService = {
  async getAll() {
    try {
      const res = await api.get('');
      const data = res.data.result || [];
      return data.map(this._mapToFrontend).sort((a, b) => a.order - b.order);
    } catch (e) { console.error(e); return []; }
  },
  
  async getActive() {
    try {
      const res = await api.get('', { params: { isActiveOnly: true } });
      const data = res.data.result || [];
      return data.map(this._mapToFrontend).sort((a, b) => a.order - b.order);
    } catch (e) { console.error(e); return []; }
  },

  async add(slide) {
    const res = await api.post('', {
      title: slide.title,
      description: slide.description,
      imageUrl: slide.image,
      redirectUrl: slide.ctaScroll, // Map to redirectUrl
      isActive: slide.active,
      orderIndex: slide.order,
      authorId: slide.authorId // Pass authorId from frontend
    });
    return res.data.result;
  },

  async update(id, slide) {
    const res = await api.put(`/${id}`, {
      title: slide.title,
      description: slide.description,
      imageUrl: slide.image,
      redirectUrl: slide.ctaScroll,
      isActive: slide.active,
      orderIndex: slide.order,
      authorId: slide.authorId
    });
    return res.data.result;
  },

  async remove(id) {
    await api.delete(`/${id}`);
  },

  async toggleActive(id, currentActive) {
    return this.update(id, { active: !currentActive });
  },

  async reorder(ids) {
    // Backend expects orderIndex to be updated per slide
    await Promise.all(ids.map(async (id, index) => {
        try {
            await api.put(`/${id}`, { orderIndex: index });
        } catch (e) { console.error(e); }
    }));
  },

  _mapToFrontend(backendData) {
      return {
          id: backendData.id,
          title: backendData.title,
          subtitle: '', // Backend doesn't have subtitle, we keep it empty
          description: backendData.description,
          image: backendData.imageUrl,
          badge: '', // Backend doesn't have badge natively unless packed
          cta: 'Khám phá ngay', // Static for now, or you can map from somewhere
          ctaScroll: backendData.redirectUrl,
          active: backendData.isActive,
          order: backendData.orderIndex,
          authorId: backendData.authorId,
      };
  }
};

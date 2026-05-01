import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Eye, ArrowLeft, User } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { newsArticleService } from '../services/newsService';

const IMG_FALLBACKS = [
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80',
  'https://images.unsplash.com/photo-1555126634-323283e090fa?w=800&q=80',
  'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=80',
];

const NewsDetailPage = () => {
  const { id } = useParams();
  const { isDark } = useTheme();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticle = async () => {
      setLoading(true);
      const data = await newsArticleService.getById(id);
      if (data) {
        setArticle(data);
        // Tăng lượt xem
        newsArticleService.incrementViewCount(id);
      }
      setLoading(false);
    };
    fetchArticle();
  }, [id]);

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-gray-950' : 'bg-white'}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center gap-4 ${isDark ? 'bg-gray-950 text-white' : 'bg-white text-gray-900'}`}>
        <h1 className="text-3xl font-black">Không tìm thấy bài viết</h1>
        <Link to="/news" className="text-red-500 font-bold hover:underline flex items-center gap-2">
          <ArrowLeft size={16} /> Quay lại trang tin tức
        </Link>
      </div>
    );
  }

  const heroImage = article.image || IMG_FALLBACKS[0];

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'bg-gray-950 text-white' : 'bg-white text-gray-900'}`}>

      {/* Hero image */}
      <div className="relative w-full h-[340px] md:h-[440px] overflow-hidden">
        <img src={heroImage} alt={article.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 max-w-[860px] mx-auto px-6 pb-8">
          <Link to="/news" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white text-xs font-bold uppercase tracking-widest mb-4 transition-colors">
            <ArrowLeft size={14} /> Tin Tức
          </Link>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl md:text-4xl font-black font-serif leading-tight text-white"
          >
            {article.title}
          </motion.h1>
        </div>
      </div>

      {/* Article content */}
      <div className="max-w-[860px] mx-auto px-6 py-10">

        {/* Meta bar */}
        <motion.div
          initial={{ opacity: 0.5, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`flex flex-wrap items-center gap-4 pb-6 mb-8 border-b text-sm ${isDark ? 'border-gray-800 text-gray-400' : 'border-gray-200 text-gray-500'}`}
        >
          <span className="flex items-center gap-1.5">
            <User size={14} className="text-red-500" />
            <span className="font-semibold">{article.author || 'Admin'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={14} /> {article.date}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={14} /> {article.readTime}
          </span>
          <span className="flex items-center gap-1.5">
            <Eye size={14} /> {article.views} lượt xem
          </span>
        </motion.div>

        {/* Body */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`prose prose-lg max-w-none ${isDark ? 'prose-invert' : ''}`}
          style={{ lineHeight: '1.9' }}
        >
          {/* Render each paragraph */}
          {(article.content || article.excerpt || '').split('\n').map((paragraph, i) => (
            paragraph.trim() ? <p key={i} className={`mb-4 text-base leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{paragraph}</p> : null
          ))}
        </motion.div>

        {/* Back button */}
        <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-800">
          <Link
            to="/news"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest border transition-colors hover:bg-red-500 hover:text-white hover:border-red-500"
            style={{ borderColor: isDark ? '#374151' : '#d1d5db', color: isDark ? '#d1d5db' : '#374151' }}
          >
            <ArrowLeft size={14} /> Quay lại trang tin tức
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NewsDetailPage;

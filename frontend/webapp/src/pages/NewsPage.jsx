// src/pages/NewsPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Eye, TrendingUp, Hash, ArrowRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

import { newsArticleService, newsCategoryService } from '../services/newsService';

// ─── STATIC DATA (Tags & Image Fallbacks) ──────────────────────────────────────

const TAGS = ['#PhởBò', '#ẨmThựcViệt', '#BánhMì', '#Cơm', '#NấuĂn', '#Dessert', '#CàPhê', '#AnLành'];

const IMG_FALLBACKS = [
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80',
  'https://images.unsplash.com/photo-1555126634-323283e090fa?w=800&q=80',
  'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=80',
];

const getImg = (idx) => IMG_FALLBACKS[idx % IMG_FALLBACKS.length];

// ─── SHARED SUB-COMPONENTS ────────────────────────────────────────────────────
const CategoryBadge = ({ category, small }) => (
  <span className={`inline-block font-bold uppercase tracking-widest text-red-500 border-b-2 border-red-500 ${small ? 'text-[9px] pb-0.5' : 'text-[10px] pb-0.5'}`}>
    {category}
  </span>
);

const ReadMeta = ({ date, readTime, views, isDark, small }) => (
  <div className={`flex items-center gap-3 ${small ? 'text-[11px]' : 'text-xs'} ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
    <span className="flex items-center gap-1"><Clock size={10} />{date}</span>
    <span className="flex items-center gap-1"><Clock size={10} />{readTime}</span>
    {views && <span className="flex items-center gap-1"><Eye size={10} />{views}</span>}
  </div>
);

const NewsPage = () => {
  const { isDark } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(() => searchParams.get('cat') || 'tat-ca');
  const [allArticles, setAllArticles] = useState([]);

  React.useEffect(() => {
    const cats = newsCategoryService.getAll();
    setCategories(cats);
    
    const fetchArticles = async () => {
      const active = await newsArticleService.getActive();
      setAllArticles(active);
    };
    fetchArticles();
  }, []);

  const navigate = useNavigate();

  // Sắp xếp theo lượt xem cao nhất
  const sortedByViews = [...allArticles].sort((a, b) => (b.views || 0) - (a.views || 0));

  // Bài nổi bật = 3 bài có view cao nhất
  const featuredArticle = sortedByViews[0] || null;
  const nonFeatured = allArticles.filter(a => a.id !== featuredArticle?.id);
  const sideArticles = sortedByViews.slice(1, 3).length > 0 ? sortedByViews.slice(1, 3) : nonFeatured.slice(0, 2);
  const mainArticles = nonFeatured.filter(a => !sideArticles.find(s => s.id === a.id)).map((a, i) => ({ ...a, size: i === 0 ? 'large' : 'medium' }));
  const trendingArticles = sortedByViews.slice(0, 5);

  const displayArticles = activeCategory === 'tat-ca' ? mainArticles : allArticles.filter(a => a.categoryId === activeCategory);

  const getCategoryLabel = (id) => categories.find(c => c.id === id)?.label || 'Tin Tức';

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'bg-gray-950 text-white' : 'bg-white text-gray-900'}`}>

      {/* ── PAGE HEADER – LEFT ALIGNED ── */}
      <div className={`border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10">

          {/* Breadcrumb */}
          <div className={`flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest mb-6 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            <span>Certified Flavor</span>
            <span>/</span>
            <span className="text-red-500">Tin Tức</span>
          </div>

          <div className="flex items-start gap-5">
            {/* Vertical accent bar */}
            <div className="hidden sm:block w-1.5 self-stretch rounded-full bg-gradient-to-b from-red-500 to-rose-300 shrink-0" />

            <div>
              <h1 className={`text-4xl md:text-5xl lg:text-6xl font-black font-serif tracking-tight leading-none mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Tin Tức <span className="text-red-500 italic">&amp; Câu Chuyện</span>
              </h1>
              <p className={`text-sm leading-relaxed max-w-xl ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Khám phá thế giới ẩm thực, phong cách sống và những câu chuyện đặc sắc từ đội ngũ Certified Flavor.
              </p>
              {/* Meta row */}
              <div className="flex items-center gap-4 mt-4 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>
                  <Clock size={11} className="text-red-500" />
                  Cập nhật liên tục
                </span>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'}`}>
                  {allArticles.length} bài viết
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── CATEGORY TABS ── */}
      <div className={`sticky top-[56px] z-30 border-b backdrop-blur-md ${isDark ? 'bg-gray-950/90 border-gray-800' : 'bg-white/90 border-gray-200'}`}>
        <div className="max-w-[1280px] mx-auto px-5 md:px-10">
          <div className="flex items-center gap-0 overflow-x-auto scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { setActiveCategory(cat.id); setSearchParams(cat.id === 'tat-ca' ? {} : { cat: cat.id }); }}
                className={`relative shrink-0 px-4 py-3.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                  activeCategory === cat.id
                    ? 'text-red-500'
                    : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {cat.label}
                {activeCategory === cat.id && (
                  <motion.div layoutId="cat-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10">
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-10">

          {/* MAIN */}
          <div>
            {/* FEATURED HERO */}
            <AnimatePresence mode="wait">
              {activeCategory === 'tat-ca' && featuredArticle && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-10">
                  <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-0 rounded-2xl overflow-hidden shadow-xl">
                    {/* Big image */}
                    <Link to={`/news/${featuredArticle.id}`} className="relative group overflow-hidden min-h-[300px] block">
                      <img src={featuredArticle.image || getImg(0)} alt={featuredArticle.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute bottom-0 left-0 p-6 text-white">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-2 py-0.5 bg-red-500 text-white text-[9px] font-black uppercase tracking-widest rounded">NỔI BẬT</span>
                          <span className="text-[10px] font-bold text-red-300 uppercase tracking-widest border-b border-red-400">{getCategoryLabel(featuredArticle.categoryId)}</span>
                        </div>
                        <h2 className="text-xl md:text-2xl font-black leading-tight mb-2 font-serif">{featuredArticle.title}</h2>
                        <p className="text-xs text-gray-300 leading-relaxed line-clamp-2 mb-3">{featuredArticle.excerpt}</p>
                        <div className="flex items-center gap-3 text-[11px] text-gray-400">
                          <span>{featuredArticle.author}</span><span>·</span><span>{featuredArticle.date}</span><span>·</span><span>{featuredArticle.readTime}</span><span>·</span><span><Eye size={10} className="inline" /> {featuredArticle.views}</span>
                        </div>
                      </div>
                    </Link>

                    {/* Side stack */}
                    <div className={`flex flex-col divide-y ${isDark ? 'divide-gray-700 bg-gray-900' : 'divide-gray-100 bg-gray-50'}`}>
                      {sideArticles.map((art, i) => (
                        <Link key={art.id} to={`/news/${art.id}`} className="flex gap-3 p-4 group cursor-pointer hover:bg-red-50/40 dark:hover:bg-white/5 transition-colors">
                          <div className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden">
                            <img src={art.image || getImg(i + 1)} alt={art.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          </div>
                          <div className="flex flex-col justify-center gap-1 min-w-0">
                            <CategoryBadge category={getCategoryLabel(art.categoryId)} small />
                            <p className={`text-[13px] font-bold leading-snug line-clamp-2 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{art.title}</p>
                            <ReadMeta date={art.date} readTime={art.readTime} views={art.views} isDark={isDark} small />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Section divider */}
            {activeCategory === 'tat-ca' && (
              <div className="flex items-center gap-4 mb-8">
                <h2 className={`text-xs font-black uppercase tracking-[4px] shrink-0 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bài Viết Mới Nhất</h2>
                <div className={`flex-1 h-px ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`} />
              </div>
            )}

            {/* ARTICLE GRID */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-6"
              >
                {displayArticles.map((article, i) => (
                  <motion.div
                    key={article.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => navigate(`/news/${article.id}`)}
                    className={`group cursor-pointer rounded-xl overflow-hidden border transition-shadow hover:shadow-lg ${
                      isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-white'
                    } ${article.size === 'large' ? 'sm:col-span-2' : ''}`}
                  >
                    {article.size === 'large' ? (
                      <div className="grid sm:grid-cols-2">
                        <div className="relative aspect-[16/10] overflow-hidden">
                          <img src={article.image || getImg(i)} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent sm:block hidden" />
                        </div>
                        <div className="p-6 flex flex-col justify-center gap-3">
                          <CategoryBadge category={getCategoryLabel(article.categoryId)} />
                          <h3 className={`text-xl font-black leading-tight font-serif ${isDark ? 'text-white' : 'text-gray-900'}`}>{article.title}</h3>
                          <p className={`text-sm leading-relaxed line-clamp-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{article.excerpt}</p>
                          <ReadMeta date={article.date} readTime={article.readTime} views={article.views} isDark={isDark} />
                          <span className="flex items-center gap-1.5 text-red-500 text-xs font-bold uppercase tracking-widest mt-1 group-hover:gap-3 transition-all">
                            Đọc ngay <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="relative aspect-[16/10] overflow-hidden">
                          <img src={article.image || getImg(i)} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                          <div className="absolute top-3 left-3">
                            <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-widest rounded ${isDark ? 'bg-gray-900/80 text-red-400' : 'bg-white/90 text-red-500'}`}>{getCategoryLabel(article.categoryId)}</span>
                          </div>
                        </div>
                        <div className="p-4 flex flex-col gap-2">
                          <h3 className={`text-sm font-black leading-snug font-serif line-clamp-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{article.title}</h3>
                          <p className={`text-xs leading-relaxed line-clamp-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{article.excerpt}</p>
                          <ReadMeta date={article.date} readTime={article.readTime} views={article.views} isDark={isDark} small />
                        </div>
                      </>
                    )}
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>

            {/* Load more */}
            <div className="mt-10 flex justify-start">
              <button className={`px-8 py-3 border rounded-full text-xs font-black uppercase tracking-widest transition-colors ${
                isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}>
                Xem Thêm Bài Viết
              </button>
            </div>
          </div>

          {/* ── SIDEBAR ── */}
          <aside className="space-y-8">

            {/* Trending */}
            <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-gray-50'}`}>
              <div className={`flex items-center gap-2 px-5 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <TrendingUp size={14} className="text-red-500" />
                <h3 className="text-[10px] font-black uppercase tracking-[4px]">Đang Thịnh Hành</h3>
              </div>
              <div className="divide-y divide-inherit">
                {trendingArticles.map((item, i) => (
                  <Link key={item.id} to={`/news/${item.id}`} className="flex items-start gap-3 px-5 py-3.5 cursor-pointer transition-colors hover:bg-red-50/40 dark:hover:bg-white/5">
                    <span className="text-2xl font-black text-red-500/30 leading-none shrink-0 w-6 text-center">{i + 1}</span>
                    <div>
                      <p className={`text-xs font-bold leading-snug line-clamp-2 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{item.title}</p>
                      <div className={`flex items-center gap-1 mt-1 text-[10px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        <Eye size={9} />{item.views || '0'} lượt xem
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Tags cloud */}
            <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-gray-50'}`}>
              <div className={`flex items-center gap-2 px-5 py-4 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <Hash size={14} className="text-red-500" />
                <h3 className="text-[10px] font-black uppercase tracking-[4px]">Chủ Đề Nổi Bật</h3>
              </div>
              <div className="p-4 flex flex-wrap gap-2">
                {TAGS.map((tag) => (
                  <button key={tag} className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                    isDark
                      ? 'bg-gray-800 text-gray-300 hover:bg-red-500/20 hover:text-red-400'
                      : 'bg-white border border-gray-200 text-gray-600 hover:border-red-300 hover:text-red-500 hover:bg-red-50'
                  }`}>{tag}</button>
                ))}
              </div>
            </div>

            {/* Newsletter */}
            {/* <div className="rounded-xl overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-red-600 to-rose-800" />
              <div className="relative p-6 text-white">
                <p className="text-[9px] font-black uppercase tracking-[5px] text-red-200 mb-2">Bản Tin</p>
                <h3 className="text-lg font-black font-serif leading-tight mb-2">Nhận Ngay Công Thức<br />Mỗi Tuần</h3>
                <p className="text-xs text-red-100/80 mb-4 leading-relaxed">Đăng ký để nhận công thức nấu ăn và tin tức ẩm thực mới nhất mỗi thứ Hai.</p>
                <input type="email" placeholder="Email của bạn..." className="w-full px-3 py-2.5 rounded-lg text-xs text-gray-800 mb-2 outline-none focus:ring-2 focus:ring-white/50" />
                <button className="w-full py-2.5 bg-white text-red-600 text-xs font-black uppercase tracking-widest rounded-lg hover:bg-red-50 transition-colors">
                  Đăng Ký Ngay
                </button>
              </div>
            </div> */}

          </aside>
        </div>
      </div>
    </div>
  );
};

export default NewsPage;

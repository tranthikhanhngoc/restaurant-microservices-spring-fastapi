import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { sliderService } from '../../services/sliderService';

const AUTO_PLAY_MS = 5000;

const MenuSlider = ({ onScrollToSection, height = 'calc(100vh - 64px)' }) => {
    const [slides, setSlides] = useState([]);
    const [current, setCurrent] = useState(0);
    const [direction, setDirection] = useState(1); // 1 = next, -1 = prev
    const [transitioning, setTransitioning] = useState(false);
    const timerRef = useRef(null);

    useEffect(() => {
        const fetchSlides = async () => {
            const active = await sliderService.getActive();
            setSlides(active);
        }
        fetchSlides();
    }, []);

    // ─── Auto play ─────────────────────────────────────────────────────────────
    const startTimer = useCallback(() => {
        clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setDirection(1);
            setTransitioning(true);
            setTimeout(() => {
                setCurrent(prev => (prev + 1) % slides.length);
                setTransitioning(false);
            }, 500);
        }, AUTO_PLAY_MS);
    }, [slides.length]);

    useEffect(() => {
        if (slides.length > 1) startTimer();
        return () => clearInterval(timerRef.current);
    }, [slides.length, startTimer]);

    const goTo = useCallback((idx, dir = 1) => {
        if (transitioning || idx === current) return;
        clearInterval(timerRef.current);
        setDirection(dir);
        setTransitioning(true);
        setTimeout(() => {
            setCurrent(idx);
            setTransitioning(false);
            startTimer();
        }, 500);
    }, [transitioning, current, startTimer]);

    const goPrev = () => {
        const idx = (current - 1 + slides.length) % slides.length;
        goTo(idx, -1);
    };

    const goNext = () => {
        const idx = (current + 1) % slides.length;
        goTo(idx, 1);
    };

    if (slides.length === 0) return null;

    const slide = slides[current];

    return (
        <div className="relative w-full overflow-hidden" style={{ height }}>

            {/* ── Slides ─────────────────────────────────────────────────── */}
            {slides.map((s, i) => (
                <div
                    key={s.id}
                    className="absolute inset-0 transition-all duration-500 ease-in-out"
                    style={{
                        opacity: i === current ? 1 : 0,
                        transform: i === current
                            ? 'translateX(0)'
                            : `translateX(${i < current ? '-60px' : '60px'})`,
                        pointerEvents: i === current ? 'auto' : 'none',
                        zIndex: i === current ? 1 : 0,
                    }}
                >
                    {/* Background image */}
                    <div className="absolute inset-0">
                        <img
                            src={s.image || 'https://placehold.co/1400x480?text=Slide'}
                            alt={s.title}
                            className="w-full h-full object-cover"
                            onError={e => (e.target.src = 'https://placehold.co/1400x480?text=Image+Error')}
                        />
                        {/* Dark overlay gradient */}
                        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                    </div>

                    {/* Content */}
                    <div className="absolute inset-0 flex items-center">
                        <div className="max-w-2xl px-12 md:px-20">
                            {/* Badge */}
                            {s.badge && (
                                <div className="inline-flex items-center gap-2 mb-4">
                                    <span className="w-8 h-px bg-orange-400" />
                                    <span className="text-orange-300 text-xs font-bold uppercase tracking-[0.25em]">
                                        {s.badge}
                                    </span>
                                    <span className="w-8 h-px bg-orange-400" />
                                </div>
                            )}

                            {/* Title */}
                            <h2 className="text-5xl md:text-6xl font-serif font-medium text-white leading-tight mb-3 drop-shadow-lg">
                                {s.title}
                            </h2>

                            {/* Subtitle */}
                            {s.subtitle && (
                                <p className="text-orange-300 text-sm font-bold uppercase tracking-[0.2em] mb-4">
                                    — {s.subtitle}
                                </p>
                            )}

                            {/* Description */}
                            {s.description && (
                                <p className="text-gray-200 text-base leading-relaxed mb-8 max-w-md font-light">
                                    {s.description}
                                </p>
                            )}

                            {/* CTA Button */}
                            {s.cta && (
                                <button
                                    onClick={() => onScrollToSection && onScrollToSection(s.ctaScroll)}
                                    className="group inline-flex items-center gap-3 bg-orange-500 hover:bg-orange-600 text-white px-8 py-3.5 font-bold text-xs uppercase tracking-[0.2em] transition-all duration-300 hover:shadow-lg hover:shadow-orange-500/30 hover:scale-105 active:scale-95"
                                >
                                    {s.cta}
                                    <span className="text-base transition-transform duration-300 group-hover:translate-x-1">→</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            ))}

            {/* ── Navigation Arrows ──────────────────────────────────────── */}
            {slides.length > 1 && (
                <>
                    <button
                        onClick={goPrev}
                        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full flex items-center justify-center bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/25 transition-all duration-200 hover:scale-110"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                        onClick={goNext}
                        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full flex items-center justify-center bg-white/10 backdrop-blur-sm border border-white/20 text-white hover:bg-white/25 transition-all duration-200 hover:scale-110"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </>
            )}

            {/* ── Dots indicator ─────────────────────────────────────────── */}
            {slides.length > 1 && (
                <div className="absolute bottom-6 left-0 right-0 z-10 flex justify-center gap-2">
                    {slides.map((s, i) => (
                        <button
                            key={s.id}
                            onClick={() => goTo(i, i > current ? 1 : -1)}
                            className={`transition-all duration-300 rounded-full ${i === current
                                ? 'w-8 h-2 bg-orange-400'
                                : 'w-2 h-2 bg-white/40 hover:bg-white/70'
                            }`}
                        />
                    ))}
                </div>
            )}

            {/* ── Progress bar (bottom) ──────────────────────────────────── */}
            {slides.length > 1 && (
                <div className="absolute bottom-0 left-0 right-0 z-10 h-0.5 bg-white/10">
                    <div
                        key={current}
                        className="h-full bg-orange-400"
                        style={{
                            animation: `slideProgress ${AUTO_PLAY_MS}ms linear`,
                        }}
                    />
                </div>
            )}

            {/* Inline keyframes for progress animation */}
            <style>{`
                @keyframes slideProgress {
                    from { width: 0%; }
                    to   { width: 100%; }
                }
            `}</style>
        </div>
    );
};

export default MenuSlider;

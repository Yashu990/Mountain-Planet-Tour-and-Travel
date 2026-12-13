// Changing hero photos behind the home-page search bar, like mountainplanetnepal.com:
// each slide has a small coloured line, a big title and an optional "View trip" link.
// The search bar itself is not part of this file and never moves.

import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

export interface HeroSlide {
  img: string;
  eyebrow: string;
  title: string;
  to?: string;
  cta?: string;
}

export const HOME_SLIDES: HeroSlide[] = [
  { img: '/img/mp/hero-sunshine.jpg', eyebrow: 'Chasing sunshine', title: 'When the Sun Kisses the Himalaya', to: '/tour/ghorepani-poon-hill-trek' },
  { img: '/img/mp/hero-annapurna.jpg', eyebrow: 'Walk among giants', title: 'Annapurna Circuit Trek', to: '/tour/annapurna-circuit-trek' },
  { img: '/img/hero/sarangkot-paragliding.jpg', eyebrow: 'Fly with the mountains', title: 'Paragliding over Pokhara', to: '/activities' },
  { img: '/img/hero/phewa-lake.jpg', eyebrow: 'Lakes & snow peaks', title: 'Pokhara, the Jewel of Nepal', to: '/explore?q=pokhara' },
  { img: '/img/mp/hero-bhutan.jpg', eyebrow: 'Land of the Thunder Dragon', title: 'Nepal & Bhutan Tour', to: '/tour/nepal-bhutan-tour' },
  { img: '/img/mp/nagarkot.jpg', eyebrow: 'Golden hour', title: 'Sunrise over the Himalaya', to: '/tour/nepal-tour-10-days' },
  { img: '/img/mp/mardi-himal.jpg', eyebrow: 'Off the beaten path', title: 'Mardi Himal Trek', to: '/tour/mardi-himal-trek' },
];

const DELAY = 6000;

/** Current slide index; moves on every 6 s unless paused or the visitor prefers less motion. */
export function useAutoSlide(count: number, paused: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paused || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => setI((x) => (x + 1) % count), DELAY);
    return () => window.clearTimeout(id);
  }, [i, paused, count]);
  return [i, setI] as const;
}

/** Stacked photos that cross-fade; only the first loads eagerly. */
export function SlideBackdrop({ slides, index, pinRef, still = false }: { slides: HeroSlide[]; index: number; pinRef?: RefObject<HTMLDivElement | null>; still?: boolean }) {
  const [loaded, setLoaded] = useState(1);
  useEffect(() => { const id = window.setTimeout(() => setLoaded(slides.length), 1200); return () => window.clearTimeout(id); }, [slides.length]);
  // while the hero is held on screen (desktop), scrolling slowly zooms the whole photo in; then the page scrolls on
  const calm = useReducedMotion() || still;
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ['start start', 'end end'] });
  const zoom = useTransform(scrollYProgress, [0, 1], [1, 1.25]);
  const dim = useTransform(scrollYProgress, [0.55, 1], [0, 0.3]);
  return (
    <div className="absolute inset-0" aria-hidden>
      <motion.div className="absolute inset-0 origin-center will-change-transform" style={calm ? undefined : { scale: zoom }}>
      {slides.slice(0, Math.max(loaded, index + 1)).map((s, k) => (
        <img key={s.img} src={s.img} alt="" fetchPriority={k === 0 ? 'high' : 'low'} decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] ease-out motion-reduce:transition-none ${k === index ? 'scale-105 opacity-100 duration-[1200ms,7000ms]' : 'scale-100 opacity-0 duration-[1200ms,0ms]'}`} />
      ))}
      </motion.div>
      {!calm && <motion.div className="absolute inset-0 bg-[#0B2236]" style={{ opacity: dim }} />}
      {/* dark at the top and bottom so the title and the search bar stay readable on bright photos */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-[#0E3350]/75" />
      {/* soft shade under the floating menu, part of the photo (no hard edge) */}
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/45 to-transparent" />
      {/* soft shade behind the title, so it reads on snow and bright sky */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_35%_at_50%_45%,rgba(0,0,0,.35),transparent)]" />
    </div>
  );
}

/** Centred eyebrow + title + link for the active slide, with dots to pick a slide. */
export function SlideCaption({ slides, index }: { slides: HeroSlide[]; index: number }) {
  const s = slides[index];
  return (
    <div className="pb-6 pt-2 text-center sm:pb-8">
      {/* fixed height: one- and two-line titles take the same space, so the search bar below never moves */}
      <div key={index} className="flex h-[120px] flex-col items-center justify-end sm:h-[150px] lg:h-[165px]">
        <p className="hero-eyebrow text-[13px] font-bold uppercase tracking-[0.25em] text-[#FFD08A] [text-shadow:0_1px_10px_rgba(0,0,0,.7)] sm:text-[15px]">{s.eyebrow}</p>
        <p className="mx-auto mt-2 line-clamp-2 max-w-4xl text-[30px] font-bold leading-[1.1] text-white drop-shadow-[0_3px_14px_rgba(0,0,0,.45)] sm:text-[44px] lg:text-[54px]">
          {s.title.split(' ').map((w, k) => <span key={k} className="hero-word" style={{ animationDelay: `${0.15 + k * 0.09}s` }}>{w}{' '}</span>)}
        </p>
      </div>
    </div>
  );
}

/** Phones: the same full-screen photo slides under the see-through menu, held while it zooms, with a "Where to?" search. */
export function MobileHero({ slides }: { slides: HeroSlide[] }) {
  const [paused, setPaused] = useState(false);
  const [index] = useAutoSlide(slides.length, paused);
  const [q, setQ] = useState('');
  const pin = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const s = slides[index];
  const go = (e: FormEvent) => {
    e.preventDefault();
    navigate(q.trim() ? `/explore?q=${encodeURIComponent(q.trim())}` : '/explore');
  };
  return (
    <div ref={pin} className="relative h-[150svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#0E3350]">
        <SlideBackdrop slides={slides} index={index} pinRef={pin} />
        {/* text sits above the floating WhatsApp and Ask MP buttons */}
        <div className="absolute inset-x-0 bottom-0 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-8">
          <div key={index} className="min-h-[100px] text-center">
            <p className="hero-eyebrow text-[11.5px] font-bold uppercase tracking-[0.25em] text-[#FFD08A] [text-shadow:0_1px_8px_rgba(0,0,0,.6)] sm:text-[13px]">{s.eyebrow}</p>
            <p className="mx-auto mt-2 line-clamp-2 max-w-xl text-[31px] font-bold leading-[1.1] text-white drop-shadow-[0_3px_12px_rgba(0,0,0,.5)] sm:text-[40px]">
              {s.title.split(' ').map((w, k) => <span key={k} className="hero-word" style={{ animationDelay: `${0.1 + k * 0.08}s` }}>{w}{' '}</span>)}
            </p>
          </div>
          <form role="search" aria-label="Search trips" onSubmit={go} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
            className="hero-rise mx-auto mt-4 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-[0_10px_24px_-10px_rgba(0,0,0,.6)]">
            <Search className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden />
            <input id="mobile-hero-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Where to? Everest, Pokhara…" aria-label="Where do you want to go?" maxLength={80}
              className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink/40" />
            <button type="submit" className="shrink-0 rounded-full bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-5 py-2.5 text-[14px] font-bold uppercase tracking-wide text-white">Search</button>
          </form>
        </div>
      </div>
    </div>
  );
}

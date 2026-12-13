import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, MapPin } from 'lucide-react';
import { MithilaArt } from './DestinationArt';

type Media =
  | { layout: 'wide'; img: string; alt: string }
  | { layout: 'postcard'; img: string; alt: string; card: string; cardAlt: string; cardLabel: string }
  | { layout: 'diptych'; img: string; alt: string; second: string; secondAlt: string }
  | { layout: 'art' };

interface Slide {
  id: string;
  chapter: string;
  eyebrow: string;
  title: [string, string];
  text: string;
  cta: { label: string; to: string };
  alt?: { label: string; to: string };
  media: Media;
  caption: string;
  bg: string;
  accent: string;
  chips?: string[];
}

const SLIDES: Slide[] = [
  {
    id: 'nepal', chapter: 'Explore Nepal', eyebrow: 'Himalayan landscapes',
    title: ['Explore Nepal,', 'from valley to summit.'],
    text: 'Eight of the world’s fourteen 8,000-metre peaks, glacier lakes and warm mountain villages, planned by a team that lives here.',
    cta: { label: 'Explore destinations', to: '/destinations' }, alt: { label: 'Popular treks', to: '/explore?cat=Trekking' },
    media: { layout: 'wide', img: '/img/langtang.jpg', alt: 'Snow-covered Himalayan peaks above the Langtang valley' },
    caption: 'Langtang valley', bg: 'bg-canvas', accent: 'text-forest-deep',
    chips: ['Everest', 'Annapurna', 'Langtang'],
  },
  {
    id: 'packages', chapter: 'Holiday Packages', eyebrow: 'Memorable journeys',
    title: ['Journeys planned', 'day by day, for you.'],
    text: 'Treks, culture, wildlife and lakeside escapes, each with a clear itinerary you can shape around your dates and pace.',
    cta: { label: 'View holiday packages', to: '/explore' }, alt: { label: 'Plan a custom trip', to: '/plan' },
    media: { layout: 'postcard', img: '/img/annapurna.jpg', alt: 'Annapurna range above terraced hills', card: '/img/ebc.jpg', cardAlt: 'Trekkers on the trail to Everest Base Camp', cardLabel: 'Everest Base Camp · 14 days' },
    caption: 'Annapurna region', bg: 'bg-sage', accent: 'text-forest-deep',
  },
  {
    id: 'stays', chapter: 'Hotels & Homestays', eyebrow: 'Beautiful places to stay',
    title: ['Stay somewhere', 'with a story.'],
    text: 'Heritage hotels, lakeside resorts, family homestays and mountain lodges, hand-picked to suit your trip and budget.',
    cta: { label: 'Explore hotels', to: '/stays' }, alt: { label: 'Homestays', to: '/homestays' },
    media: { layout: 'diptych', img: '/img/pokhara.jpg', alt: 'Boats on Phewa Lake in Pokhara', second: '/img/people.jpg', secondAlt: 'A Himalayan grandmother and child in traditional dress' },
    caption: 'Pokhara · Village homestays', bg: 'bg-lavender', accent: 'text-lavender-deep',
  },
  {
    id: 'cars', chapter: 'Car Rentals', eyebrow: 'Convenient travel',
    title: ['The open road,', 'with a local driver.'],
    text: 'Private cars, SUVs, 4×4 jeeps and vans with experienced drivers, for airport transfers, city tours and long mountain roads.',
    cta: { label: 'Rent a vehicle', to: '/car-rentals' }, alt: { label: 'Airport transfer', to: '/car-rentals#airport' },
    media: { layout: 'wide', img: '/img/mustang.jpg', alt: 'Red cliffs and a traditional house on the road through Mustang' },
    caption: 'On the road in Mustang', bg: 'bg-sky', accent: 'text-sky-deep',
    chips: ['Kathmandu → Pokhara', 'Chitwan', 'Trailheads'],
  },
  {
    id: 'janakpur', chapter: 'Janakpur & Mithila', eyebrow: 'Culture & heritage',
    title: ['Janakpur & Mithila,', 'colour, faith, heritage.'],
    text: 'Janaki Mandir, sacred ponds and the hand-painted art of Mithila, in the heart of Nepal’s Terai.',
    cta: { label: 'Discover Janakpur', to: '/destinations/janakpur' }, alt: { label: 'Cultural tours', to: '/explore?cat=Culture' },
    media: { layout: 'art' },
    caption: 'Inspired by Mithila painting', bg: 'bg-peach', accent: 'text-peach-deep',
  },
];

const DURATION = 7000;

function MediaFrame({ s, active }: { s: Slide; active: boolean }) {
  const m = s.media;
  const zoom = active ? 'kenburns' : '';
  const frame = 'absolute inset-0 h-full w-full object-cover';
  if (m.layout === 'art') {
    return (
      <div className="absolute inset-0 grid grid-cols-[1.25fr_1fr] gap-3 sm:gap-4">
        <div className="relative overflow-hidden rounded-[24px] sm:rounded-[32px]"><MithilaArt className={`${frame} ${zoom}`} /></div>
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-1 flex-col justify-end rounded-[24px] bg-white p-4 shadow-card sm:rounded-[32px] sm:p-6">
            <p className="font-display text-2xl leading-tight text-ink sm:text-3xl">Janaki <em className="text-peach-deep">Mandir</em></p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">The many-domed temple honouring Sita.</p>
          </div>
          <div className="flex flex-1 flex-col justify-start rounded-[24px] bg-[#FDF3E3] p-4 shadow-card sm:rounded-[32px] sm:p-6">
            <p className="font-display text-2xl leading-tight text-ink sm:text-3xl">Mithila <em className="text-[#B8553A]">art</em></p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">Fish, peacocks and suns, painted by women artists.</p>
          </div>
        </div>
      </div>
    );
  }
  if (m.layout === 'diptych') {
    return (
      <div className="absolute inset-0 grid grid-cols-2 gap-3 sm:gap-4">
        <div className="relative overflow-hidden rounded-[24px] sm:rounded-[32px]"><img src={m.img} alt={m.alt} className={`${frame} ${zoom}`} /></div>
        <div className="relative mt-8 overflow-hidden rounded-[24px] sm:mt-14 sm:rounded-[32px]"><img src={m.second} alt={m.secondAlt} loading="lazy" className={`${frame} ${zoom}`} /></div>
      </div>
    );
  }
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 overflow-hidden rounded-[24px] sm:rounded-[32px]">
        <img src={m.img} alt={m.alt} fetchPriority={s.id === 'nepal' ? 'high' : undefined} className={`${frame} ${zoom}`} />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/35 to-transparent" />
      </div>
      {m.layout === 'postcard' && (
        <figure className="absolute -bottom-5 -left-3 w-[34%] rotate-[-4deg] rounded-[18px] bg-white p-2 pb-3 shadow-lift sm:-left-6 sm:p-2.5">
          <img src={m.card} alt={m.cardAlt} loading="lazy" className="aspect-[4/5] w-full rounded-[12px] object-cover" />
          <figcaption className="mt-2 px-1 text-[10px] font-semibold leading-tight text-ink sm:text-xs">{m.cardLabel}</figcaption>
        </figure>
      )}
      {s.chips && (
        <ul className="absolute bottom-4 left-4 right-4 hidden flex-wrap gap-2 sm:flex">
          {s.chips.map((c) => <li key={c} className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink backdrop-blur">{c}</li>)}
        </ul>
      )}
    </div>
  );
}

export default function HeroSlider() {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const calm = useReducedMotion();
  const touch = useRef<number | null>(null);
  const n = SLIDES.length;
  const paused = hover || userPaused || !!calm;

  const go = useCallback((next: number) => setI(((next % n) + n) % n), [n]);
  const s = SLIDES[i];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Mountain Planet Nepal highlights"
      className="px-3 pt-3 sm:px-4 sm:pt-4"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowLeft') go(i - 1);
      }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
        touch.current = null;
      }}
    >
      <h1 className="sr-only">Mountain Planet Nepal: treks, holiday packages, hotels, homestays, car rentals and cultural journeys in Nepal</h1>
      <div
        className={`topo relative mx-auto max-w-[1440px] overflow-hidden rounded-[32px] transition-colors duration-1000 sm:rounded-[44px] ${s.bg}`}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        <div className="grid gap-6 px-4 pb-32 pt-4 sm:gap-8 sm:px-8 sm:pb-40 sm:pt-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-12 lg:pb-44 lg:pt-12">
          {/* text */}
          <div className="order-2 flex flex-col lg:order-1 lg:min-h-[520px] lg:justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={s.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}: ${s.chapter}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                className="min-h-[410px] sm:min-h-[360px] lg:min-h-[340px]"
              >
                <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-ink-soft">
                  <span className="font-display text-base font-medium normal-case tracking-normal text-ink">0{i + 1}</span>
                  <span className="h-px w-8 bg-ink/25" /> {s.eyebrow}
                </p>
                <h2 className="mt-5 font-display text-[40px] font-medium leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-[66px]">
                  {s.title[0]}
                  <em className={`block font-normal italic ${s.accent}`}>{s.title[1]}</em>
                </h2>
                <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-ink-soft sm:text-lg">{s.text}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to={s.cta.to} className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-7 py-4 font-semibold text-white shadow-[0_14px_30px_-14px_rgba(44,107,72,.7)] transition hover:-translate-y-0.5 hover:bg-forest">
                    {s.cta.label} <ArrowRight className="h-5 w-5" />
                  </Link>
                  {s.alt && (
                    <Link to={s.alt.to} className="inline-flex items-center gap-2 rounded-full bg-white/80 px-6 py-4 font-semibold text-ink ring-1 ring-ink/10 backdrop-blur transition hover:bg-white hover:text-forest-deep">
                      {s.alt.label}
                    </Link>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* chapter navigation with progress */}
            <div className="mt-8 grid grid-cols-5 gap-2 sm:gap-3" role="tablist" aria-label="Choose a slide">
              {SLIDES.map((sl, k) => (
                <button
                  key={sl.id}
                  role="tab"
                  aria-selected={k === i}
                  aria-label={`Slide ${k + 1}: ${sl.chapter}`}
                  onClick={() => go(k)}
                  className="group flex flex-col gap-2 pt-2 text-left"
                >
                  <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-ink/12">
                    {k < i && <span className="absolute inset-0 bg-ink/35" />}
                    {k === i && (
                      <span
                        key={`${sl.id}-${i}`}
                        className={`absolute inset-0 rounded-full bg-forest-deep ${calm ? '' : 'progress-run'} ${paused ? 'progress-paused' : ''}`}
                        style={{ ['--dur' as string]: `${DURATION}ms` }}
                        onAnimationEnd={() => go(i + 1)}
                      />
                    )}
                  </span>
                  <span className={`hidden truncate text-[11px] font-semibold transition sm:block ${k === i ? 'text-ink' : 'text-muted group-hover:text-ink'}`}>{sl.chapter}</span>
                </button>
              ))}
            </div>
          </div>

          {/* media */}
          <div className="relative order-1 lg:order-2">
            <div className="relative aspect-[4/3.1] w-full sm:aspect-[16/10.5] lg:aspect-auto lg:h-full lg:min-h-[560px]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={s.id}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
                >
                  <MediaFrame s={s} active />
                </motion.div>
              </AnimatePresence>
              {s.media.layout !== 'art' && (
                <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-card backdrop-blur sm:right-4 sm:top-4">
                  <MapPin className="h-3.5 w-3.5 text-forest" /> {s.caption}
                </span>
              )}
              <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2 sm:bottom-4 sm:right-4">
                <button onClick={() => setUserPaused((v) => !v)} className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow-card backdrop-blur transition hover:bg-white" aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}>
                  {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
                <button onClick={() => go(i - 1)} className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow-card backdrop-blur transition hover:bg-white" aria-label="Previous slide">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button onClick={() => go(i + 1)} className="grid h-11 w-11 place-items-center rounded-full bg-forest-deep text-white shadow-card transition hover:bg-forest" aria-label="Next slide">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* preload the other slide images so transitions are instant */}
        <div className="hidden" aria-hidden="true">
          {SLIDES.map((sl) => ('img' in sl.media ? <link key={sl.id} rel="prefetch" as="image" href={sl.media.img} /> : null))}
        </div>
      </div>
    </section>
  );
}

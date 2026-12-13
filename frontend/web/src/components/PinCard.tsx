import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Share2, Clock, BookOpen, Mountain, Heart, MapPin, Gauge, ArrowRight, CalendarDays } from 'lucide-react';
import type { Tour, Guide } from '../data/tours';
import { useStore, shareLink } from '../lib/store';

export function SaveButton({ slug, className = '', variant = 'pill' }: { slug: string; className?: string; variant?: 'pill' | 'icon' }) {
  const { isSaved, toggleSave } = useStore();
  const saved = isSaved(slug);
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSave(slug);
  };
  if (variant === 'icon') {
    return (
      <button
        onClick={onClick}
        aria-pressed={saved}
        aria-label={saved ? 'Remove from saved trips' : 'Save this trip'}
        className={`grid h-10 w-10 place-items-center rounded-full shadow-sm backdrop-blur transition active:scale-90 ${saved ? 'bg-forest-deep text-white' : 'bg-white/90 text-forest-deep hover:bg-white'} ${className}`}
      >
        <Heart className={`h-[18px] w-[18px] ${saved ? 'fill-current' : ''}`} />
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      aria-pressed={saved}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95 ${
        saved ? 'bg-forest-deep text-white' : 'bg-sage text-forest-deep hover:bg-soft-green/50'
      } ${className}`}
    >
      <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}

const dayLabel = (n: number) => (n === 1 ? '1 day' : `${n} days`);

/** Featured tour card used on the home page: fixed image ratio so rows line up. */
export function TourCard({ tour }: { tour: Tour }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line/70 transition duration-500 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-sage">
        <img src={tour.img} alt={tour.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink backdrop-blur">{tour.category}</span>
        <SaveButton slug={tour.slug} variant="icon" className="absolute right-4 top-4 z-10" />
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-forest-deep shadow-sm">
          <CalendarDays className="h-3.5 w-3.5" /> {dayLabel(tour.days)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-deep">
          <MapPin className="h-3.5 w-3.5" /> {tour.region}
        </p>
        <h3 className="mt-2 font-display text-[22px] font-semibold leading-snug text-ink">
          <Link to={`/tour/${tour.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">{tour.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{tour.summary}</p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-soft">
          <span className="flex items-center gap-1.5"><Gauge className="h-4 w-4 text-forest" aria-hidden /> {tour.difficulty}</span>
          {tour.maxAlt > 0 && <span className="flex items-center gap-1.5"><Mountain className="h-4 w-4 text-forest" /> {tour.maxAlt.toLocaleString()} m</span>}
        </div>
        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
            <span className="text-xs text-muted">{tour.price > 0 ? 'From' : 'Price'} <b className="block font-display text-xl font-semibold text-ink">{tour.price > 0 ? `US$${tour.price.toLocaleString()}` : 'On request'}</b></span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-deep transition-all group-hover:gap-2.5">
              View details <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function TourPin({ tour, index = 0 }: { tour: Tour; index?: number }) {
  const { toast } = useStore();
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 5) * 0.06 }}
      className="mb-5 break-inside-avoid"
    >
      <Link to={`/tour/${tour.slug}`} className="group block">
        <div className="relative overflow-hidden rounded-2xl bg-sage shadow-card" style={{ aspectRatio: `1 / ${tour.ratio}` }}>
          <img
            src={tour.img}
            alt={tour.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/35" />
          <div className="absolute left-3 top-3 flex gap-1.5">
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink backdrop-blur">
              {tour.days === 1 ? '1 day' : `${tour.days} days`}
            </span>
          </div>
          <div className="absolute right-3 top-3">
            <SaveButton slug={tour.slug} variant="icon" />
          </div>
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between opacity-0 transition group-hover:opacity-100">
            <span className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-ink">
              <Mountain className="h-3.5 w-3.5" /> {tour.maxAlt.toLocaleString()}m
            </span>
            <button
              onClick={(e) => {
                e.preventDefault();
                shareLink(`/tour/${tour.slug}`, tour.title, toast);
              }}
              aria-label="Share"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink hover:bg-white"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="px-1 pt-2.5">
          <h3 className="font-display text-[17px] font-semibold leading-snug text-ink">{tour.title}</h3>
          <div className="mt-1 truncate text-[13px] text-muted">{tour.region}</div>
          <div className="mt-1 text-[13px] text-ink-soft">
            <span className="font-bold text-ink">{tour.days} days</span>
            <span className="text-muted"> · {tour.difficulty}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function GuidePin({ guide, index = 0 }: { guide: Guide; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: (index % 5) * 0.06 }}
      className="mb-5 break-inside-avoid"
    >
      <Link to={`/guide/${guide.slug}`} className="group block">
        <div className="relative overflow-hidden rounded-2xl bg-night" style={{ aspectRatio: `1 / ${guide.ratio}` }}>
          <img src={guide.img} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute inset-x-4 bottom-4 text-white">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-night">
              <BookOpen className="h-3 w-3" /> {guide.kicker}
            </span>
            <h3 className="mt-2 font-display text-xl leading-tight">{guide.title}</h3>
            <span className="mt-2 flex items-center gap-1 text-xs text-white/75">
              <Clock className="h-3 w-3" /> {guide.minutes} min read
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function Masonry({ children }: { children: React.ReactNode }) {
  return <div className="columns-2 gap-4 sm:columns-3 sm:gap-5 lg:columns-4 xl:columns-5">{children}</div>;
}

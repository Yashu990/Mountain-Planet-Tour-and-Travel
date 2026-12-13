/** Shared building blocks for the travel-portal layout (home, listing and detail pages). */
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, ChevronRight as Crumb, Clock } from 'lucide-react';
import type { Tour } from '../data/tours';
import { wrap, days } from '../lib/portal';


/** Section title: bold sans heading, optional sub-line, and a "View all" link or other controls on the right. */
export function Title({ id, children, sub, link, right, as: H = 'h2' }: { id?: string; children: ReactNode; sub?: string; link?: { to: string; label?: string }; right?: ReactNode; as?: 'h2' | 'h3' }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <H id={id} className="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-[26px]">{children}</H>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {right}
      {link && (
        <Link to={link.to} className="group inline-flex items-center gap-1 text-sm font-semibold text-accent-deep hover:text-accent">
          {link.label ?? 'View all'} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Horizontal scroller with previous/next buttons (buttons only on larger screens; phones swipe). */
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' });
  const btn = 'absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-card ring-1 ring-line transition hover:text-accent-deep md:grid';
  return (
    <div className="relative">
      <button type="button" onClick={() => go(-1)} aria-label={`Previous ${label}`} className={`${btn} -left-4`}><ChevronLeft className="h-5 w-5" /></button>
      <div ref={ref} className="snap-row no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">{children}</div>
      <button type="button" onClick={() => go(1)} aria-label={`Next ${label}`} className={`${btn} -right-4`}><ChevronRight className="h-5 w-5" /></button>
    </div>
  );
}

/** Vertical package card: photo, title, days, region and price (or "on request"). */
export function TourCard({ t, className = '' }: { t: Tour; className?: string }) {
  return (
    <Link to={`/tour/${t.slug}`} className={`group flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-accent/40 ${className}`}>
      <span className="relative block aspect-[4/3] overflow-hidden">
        <img src={t.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-2.5 top-2.5 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-ink">{t.category}</span>
      </span>
      <span className="flex flex-1 flex-col p-4">
        <b className="line-clamp-2 text-[15px] leading-snug text-ink group-hover:text-accent-deep">{t.title}</b>
        <span className="mb-4 mt-1.5 flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {days(t.days)}</span>
          <span className="truncate">{t.region}</span>
        </span>
        <span className="mt-auto flex items-end justify-between border-t border-dashed border-line pt-3">
          <span className="text-xs text-muted">{t.price > 0 ? 'From' : 'Price'} <b className="block text-lg font-bold text-ink">{t.price > 0 ? `US$${t.price.toLocaleString()}` : 'On request'}</b></span>
          <span className="rounded-lg bg-forest-deep px-3 py-2 text-xs font-bold text-white transition group-hover:bg-forest">View details</span>
        </span>
      </span>
    </Link>
  );
}

/** Flat blue page band used at the top of inner pages: breadcrumb, title, sub-line and optional extra content. */
export function PageBand({ title, sub, crumbs, children }: { title: ReactNode; sub?: ReactNode; crumbs: { label: string; to?: string }[]; children?: ReactNode; /** Kept for older callers; the band is a flat gradient now. */ img?: string }) {
  return (
    <section className="bg-gradient-to-r from-[#1A5FA8] via-[#2A7FCC] to-[#45AFE6] text-white">
      <div className={`${wrap} py-6 sm:py-8`}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-white/75">
          <Link to="/" className="hover:text-white">Home</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="inline-flex items-center gap-1">
              <Crumb className="h-3.5 w-3.5" />
              {c.to ? <Link to={c.to} className="hover:text-white">{c.label}</Link> : <span aria-current="page" className="font-semibold text-white">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight sm:text-[34px]">{title}</h1>
        {sub && <div className="mt-1.5 max-w-3xl text-[15px] text-white/85">{sub}</div>}
        {children}
      </div>
    </section>
  );
}

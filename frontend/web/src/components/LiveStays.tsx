import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, ArrowRight, BadgeCheck } from 'lucide-react';
import { listStays, stayImage, type Stay } from '../lib/backend';
import { supabaseEnabled } from '../lib/supabase';
import { wrap } from '../lib/portal';

/** Hotels and homestays from the shared `stays` table (same listings as the app), bookable online. */
export default function LiveStays({ kind, title, sub }: { kind?: 'hotel' | 'homestay'; title: string; sub: string }) {
  const [stays, setStays] = useState<Stay[] | null>(null);
  useEffect(() => {
    if (!supabaseEnabled) return;
    let alive = true;
    listStays().then((s) => { if (alive) setStays(s.filter((x) => !kind || x.kind === kind)); }).catch(() => { if (alive) setStays([]); });
    return () => { alive = false; };
  }, [kind]);
  if (!supabaseEnabled || (stays && stays.length === 0)) return null;

  return (
    <section aria-labelledby={`live-${kind ?? 'all'}`} className={`${wrap} mt-12 md:mt-16`}>
      <div className="text-center">
        <h2 id={`live-${kind ?? 'all'}`} className="text-[24px] font-bold tracking-tight text-ink sm:text-[34px]">{title}</h2>
        <p className="mt-1 text-[15px] text-ink-soft">{sub}</p>
      </div>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {!stays && [0, 1, 2].map((k) => <li key={k} className="shimmer h-[320px] rounded-xl" />)}
        {stays?.map((s) => (
          <li key={s.slug}>
            <Link to={`/book/${s.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-[#2A86D6]/40">
              <span className="relative block aspect-[4/3] overflow-hidden">
                <img src={stayImage(s.images[0])} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute left-2.5 top-2.5 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold capitalize text-ink">{s.kind}</span>
                {s.is_sample && <span className="absolute right-2.5 top-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white">Sample</span>}
                {s.partner_id && <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#1A5FA8] px-2 py-0.5 text-[11px] font-bold text-white"><BadgeCheck className="h-3.5 w-3.5" /> Book online</span>}
              </span>
              <span className="flex flex-1 flex-col p-4">
                <b className="text-[16px] leading-snug text-ink group-hover:text-[#1A5FA8]">{s.name}</b>
                <span className="mb-4 mt-1 flex items-center gap-3 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {s.city}</span>
                  {s.star_rating ? <span className="inline-flex items-center gap-0.5">{Array.from({ length: s.star_rating }, (_, i) => <Star key={i} className="h-3.5 w-3.5 fill-star text-star" />)}</span> : null}
                  {s.rating ? <span>{s.rating}/5</span> : null}
                </span>
                <span className="mt-auto flex items-end justify-between border-t border-dashed border-line pt-3">
                  <span className="text-[13px] text-muted">{s.price_from_npr ? <>From <b className="block text-[17px] font-bold text-ink">NPR {s.price_from_npr.toLocaleString()}</b><span>per night</span></> : s.price_usd_night ? <>From <b className="block text-[17px] font-bold text-ink">US${s.price_usd_night}</b><span>per night</span></> : 'Price on request'}</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#1A5FA8] px-3 py-2 text-xs font-bold text-white">{s.partner_id ? 'See rooms' : 'Request'} <ArrowRight className="h-3.5 w-3.5" /></span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

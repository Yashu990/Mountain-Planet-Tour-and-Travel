// The four home-page sections from mountainplanetnepal.com, with the same headings and packages:
//   TOP CATEGORIES   – Explore the World with Us!
//   POPULAR TOURS    – Peaks & Trails: Hiking Adventures Unleashed
//   READ TRAVEL LOVERS EXPERIENCES – Top-Notch Service, Excellent Reviews
//   UPCOMING TOURS   – Uncharted Journeys Await – Are You Ready?

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Star, Quote, MessageSquarePlus } from 'lucide-react';
import { tours, getTour, type Tour } from '../../data/tours';
import { fetchLatestReviews, type Review } from '../../lib/reviews';
import { wrap } from '../../lib/portal';

const has = (t: Tour, words: string[]) => {
  const hay = `${t.title} ${t.region} ${t.tags.join(' ')}`.toLowerCase();
  return words.some((w) => hay.includes(w));
};

const CATEGORIES = [
  { name: 'Bhutan', img: '/img/mp/cat-bhutan.jpg', to: '/explore?q=bhutan', match: (t: Tour) => has(t, ['bhutan']) },
  { name: 'Forest Safari', img: '/img/mp/cat-safari.jpg', to: '/explore?q=chitwan', match: (t: Tour) => has(t, ['chitwan', 'safari']) },
  { name: 'Hiking And Trekking', img: '/img/mp/cat-treking.jpg', to: '/explore?cat=Trekking', match: (t: Tour) => t.category === 'Trekking' },
  { name: 'Nepal', img: '/img/mp/cat-nepal.jpg', to: '/explore', match: (t: Tour) => !has(t, ['tibet', 'lhasa']) && t.region !== 'Bhutan' },
  { name: 'Tibet', img: '/img/mp/lhasa.jpg', to: '/explore?cat=Pilgrimage', match: (t: Tour) => t.region === 'Tibet' },
];

const POPULAR = ['nepal-tour-10-days', 'nepal-bhutan-tour', 'nepal-mustang-tour', 'grand-nepal-tour', 'golden-triangle-nepal', 'ghorepani-poon-hill-trek'];
const UPCOMING = ['everest-base-camp-trek', 'annapurna-circuit-trek', 'langtang-gosainkunda-trek', 'nepal-economy-tour', 'land-of-polyandry-humla', 'grand-tour-of-nepal'];
const pick = (slugs: string[]) => slugs.map(getTour).filter((t): t is Tour => Boolean(t));

function Heading({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) {
  return (
    <div className="text-center">
      <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-[#1A5FA8]">{eyebrow}</p>
      <h2 id={id} className="mx-auto mt-2 max-w-3xl text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">{title}</h2>
    </div>
  );
}

function TourTile({ t }: { t: Tour }) {
  return (
    <Link to={`/tour/${t.slug}`} className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line transition hover:-translate-y-1 hover:shadow-lift">
      <span className="relative block aspect-[4/3] overflow-hidden">
        <img src={t.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-ink">{t.category}</span>
      </span>
      <span className="flex flex-1 flex-col p-4">
        <b className="text-[17px] leading-snug text-ink group-hover:text-[#1A5FA8]">{t.title}</b>
        <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {t.region}</span>
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {t.days} days</span>
        </span>
        <span className="mt-auto flex items-center justify-between pt-4 text-sm">
          <span className="font-semibold text-ink-soft">{t.price > 0 ? `From US$${t.price.toLocaleString()}` : 'Price on request'}</span>
          <span className="inline-flex items-center gap-1 font-bold text-[#1A5FA8]">View Detail <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
        </span>
      </span>
    </Link>
  );
}

export function ExploreTheWorld() {
  return (
    <section aria-labelledby="cat-title" className={`${wrap} mt-14 md:mt-20`}>
      <Heading id="cat-title" eyebrow="Top categories" title="Explore the World with Us!" />
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {CATEGORIES.map((c) => {
          const n = tours.filter(c.match).length;
          return (
            <li key={c.name}>
              <Link to={c.to} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl">
                <img src={c.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <b className="block text-lg leading-tight">{c.name}</b>
                  <span className="text-sm text-white/85">{n} {n === 1 ? 'Tour' : 'Tours'}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PeaksAndTrails() {
  return (
    <section aria-labelledby="pop-title" className={`${wrap} mt-14 md:mt-20`}>
      <Heading id="pop-title" eyebrow="Popular tours" title="Peaks & Trails: Hiking Adventures Unleashed" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{pick(POPULAR).map((t) => <TourTile key={t.slug} t={t} />)}</div>
      <div className="mt-7 text-center">
        <Link to="/explore" className="inline-flex items-center gap-2 rounded-xl bg-[#1A5FA8] px-6 py-3 font-bold text-white hover:bg-[#164f8c]">All Adventure tour <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </section>
  );
}

export function TravelLoversExperiences() {
  const [reviews, setReviews] = useState<(Review & { tourSlug: string })[] | null>(null);
  useEffect(() => {
    let live = true;
    fetchLatestReviews(6).catch(() => []).then((r) => { if (live) setReviews(r); });
    return () => { live = false; };
  }, []);
  const list = reviews ?? [];
  return (
    <section aria-labelledby="exp-rv-title" className="mt-14 bg-[#F2F7FD] py-14 md:mt-20 md:py-20">
      <div className={`${wrap} grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]`}>
        <div className="grid grid-cols-2 gap-3">
          <img src="/img/people.jpg" alt="" loading="lazy" className="aspect-[3/4] w-full rounded-2xl object-cover" />
          <div className="grid gap-3">
            <img src="/img/mp/ghorepani.jpg" alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
            <img src="/img/bridge.jpg" alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
          </div>
        </div>
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.18em] text-[#1A5FA8]">Read travel lovers experiences</p>
          <h2 id="exp-rv-title" className="mt-2 text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">Top-Notch Service, Excellent Reviews</h2>
          {list.length > 0 ? (
            <ul className="mt-6 space-y-4">
              {list.slice(0, 3).map((r) => (
                <li key={r.id} className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
                  <Link to={`/tour/${r.tourSlug}#reviews`} className="text-[17px] font-bold text-ink hover:text-[#1A5FA8]">{getTour(r.tourSlug)?.title ?? 'Trip'}</Link>
                  <p className="mt-1 flex items-center gap-2 text-sm">
                    <span className="inline-flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= r.rating ? 'fill-[#1A5FA8] text-[#1A5FA8]' : 'text-line'}`} />)}</span>
                    <b className="text-ink">{r.rating}</b>
                  </p>
                  <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-ink-soft">{r.text}</p>
                  <p className="mt-3 font-semibold text-[#1A5FA8]">{r.name}{r.country && <span className="font-normal text-muted"> · {r.country}</span>}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
              <Quote className="h-8 w-8 text-[#1A5FA8]/40" />
              <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">{reviews === null ? 'Loading reviews…' : 'Travelled with Mountain Planet Nepal? Share your experience. Your review will appear here and on the trip page.'}</p>
              <Link to="/explore" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1A5FA8] px-5 py-3 text-sm font-bold text-white hover:bg-[#164f8c]"><MessageSquarePlus className="h-4 w-4" /> Choose your trip and write a review</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function UnchartedJourneys() {
  return (
    <section aria-labelledby="up-title" className={`${wrap} mt-14 md:mt-20`}>
      <Heading id="up-title" eyebrow="Upcoming tours" title="Uncharted Journeys Await – Are You Ready?" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{pick(UPCOMING).map((t) => <TourTile key={t.slug} t={t} />)}</div>
    </section>
  );
}

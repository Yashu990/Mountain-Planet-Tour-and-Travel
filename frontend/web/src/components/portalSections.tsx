/**
 * Travel-portal sections modelled on the layout of large Indian travel sites:
 * Top Flight Routes, Trending Tourist Destinations, Favourite Places To Stay,
 * Book Hotels For Every Mood, hotels by star rating, popular hotel destinations,
 * Why Book With Us and travel guides. All content comes from the site's own data files.
 */
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Plane, Star, MapPin, CalendarCheck2, BadgeCheck, Route as RouteIcon, Headset, Sparkles, Building2 } from 'lucide-react';
import { FLIGHT_ROUTES, waLink } from '../data/services';
import { destinations, slug } from '../data/destinations';
import { tours, guides } from '../data/tours';
import { HOTELS, HOTEL_CITIES, HOTEL_MOODS, STAR_LEVELS, type Stars } from '../data/hotels';
import { PLACES, FESTIVALS, HOMESTAY_VILLAGES } from '../data/nepal';
import { Rail } from './portal';
import { wrap, CITY_IMG } from '../lib/portal';
import { WhatsAppIcon } from './BookingWidget';
import Photo from './Photo';

const BLUE = 'text-[#1A5FA8]';

/** Big centred section title, portal style. */
function Center({ id, children, sub }: { id: string; children: React.ReactNode; sub?: string }) {
  return (
    <div className="text-center">
      <h2 id={id} className="text-[24px] font-bold tracking-tight text-ink sm:text-[34px]">{children}</h2>
      {sub && <p className="mt-1 text-[15px] text-ink-soft sm:text-[17px]">{sub}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ top flight routes */


export function TopFlightRoutes({ limit = 9 }: { limit?: number }) {
  const [kind, setKind] = useState<'domestic' | 'international'>('domestic');
  const [all, setAll] = useState(false);
  const list = FLIGHT_ROUTES.filter((r) => (r.kind ?? 'domestic') === kind);
  const shown = all ? list : list.slice(0, limit);
  return (
    <section aria-labelledby="routes-title" className={`${wrap} mt-12 md:mt-16`}>
      <Center id="routes-title">Top Flight Routes</Center>
      <div role="tablist" aria-label="Route type" className="mt-4 flex justify-center gap-2">
        {(['domestic', 'international'] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setAll(false); }}
            className={`rounded-full px-4 py-1.5 text-[15px] font-semibold capitalize transition ${kind === k ? 'bg-[#2A86D6] text-white' : 'text-ink hover:text-[#1A5FA8]'}`}>
            {k}
          </button>
        ))}
      </div>
      <ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((r) => {
          const img = CITY_IMG[r.to] ?? CITY_IMG[r.from];
          return (
            <li key={r.fromCode + r.toCode}>
              <Link to={`/flights?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`} title={r.note} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="group flex items-center gap-4">
                {img
                  ? <img src={img} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                  : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-sky text-[#1A5FA8]"><Plane className="h-6 w-6" /></span>}
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 text-[18px] font-medium text-ink group-hover:text-[#1A5FA8]">
                    {r.from} <Plane className="h-3.5 w-3.5 text-ink-soft" aria-label="to" /> {r.to}
                  </span>
                  <span className={`block text-[16px] font-bold ${BLUE}`}>{r.fromCode}-{r.toCode}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {list.length > limit && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setAll((v) => !v)} className="rounded-full bg-[#2A86D6] px-5 py-2 text-sm font-bold text-white hover:bg-[#1A5FA8]">
            {all ? 'Show fewer routes' : `View all ${list.length} ${kind} routes`}
          </button>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-muted">Routes we arrange. Schedules and fares are checked with the airlines when you enquire.</p>
    </section>
  );
}

/* ------------------------------------------------------------------ trending destinations */

const TRENDING = ['Everest', 'Annapurna', 'Pokhara', 'Chitwan', 'Kathmandu', 'Upper Mustang', 'Lumbini', 'Langtang'];

export function TrendingDestinations() {
  const items = TRENDING.map((n) => destinations.find((d) => d.name === n)!).filter(Boolean).map((d) => {
    const matching = tours.filter((t) => `${t.title} ${t.region} ${t.tags.join(' ')}`.toLowerCase().includes(d.q));
    const priced = matching.filter((t) => t.price > 0);
    const from = priced.length ? Math.min(...priced.map((t) => t.price)) : null;
    return { d, from };
  });
  return (
    <section aria-labelledby="trend-title" className={`${wrap} mt-12 md:mt-16`}>
      <Center id="trend-title">Trending Tourist Destinations</Center>
      <div className="mt-6">
        <Rail label="destinations">
          {items.map(({ d, from }) => (
            <Link key={d.name} to={`/destinations/${slug(d.name)}`} className="group relative block aspect-[4/5] w-[42%] shrink-0 overflow-hidden rounded-xl sm:w-[calc(25%-12px)] lg:w-[calc(14.285%-14px)]">
              <img src={d.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
              <span className="absolute inset-x-0 bottom-0 p-3 text-center text-white">
                <b className="block text-[19px] font-extrabold uppercase leading-tight tracking-wide">{d.name === 'Upper Mustang' ? 'Mustang' : d.name}</b>
                <span className="mt-0.5 block text-[12px] font-medium text-white/90">{from ? `Trips from US$${from.toLocaleString()}*` : `Best: ${d.best}`}</span>
              </span>
            </Link>
          ))}
        </Rail>
      </div>
      <p className="mt-2 text-right text-[11px] text-muted">*Starting price per person of our published trips; final price confirmed by our team.</p>
    </section>
  );
}

/* ------------------------------------------------------------------ favourite places to stay */

export function FavouritePlacesToStay() {
  const places = HOTEL_CITIES.filter((c) => ['Kathmandu', 'Pokhara', 'Chitwan', 'Nagarkot', 'Bhaktapur'].includes(c.name));
  return (
    <section aria-labelledby="fav-title" className="mt-12 bg-[#FDF7F0] py-8 md:mt-16">
      <div className={`${wrap} grid items-center gap-6 lg:grid-cols-[280px_1fr]`}>
        <div className="flex items-end justify-between gap-4 lg:block">
          <h2 id="fav-title" className="text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[38px]">Favourite Places<br className="hidden lg:block" /> To Stay</h2>
          <Link to="/stays#hotels" className={`mt-3 inline-block text-[16px] font-semibold ${BLUE} hover:underline`}>View All</Link>
        </div>
        <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {places.map((c) => (
            <li key={c.name} className="w-[40%] shrink-0 sm:w-auto">
              <Link to={`/stays?city=${c.name}#hotels`} className="group relative block aspect-[4/5] overflow-hidden rounded-xl ring-1 ring-line">
                <img src={c.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 rounded-t-xl bg-white px-2 py-2.5 text-center">
                  <b className="block text-[15px] font-extrabold uppercase text-ink">{c.name}</b>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E2630F]">EXPLORE <ArrowRight className="h-3 w-3" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ book hotels for every mood */

export function HotelsForEveryMood() {
  return (
    <section aria-labelledby="mood-title" className="mt-12 bg-gradient-to-b from-[#EEF5FB] to-white py-8 md:mt-16 md:py-10">
      <div className={wrap}>
        <Center id="mood-title" sub="Curated escapes for every kind of traveller">Book Hotels For Every Mood</Center>
        <div className="mt-6">
          <Rail label="hotel moods">
            {HOTEL_MOODS.map((m) => (
              <Link key={m.title} to={m.to} className="group relative block aspect-[16/10] w-[78%] shrink-0 overflow-hidden rounded-xl shadow-card sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
                <img src={m.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden />
                <span className="absolute bottom-4 left-5 text-white">
                  <b className="block text-[20px] font-extrabold leading-tight">{m.title}</b>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[14px] font-medium text-white/90">{m.sub} · Explore More <ArrowRight className="h-4 w-4" /></span>
                </span>
              </Link>
            ))}
          </Rail>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ hotels by star rating */

function StarRow({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${n} star hotel`}>
      {Array.from({ length: n }, (_, i) => <Star key={i} className="h-3.5 w-3.5 fill-star text-star" />)}
    </span>
  );
}

/** Hotel directory with 5/4/3 star tabs and a city filter. Reads ?stars= and ?city= from the URL. */
export function HotelsByStar() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const starsParam = Number(params.get('stars'));
  const stars: Stars | 0 = starsParam === 3 || starsParam === 4 || starsParam === 5 ? starsParam : 0;
  const city = params.get('city') ?? 'All';
  const set = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v === null || v === 'All' || v === '0') p.delete(k); else p.set(k, v);
    setShowAll(false);
    // keep #hotels in the address so the page stays on this section instead of jumping to the top
    navigate({ pathname, search: p.toString() ? `?${p}` : '', hash: '#hotels' }, { replace: true, preventScrollReset: true });
  };
  const list = useMemo(() => HOTELS.filter((h) => (!stars || h.stars === stars) && (city === 'All' || h.city === city)), [stars, city]);
  const [showAll, setShowAll] = useState(false);
  const PAGE = 8;
  const visible = showAll ? list : list.slice(0, PAGE);
  const cityImg = (c: string) => HOTEL_CITIES.find((x) => x.name === c)?.img ?? '/img/hero.jpg';
  const count = (s: Stars | 0) => HOTELS.filter((h) => (!s || h.stars === s) && (city === 'All' || h.city === city)).length;

  return (
    <section id="hotels" aria-labelledby="hotels-title" className={`${wrap} mt-12 scroll-mt-24 md:mt-16`}>
      <Center id="hotels-title" sub="3, 4 and 5 star hotels we book across Nepal">Hotels Of Choice</Center>

      <div role="tablist" aria-label="Star rating" className="mt-5 flex flex-wrap justify-center gap-2">
        {([0, ...STAR_LEVELS] as (Stars | 0)[]).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={stars === s} onClick={() => set('stars', String(s))}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[15px] font-semibold transition ${stars === s ? 'bg-[#2A86D6] text-white' : 'bg-white text-ink ring-1 ring-line hover:text-[#1A5FA8]'}`}>
            {s ? <>{s} Star</> : 'All hotels'} <span className={`text-xs ${stars === s ? 'text-white/80' : 'text-muted'}`}>({count(s)})</span>
          </button>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0" role="group" aria-label="City">
        {['All', ...HOTEL_CITIES.map((c) => c.name)].map((c) => (
          <button key={c} type="button" aria-pressed={city === c} onClick={() => set('city', c)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${city === c ? 'bg-sky text-[#1A5FA8] ring-1 ring-[#2A86D6]/40' : 'text-ink-soft hover:bg-canvas'}`}>
            <MapPin className="h-3.5 w-3.5" /> {c === 'All' ? 'All cities' : c}
          </button>
        ))}
      </div>

      {list.length ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((h) => {
            const msg = `Hello Mountain Planet Nepal, I would like prices and availability for ${h.name} (${h.stars} star, ${h.area}, ${h.city}).`;
            return (
              <li key={h.name} className="group relative overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line">
                <span className="relative block aspect-[4/3] overflow-hidden">
                  {h.photo ? <Photo slug={h.photo} alt={h.name} className="h-full w-full" /> : <img src={h.img ?? cityImg(h.city)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1"><StarRow n={h.stars} /></span>
                  {!h.img && !h.photo && <span className="absolute bottom-2.5 left-2.5 rounded-md bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">{h.city} · city photo</span>}
                </span>
                <span className="block p-4">
                  <b className="block text-[16px] leading-snug text-ink">{h.name}</b>
                  <span className="mt-1 flex items-center gap-1 text-[13px] text-muted"><MapPin className="h-3.5 w-3.5" /> {h.area}, {h.city}</span>
                  <span className="mt-2 line-clamp-2 block text-[13px] leading-snug text-ink-soft">{h.note}</span>
                  <a href={waLink(msg)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-bold text-[#E2630F] hover:underline">
                    Get best price <ArrowRight className="h-4 w-4" />
                  </a>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mx-auto mt-6 max-w-xl rounded-xl bg-white p-6 text-center shadow-card ring-1 ring-line">
          <Building2 className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 font-semibold text-ink">We haven’t listed {stars ? `${stars} star ` : ''}hotels in {city} on the website yet.</p>
          <p className="mt-1 text-sm text-muted">We still book them. Tell us your dates and we’ll send options.</p>
          <a href={waLink(`Hello Mountain Planet Nepal, I am looking for a ${stars ? `${stars} star ` : ''}hotel in ${city}.`)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-whatsapp px-4 py-2.5 text-sm font-bold text-[#073B1C]"><WhatsAppIcon className="h-4 w-4" /> Ask on WhatsApp</a>
        </div>
      )}
      {list.length > PAGE && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setShowAll((v) => !v)} className="rounded-full bg-[#2A86D6] px-5 py-2 text-sm font-bold text-white hover:bg-[#1A5FA8]">
            {showAll ? 'Show fewer hotels' : `View all ${list.length} hotels`}
          </button>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-muted">Star ratings as listed by the hotels. Rates and availability are confirmed by our team when you enquire.</p>
    </section>
  );
}

/* ------------------------------------------------------------------ book hotels at popular destinations */

export function PopularHotelDestinations() {
  return (
    <section aria-labelledby="phd-title" className={`${wrap} mt-12 md:mt-16`}>
      <Center id="phd-title">Book Hotels At Popular Destinations</Center>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HOTEL_CITIES.map((c) => (
          <li key={c.name} className="flex gap-3 rounded-lg border border-[#2A86D6]/60 bg-[#F7FBFF] p-1.5">
            <img src={c.img} alt="" loading="lazy" className="h-[70px] w-[72px] shrink-0 rounded-md object-cover" />
            <div className="min-w-0 py-0.5">
              <Link to={`/stays?city=${c.name}#hotels`} className="text-[17px] font-extrabold text-ink hover:text-[#1A5FA8]">{c.name}</Link>
              <p className="mt-0.5 text-[13px] leading-snug text-ink-soft">
                <Link to={`/stays?city=${c.name}#hotels`} className="hover:text-[#1A5FA8] hover:underline">Hotels</Link>
                {STAR_LEVELS.slice().reverse().map((s) => (
                  <span key={s}>, <Link to={`/stays?city=${c.name}&stars=${s}#hotels`} className="hover:text-[#1A5FA8] hover:underline">{s} Star Hotels</Link></span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ why book with us */

const WHY = [
  { Icon: CalendarCheck2, h: 'Easy Planning', p: 'Search, shortlist and send one request for flights, hotels, cars and tours.' },
  { Icon: BadgeCheck, h: 'Local Experts', p: 'A Kathmandu team and guides who grew up beneath these mountains.' },
  { Icon: RouteIcon, h: 'Safe Itineraries', p: 'Acclimatisation, permits, transport and stays arranged in advance.' },
  { Icon: Headset, h: 'Real Support', p: 'Talk to real people on WhatsApp or email, before and during your trip.' },
  { Icon: Sparkles, h: 'Seasonal Offers', p: 'Trekking season, festival and safari ideas updated by our team.' },
];

export function WhyBookWithUs() {
  return (
    <section id="why-us" aria-labelledby="why-title" className={`${wrap} mt-12 md:mt-16`}>
      <div className="flex items-center justify-between gap-4">
        <h2 id="why-title" className="text-[24px] font-extrabold tracking-tight text-ink sm:text-[34px]">Why Book With Us?</h2>
        <a href={waLink('Hello Mountain Planet Nepal, I would like to plan a trip.')} target="_blank" rel="noreferrer" className="hidden items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-ink ring-1 ring-line hover:bg-canvas sm:inline-flex">
          <WhatsAppIcon className="h-5 w-5 text-[#1DA851]" /> Chat with us
        </a>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-y-8 md:grid-cols-5 md:divide-x md:divide-line">
        {WHY.map(({ Icon, h, p }) => (
          <li key={h} className="flex flex-col items-center px-4 text-center last:col-span-2 md:last:col-span-1">
            <Icon className="h-11 w-11 text-[#2A86D6]" strokeWidth={1.5} />
            <b className="mt-3 text-[18px] font-semibold text-ink">{h}</b>
            <span className="mt-2 text-[14px] leading-relaxed text-ink-soft">{p}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ travel guides (blog cards) */

export function TravelGuides() {
  return (
    <section aria-labelledby="guides-title" className={`${wrap} mt-12 md:mt-16`}>
      <Center id="guides-title">Read Our Travel Guides</Center>
      <ul className="mt-6 grid gap-5 sm:grid-cols-3">
        {guides.slice(0, 6).map((g) => (
          <li key={g.slug}>
            <Link to={`/guide/${g.slug}`} className="group block overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line">
              <span className="relative block aspect-[16/9] overflow-hidden">
                <img src={g.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-[12px] font-semibold text-white">{g.kicker}</span>
              </span>
              <span className="block p-4">
                <b className="block text-[16px] leading-snug text-ink">{g.title}</b>
                <span className={`mt-3 inline-flex items-center gap-1 text-[14px] font-bold ${BLUE}`}>Read More <ArrowRight className="h-4 w-4" /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5 text-center"><Link to="/explore?cat=Guides" className="inline-block rounded-full bg-[#2A86D6] px-5 py-2 text-sm font-bold text-white hover:bg-[#1A5FA8]">View All</Link></div>
    </section>
  );
}

/* ------------------------------------------------------------------ temples & heritage (rail) */

export function HeritageRail() {
  const featured = PLACES.filter((p) => p.kind === 'UNESCO Heritage' || p.kind === 'Temple' || p.kind === 'Stupa & Monastery').slice(0, 14);
  return (
    <section aria-labelledby="her-title" className={`${wrap} mt-12 md:mt-16`}>
      <Center id="her-title" sub="UNESCO World Heritage Sites, temples and monasteries across Nepal">Temples &amp; Heritage of Nepal</Center>
      <div className="mt-6">
        <Rail label="heritage sites">
          {featured.map((p) => (
            <Link key={p.slug} to={`/heritage?type=${encodeURIComponent(p.kind)}`} className="group w-[62%] shrink-0 overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line sm:w-[calc(33.333%-11px)] lg:w-[calc(20%-13px)]">
              <span className="relative block">
                <Photo slug={p.slug} alt={`${p.name}, ${p.where}`} fallback={p.fallback} className="aspect-[4/5]" />
                {p.kind === 'UNESCO Heritage' && <span className="absolute left-2 top-2 rounded bg-[#1A5FA8] px-1.5 py-0.5 text-[10.5px] font-bold text-white">UNESCO</span>}
              </span>
              <span className="block p-3">
                <b className="block truncate text-[15px] text-ink">{p.name}</b>
                <span className="block truncate text-[12.5px] text-muted">{p.where}</span>
              </span>
            </Link>
          ))}
        </Rail>
      </div>
      <div className="mt-5 text-center"><Link to="/heritage" className="inline-block rounded-full bg-[#2A86D6] px-5 py-2 text-sm font-bold text-white hover:bg-[#1A5FA8]">View all {PLACES.length} places</Link></div>
    </section>
  );
}

/* ------------------------------------------------------------------ festivals (rail) */

export function FestivalsRail() {
  return (
    <section aria-labelledby="fes-title" className="mt-12 bg-[#FDF7F0] py-8 md:mt-16 md:py-10">
      <div className={wrap}>
        <Center id="fes-title" sub="Plan your trip around Nepal’s great celebrations">Festivals of Nepal</Center>
        <div className="mt-6">
          <Rail label="festivals">
            {FESTIVALS.map((f) => (
              <Link key={f.slug} to={`/festivals#${f.slug}`} className="group w-[70%] shrink-0 overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line sm:w-[calc(50%-8px)] lg:w-[calc(25%-12px)]">
                <Photo slug={f.slug} alt={`${f.name} festival`} className="aspect-[16/10]" />
                <span className="block p-3.5">
                  <b className="block text-[16px] text-ink">{f.name}</b>
                  <span className="mt-0.5 block text-[12.5px] font-semibold text-[#E2630F]">{f.when}</span>
                  <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-ink-soft">{f.text}</span>
                </span>
              </Link>
            ))}
          </Rail>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ homestay villages */

export function HomestayVillages() {
  return (
    <section id="villages" aria-labelledby="vil-title" className={`${wrap} mt-12 scroll-mt-24 md:mt-16`}>
      <Center id="vil-title" sub="Community homestay villages where we place guests with local families">Homestay Villages of Nepal</Center>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {HOMESTAY_VILLAGES.map((v) => (
          <li key={v.slug} className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line">
            <Photo slug={v.slug} alt={`${v.name}, ${v.where}`} className="aspect-[4/3]" />
            <div className="flex flex-1 flex-col p-4">
              <b className="text-[16px] text-ink">{v.name}</b>
              <span className="text-[12.5px] font-semibold text-forest">{v.people} · {v.where}</span>
              <span className="mt-1.5 text-[13.5px] leading-snug text-ink-soft">{v.text}</span>
              <a href={waLink(`Hello Mountain Planet Nepal, I would like a homestay in ${v.name} (${v.where}).`)} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-1 pt-3 text-[14px] font-bold text-[#E2630F] hover:underline">
                Ask for a homestay <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-xs text-muted">Photos show the villages, not individual host homes. We match you with a family when you enquire.</p>
    </section>
  );
}

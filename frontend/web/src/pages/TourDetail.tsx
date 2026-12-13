import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Share2, CalendarDays, Mountain, Gauge, Sun, Users, Check, X, Sparkles, MapPin, ChevronRight, ChevronDown, ShieldCheck, BedDouble } from 'lucide-react';
import { getTour, tours, notIncluded } from '../data/tours';
import CustomiseTrip, { openCustomise } from '../components/CustomiseTrip';
import TourReviews from '../components/TourReviews';
import { SaveButton } from '../components/PinCard';
import { WhatsAppButton } from '../components/WhatsApp';
import { Title, Rail, TourCard } from '../components/portal';
import { useStore, shareLink } from '../lib/store';
import { wrap, days, railItem } from '../lib/portal';
import NotFound from './NotFound';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'itinerary', label: 'Itinerary' },
  { id: 'hotels', label: 'Hotels' },
  { id: 'inclusions', label: 'Included / not included' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'customise', label: 'Customise' },
];

const card = 'rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6';

export default function TourDetail() {
  const { slug = '' } = useParams();
  const tour = getTour(slug);
  const { toast, askAgent } = useStore();
  const [openDays, setOpenDays] = useState<Set<number>>(() => new Set([0]));
  const toggleDay = (i: number) => setOpenDays((cur) => { const n = new Set(cur); if (n.has(i)) n.delete(i); else n.add(i); return n; });

  useEffect(() => {
    window.scrollTo(0, 0);
    if (tour) document.title = `${tour.title} · Mountain Planet Nepal`;
  }, [tour]);

  if (!tour) return <NotFound />;

  const similar = tours
    .filter((t) => t.slug !== tour.slug)
    .map((t) => ({ t, s: (t.category === tour.category ? 2 : 0) + (t.region === tour.region ? 3 : 0) - Math.abs(t.days - tour.days) / 100 }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.t)
    .slice(0, 8);

  const facts = [
    { i: CalendarDays, l: 'Duration', v: days(tour.days) },
    { i: Gauge, l: 'Difficulty', v: tour.difficulty },
    { i: Mountain, l: 'Max altitude', v: `${tour.maxAlt.toLocaleString()} m` },
    { i: Sun, l: 'Best season', v: tour.season },
    { i: Users, l: 'Group size', v: tour.groupSize },
    { i: MapPin, l: 'Region', v: tour.region },
  ];

  const priceCard = (
    <div className={card}>
      <p className="text-xs text-muted">{tour.price > 0 ? 'Starting from, per person' : 'Price'}</p>
      <p className="mt-0.5 text-[30px] font-bold leading-tight text-ink">{tour.price > 0 ? `US$${tour.price.toLocaleString()}` : 'On request'}</p>
      <p className="mt-1 text-xs text-muted">{tour.price > 0 ? `${days(tour.days)} · ${tour.season}` : 'Depends on your dates, group size and hotel category. Ask for a quote.'}</p>
      <div className="mt-5 space-y-2.5">
        <Link to={`/plan?tour=${tour.slug}`} className="flex w-full items-center justify-center rounded-xl bg-forest-deep py-3.5 text-[15px] font-bold uppercase tracking-wide text-white transition hover:bg-forest">Enquire now</Link>
        <WhatsAppButton message={`Hello Mountain Planet Nepal, I would like to know more about the ${tour.title} (${tour.days} days).`} label="Ask on WhatsApp" className="w-full !rounded-xl" />
        <a href="#customise" onClick={(e) => { e.preventDefault(); openCustomise(); }} className="flex w-full items-center justify-center rounded-xl py-2.5 text-sm font-bold text-[#C2530C] ring-1 ring-[#EE6A12]/50 hover:bg-[#FFF4EA]">Customise this trip</a>
        <button onClick={() => askAgent(`Tell me about ${tour.title}`)} className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-canvas">
          <Sparkles className="h-4 w-4 text-accent-deep" /> Ask our trip assistant
        </button>
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-ink-soft">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> Our team confirms dates, availability and the final price with you. Nothing is booked until you confirm.
      </p>
    </div>
  );

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      {/* breadcrumb + title row */}
      <div className="border-b border-line bg-white">
        <div className={`${wrap} py-5`}>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
            <Link to="/" className="hover:text-ink">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" /><Link to="/explore" className="hover:text-ink">Holidays</Link>
            <ChevronRight className="h-3.5 w-3.5" /><Link to={`/explore?cat=${encodeURIComponent(tour.category)}`} className="hover:text-ink">{tour.category}</Link>
            <ChevronRight className="h-3.5 w-3.5" /><span aria-current="page" className="font-semibold text-ink-soft">{tour.title}</span>
          </nav>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{tour.title}</h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <span>{days(tour.days)}</span>
                <span>·</span><span>{tour.region}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => shareLink(`/tour/${tour.slug}`, tour.title, toast)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-canvas" aria-label="Share this trip">
                <Share2 className="h-4 w-4" /> Share
              </button>
              <SaveButton slug={tour.slug} className="px-4 py-2 text-sm" />
            </div>
          </div>
        </div>
      </div>

      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[1fr_340px]`}>
        <div className="min-w-0 space-y-5">
          {/* photo */}
          <div className="relative overflow-hidden rounded-2xl shadow-card">
            <img src={tour.img} alt={tour.title} className="aspect-[16/9] w-full object-cover" />
            <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2.5 py-1 text-xs font-bold text-ink">{tour.category}</span>
          </div>

          {/* quick facts strip */}
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line shadow-card ring-1 ring-line sm:grid-cols-3 lg:grid-cols-6">
            {facts.map(({ i: Icon, l, v }) => (
              <div key={l} className="bg-white p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted"><Icon className="h-3.5 w-3.5 text-accent-deep" /> {l}</dt>
                <dd className="mt-1 text-sm font-bold leading-snug text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          {/* phones and tablets: price card sits here, before the details */}
          <div className="lg:hidden">{priceCard}</div>

          {/* section tabs */}
          <nav aria-label="On this page" className="no-scrollbar sticky top-16 z-20 -mx-4 flex gap-1 overflow-x-auto border-b border-line bg-[#F5F8FB]/95 px-4 backdrop-blur sm:mx-0 sm:px-0 lg:top-[52px]">
            {SECTIONS.filter((s) => s.id !== 'hotels' || tour.hotels).map((s) => (
              <a key={s.id} href={`#${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                className="shrink-0 border-b-[3px] border-transparent px-3 py-3 text-sm font-semibold text-ink-soft transition hover:border-accent-deep hover:text-accent-deep">
                {s.label}
              </a>
            ))}
          </nav>

          <section id="overview" aria-labelledby="ov-title" className={`${card} scroll-mt-36`}>
            <h2 id="ov-title" className="text-lg font-bold text-ink">Overview</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{tour.summary}</p>
          </section>

          <section id="highlights" aria-labelledby="hl-title" className={`${card} scroll-mt-36`}>
            <h2 id="hl-title" className="text-lg font-bold text-ink">Highlights</h2>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {tour.highlights.map((h) => (
                <li key={h} className="flex gap-2 text-[15px] text-ink-soft"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> {h}</li>
              ))}
            </ul>
          </section>

          <section id="itinerary" aria-labelledby="it-title" className={`${card} scroll-mt-36`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="it-title" className="text-lg font-bold text-ink">Day-by-day itinerary</h2>
              {tour.itinerary.some((d) => d.detail) && (
                <button type="button" onClick={() => setOpenDays(openDays.size === tour.itinerary.length ? new Set() : new Set(tour.itinerary.map((_, i) => i)))} className="text-sm font-semibold text-accent-deep hover:underline">
                  {openDays.size === tour.itinerary.length ? 'Close all days' : 'Open all days'}
                </button>
              )}
            </div>
            <ol className="mt-4 space-y-0">
              {tour.itinerary.map((d, i) => {
                const open = openDays.has(i) && !!d.detail;
                return (
                  <li key={`${d.day}-${i}`} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < tour.itinerary.length - 1 && <span className="absolute left-[27px] top-8 h-[calc(100%-24px)] w-px bg-line" aria-hidden />}
                    <span className="grid h-8 w-14 shrink-0 place-items-center rounded-lg bg-sky text-[11px] font-bold uppercase text-accent-deep">{d.day}</span>
                    <div className="min-w-0 flex-1 pt-1">
                      {d.detail ? (
                        <button type="button" onClick={() => toggleDay(i)} aria-expanded={open} className="flex w-full items-start justify-between gap-3 text-left text-[15px] font-semibold text-ink hover:text-accent-deep">
                          <span>{d.title}</span>
                          <ChevronDown className={`mt-0.5 h-4 w-4 shrink-0 text-muted transition ${open ? 'rotate-180' : ''}`} aria-hidden />
                        </button>
                      ) : (
                        <span className="text-[15px] font-semibold text-ink">{d.title}</span>
                      )}
                      {open && <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">{d.detail}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {tour.hotels && (
            <section id="hotels" aria-labelledby="ho-title" className={`${card} scroll-mt-36`}>
              <h2 id="ho-title" className="flex items-center gap-2 text-lg font-bold text-ink"><BedDouble className="h-5 w-5 text-accent-deep" /> Hotels</h2>
              <p className="mt-1 text-sm text-muted">Choose your hotel category. These are the hotels we use, or similar.</p>
              <div className="mt-4 overflow-x-auto rounded-xl ring-1 ring-line">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-canvas text-[12px] uppercase tracking-wide text-muted">
                    <tr>{tour.hotels.head.map((h, i) => <th key={i} scope="col" className="px-3 py-2.5 font-bold">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {tour.hotels.rows.map((r, i) => (
                      <tr key={i} className="border-t border-line align-top">
                        {r.map((c, j) => j === 0 ? <th key={j} scope="row" className="px-3 py-2.5 font-bold text-ink">{c.replace(/\*/g, '★')}</th> : <td key={j} className="px-3 py-2.5 text-ink-soft">{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section id="inclusions" aria-labelledby="in-title" className={`${card} scroll-mt-36`}>
            <h2 id="in-title" className="text-lg font-bold text-ink">What’s included and not included</h2>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-forest-deep">Included</h3>
                {tour.includes.length > 0 ? (
                  <ul className="mt-2.5 space-y-2.5">
                    {tour.includes.map((x) => (
                      <li key={x} className="flex gap-2 text-[15px] text-ink-soft"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> {x}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">Hotels, transfers, guide and entrance fees depend on the options you choose. Ask us and we will send the full list with your quote.</p>
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-red-700">Not included</h3>
                <ul className="mt-2.5 space-y-2.5">
                  {notIncluded(tour).map((x) => (
                    <li key={x} className="flex gap-2 text-[15px] text-ink-soft"><X className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> {x}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted">Want something from the right-hand list added? Ask for it in the customise form below.</p>
          </section>

          <TourReviews slug={tour.slug} title={tour.title} className={`${card} scroll-mt-36`} />

          <CustomiseTrip tour={tour} />
        </div>

        {/* price + enquiry card */}
        <aside aria-label="Price and enquiry" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          {priceCard}
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar-title" className={`${wrap} mt-12`}>
          <Title id="similar-title" sub="Other trips travellers compare with this one" link={{ to: `/explore?cat=${encodeURIComponent(tour.category)}`, label: `More ${tour.category.toLowerCase()}` }}>More like this</Title>
          <Rail label="similar trips">
            {similar.map((t) => <TourCard key={t.slug} t={t} className={railItem} />)}
          </Rail>
        </section>
      )}
    </div>
  );
}

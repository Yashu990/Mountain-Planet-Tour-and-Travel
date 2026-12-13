/**
 * Flights page sections in the travel-portal layout: routes by city, international connections,
 * "Explore flights" cards, airlines & airports, an article, FAQs and link lists.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plane, Globe2, Building2, Mountain, CloudSun, ShieldCheck, ArrowRight, ChevronDown } from 'lucide-react';
import { FLIGHT_ROUTES } from '../data/services';
import { DOMESTIC_AIRLINES, INTERNATIONAL_AIRLINES, NEPAL_AIRPORTS, INTERNATIONAL_DESTINATIONS } from '../data/flights';
import { tours } from '../data/tours';
import { Rail, TourCard } from './portal';
import { wrap, railItem, CITY_IMG } from '../lib/portal';

const BLUE = 'text-[#1A5FA8]';
const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
const flightLink = (from: string, to: string) => `/flights?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

function Center({ id, children, sub }: { id: string; children: React.ReactNode; sub?: string }) {
  return (
    <div className="text-center">
      <h2 id={id} className="text-[24px] font-bold tracking-tight text-ink sm:text-[34px]">{children}</h2>
      {sub && <p className="mt-1 text-[15px] text-ink-soft">{sub}</p>}
    </div>
  );
}

function CityThumb({ city }: { city: string }) {
  const img = CITY_IMG[city];
  return img
    ? <img src={img} alt="" loading="lazy" className="h-[70px] w-[75px] shrink-0 rounded-lg object-cover" />
    : <span className="grid h-[70px] w-[75px] shrink-0 place-items-center rounded-lg bg-sky text-[#1A5FA8]"><Plane className="h-7 w-7" /></span>;
}

/* ------------------------------------------------------------------ trips that include flights (offers row) */

export function FlightTrips() {
  const list = tours.filter((t) => t.category === 'Heli Tours' || t.includes.some((x) => /flight/i.test(x)) || t.highlights.some((x) => /flight/i.test(x)));
  if (!list.length) return null;
  return (
    <section aria-labelledby="ft-title" className={`${wrap} mt-10`}>
      <Center id="ft-title" sub="Packages that already include the flights">Trips With Flights Included</Center>
      <div className="mt-6"><Rail label="trips with flights">{list.map((t) => <TourCard key={t.slug} t={t} className={railItem} />)}</Rail></div>
    </section>
  );
}

/* ------------------------------------------------------------------ top domestic routes, grouped by city */

export function DomesticRoutesByCity() {
  const domestic = FLIGHT_ROUTES.filter((r) => (r.kind ?? 'domestic') === 'domestic');
  const cities = new Map<string, Set<string>>();
  for (const r of domestic) {
    if (!cities.has(r.from)) cities.set(r.from, new Set());
    if (!cities.has(r.to)) cities.set(r.to, new Set());
    cities.get(r.from)!.add(r.to);
    cities.get(r.to)!.add(r.from);
  }
  const list = [...cities.entries()].sort((a, b) => b[1].size - a[1].size);
  return (
    <section id="domestic" aria-labelledby="dom-title" className={`${wrap} mt-12 scroll-mt-24 md:mt-16`}>
      <Center id="dom-title">Top Domestic Flight Routes</Center>
      <ul className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(([city, to]) => (
          <li key={city} className="flex items-center gap-4">
            <CityThumb city={city} />
            <div className="min-w-0">
              <b className="block text-[19px] font-extrabold text-ink">{city}</b>
              <p className="text-[14px] leading-snug text-ink-soft">
                To:{' '}
                {[...to].map((d, i) => (
                  <span key={d}>{i > 0 && ', '}<Link to={flightLink(city, d)} onClick={toTop} className="hover:text-[#1A5FA8] hover:underline">{d}</Link></span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ international */

export function InternationalRoutes() {
  return (
    <section id="international" aria-labelledby="intl-title" className={`${wrap} mt-12 scroll-mt-24 md:mt-16`}>
      <Center id="intl-title" sub="Connections we help plan to and from Kathmandu">Top International Flight Routes</Center>
      <ul className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {INTERNATIONAL_DESTINATIONS.map((d) => (
          <li key={d.city}>
            <Link to={flightLink('Kathmandu', d.city.replace(/ \(.*\)/, ''))} onClick={toTop} className="group flex items-center gap-4">
              <span className="grid h-[70px] w-[75px] shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#E6F2FD] to-[#CFE6FA] text-[#1A5FA8]"><Globe2 className="h-7 w-7" /></span>
              <span className="min-w-0">
                <b className="block text-[19px] font-extrabold text-ink group-hover:text-[#1A5FA8]">{d.city}</b>
                <span className="block text-[14px] leading-snug text-ink-soft">From: Kathmandu · {d.how}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ explore flights cards */

const EXPLORE = [
  { Icon: Plane, h: 'Domestic Flights', p: 'City hops and mountain flights', cta: 'Explore', href: '#domestic' },
  { Icon: Globe2, h: 'International Flights', p: 'Connections to and from Kathmandu', cta: 'Explore', href: '#international' },
  { Icon: Building2, h: 'Airlines in Nepal', p: 'Who flies where', cta: 'View', href: '#airlines' },
  { Icon: Mountain, h: 'Lukla & Mountain Flights', p: 'Weather, Ramechhap & baggage', cta: 'Read', href: '#faq' },
  { Icon: CloudSun, h: 'Good to Know', p: 'Tips before you fly', cta: 'Read', href: '#tips' },
  { Icon: ShieldCheck, h: 'Airports in Nepal', p: 'All airports and their codes', cta: 'Explore', href: '#airports' },
];

export function ExploreFlights() {
  const go = (href: string) => (e: React.MouseEvent) => { e.preventDefault(); document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return (
    <section aria-labelledby="exf-title" className={`${wrap} mt-12 md:mt-16`}>
      <Center id="exf-title">Explore Flights</Center>
      <ul className="mx-auto mt-10 grid max-w-[1020px] gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {EXPLORE.map(({ Icon, h, p, cta, href }) => (
          <li key={h}>
            <a href={href} onClick={go(href)} className="group relative block rounded-xl border border-[#BFDDF7] bg-white px-5 pb-5 pt-10 transition hover:shadow-card">
              <span className="absolute -top-7 left-4 grid h-14 w-14 place-items-center rounded-full bg-[#EAF4FD] text-[#2A86D6]"><Icon className="h-6 w-6" strokeWidth={1.5} /></span>
              <b className="block text-[20px] font-extrabold text-ink">{h}</b>
              <span className="mt-1 block text-[15px] text-muted">{p}</span>
              <span className={`mt-3 inline-flex items-center gap-1 text-[14px] font-bold ${BLUE}`}>{cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ airlines + airports */

export function AirlinesAndAirports() {
  return (
    <section aria-label="Airlines and airports" className={`${wrap} mt-12 grid gap-6 md:mt-16 lg:grid-cols-2`}>
      <div id="airlines" className="scroll-mt-24 rounded-xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-[22px] font-extrabold text-ink">Airlines in Nepal</h2>
        <h3 className="mt-4 text-[13px] font-bold uppercase tracking-wider text-muted">Domestic</h3>
        <ul className="mt-2 divide-y divide-line">
          {DOMESTIC_AIRLINES.map((a) => (
            <li key={a.name} className="flex items-baseline justify-between gap-4 py-2"><b className="text-[15px] text-ink">{a.name}</b><span className="text-right text-[13px] text-muted">{a.note}</span></li>
          ))}
        </ul>
        <h3 className="mt-5 text-[13px] font-bold uppercase tracking-wider text-muted">International, to and from Kathmandu</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{INTERNATIONAL_AIRLINES.join(' · ')}</p>
        <p className="mt-3 text-[12px] text-muted">Airline networks change each season; we confirm current options when you enquire.</p>
      </div>
      <div id="airports" className="scroll-mt-24 rounded-xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-[22px] font-extrabold text-ink">Airports in Nepal</h2>
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {NEPAL_AIRPORTS.map((a) => (
            <li key={a.code} className="flex items-center gap-3 border-b border-line py-2">
              <span className={`w-11 shrink-0 font-mono text-[14px] font-bold ${BLUE}`}>{a.code}</span>
              <span className="min-w-0"><b className="block truncate text-[14px] font-semibold text-ink">{a.city}</b><span className="block truncate text-[12px] text-muted">{a.name}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ article with "Read more" */

export function FlightArticle() {
  const [more, setMore] = useState(false);
  const p = 'mt-2 text-[15px] leading-relaxed text-ink-soft';
  const h = 'mt-6 text-[18px] font-extrabold text-ink';
  return (
    <section aria-labelledby="art-title" className={`${wrap} mt-12 md:mt-16`}>
      <h2 id="art-title" className="text-[22px] font-extrabold text-ink">Flight Booking in Nepal, Made Simple</h2>
      <p className={p}>Flying is often the first step of a Nepal trip: a mountain flight to Lukla for Everest, a short hop to Pokhara for the Annapurnas, or a flight to Bharatpur for a Chitwan safari. Mountain Planet Nepal plans those flights around your itinerary. Send your route and dates, and our Kathmandu team checks schedules and fares with the airlines and books once you confirm.</p>
      <h3 className={h}>Domestic flights: the quickest way across the Himalaya</h3>
      <p className={p}>Domestic flights connect Kathmandu with Pokhara, Lukla, Bharatpur, Bhairahawa, Biratnagar, Nepalgunj and other cities in under an hour, journeys that take a full day or more by road. Mountain airstrips such as Lukla and Jomsom are served by small aircraft that fly in the morning, when the weather is clearest.</p>
      {more && (
        <>
          <p className={p}>Because these flights depend on visibility, we build buffer days into trekking itineraries and arrange road transfers to Ramechhap when Lukla flights move there in peak season. We also check baggage limits for your route, since small aircraft carry less than city flights.</p>
          <h3 className={h}>International flights: arriving in Kathmandu</h3>
          <p className={p}>Tribhuvan International Airport in Kathmandu is the main gateway, with non-stop flights from India, the Gulf, Turkey and Southeast Asia, and one-stop connections from Europe, the Americas and Australia. Gautam Buddha International Airport near Lumbini and Pokhara International Airport were also built for international flights. Tell us where you are flying from, and we help plan arrival and departure dates around your trip.</p>
          <h3 className={h}>More than a ticket</h3>
          <p className={p}>We can add an airport pickup, a hotel, a trek, a safari or a full holiday to your flights, so everything fits together and one local team looks after the whole journey.</p>
        </>
      )}
      <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="mt-4 rounded-full bg-[#2A86D6] px-4 py-1.5 text-[13px] font-bold text-white hover:bg-[#1A5FA8]">{more ? 'Read less' : 'Read more'}</button>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ accordion */

export function FaqAccordion({ items, title = 'FAQ’s', id = 'faq' }: { items: { q: string; a: string }[]; title?: string; id?: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${wrap} mt-12 scroll-mt-24 md:mt-16`}>
      <h2 id={`${id}-title`} className="text-center text-[28px] font-extrabold text-ink sm:text-[36px]">{title}</h2>
      <ul className="mt-6 divide-y divide-line">
        {items.map((f, i) => {
          const on = open === i;
          return (
            <li key={f.q}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={`${id}-a-${i}`} onClick={() => setOpen(on ? null : i)}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-semibold text-ink hover:text-[#1A5FA8] sm:text-[19px]">
                  {f.q}
                  <ChevronDown className={`h-5 w-5 shrink-0 transition ${on ? 'rotate-180' : ''}`} />
                </button>
              </h3>
              <div id={`${id}-a-${i}`} hidden={!on} className="pb-5 text-[15px] leading-relaxed text-ink-soft">{f.a}</div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ dense link lists */

export function FlightLinkLists() {
  const row = 'text-[13px] leading-relaxed text-ink-soft';
  const all = FLIGHT_ROUTES.flatMap((r) => [[r.from, r.to], [r.to, r.from]]).filter(([a, b], i, arr) => arr.findIndex(([x, y]) => x === a && y === b) === i);
  return (
    <section aria-label="Flight links" className={`${wrap} mt-12 space-y-3 md:mt-16`}>
      <p className={row}>
        <b className="text-ink">Top Flight Routes – </b>
        {all.map(([a, b], i) => <span key={a + b}>{i > 0 && ', '}<Link to={flightLink(a, b)} onClick={toTop} className="hover:text-[#1A5FA8] hover:underline">{a} To {b} Flights</Link></span>)}
      </p>
      <p className={row}><b className="text-ink">Domestic Airlines – </b>{DOMESTIC_AIRLINES.map((a) => a.name).join(', ')}</p>
      <p className={row}><b className="text-ink">International Airlines – </b>{INTERNATIONAL_AIRLINES.join(', ')}</p>
      <p className={row}><b className="text-ink">Airports in Nepal – </b>{NEPAL_AIRPORTS.map((a) => `${a.name} (${a.code})`).join(', ')}</p>
    </section>
  );
}

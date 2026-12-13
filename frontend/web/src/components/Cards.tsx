import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Check, Plane, BedDouble, House, Car, Luggage, Mountain, Bus, Truck, CarFront, Users, Sparkles } from 'lucide-react';
import type { Tour } from '../data/tours';
import { TONES, enquiryText, type Promotion, type Service, type ServiceId, type StayCategory, type Vehicle, type Property } from '../data/services';
import { WhatsAppButton } from './WhatsApp';
import { ArtFor } from './DestinationArt';
import { SaveButton } from './PinCard';

export const SERVICE_ICON: Record<ServiceId, typeof Plane> = { flights: Plane, hotels: BedDouble, homestays: House, packages: Luggage, cars: Car, tours: Mountain };
const VEHICLE_ICON: Record<Vehicle['icon'], typeof Plane> = { car: CarFront, suv: Car, jeep: Truck, van: Bus, bus: Bus, plane: Plane };

/* ------------------------------------------------------------- packages */

export type PackageItem =
  | { kind: 'tour'; tour: Tour }
  | { kind: 'custom'; title: string; destination: string; overview: string; highlights: string[]; to: string; art: 'mithila' };

export function PackageCard({ item }: { item: PackageItem }) {
  const isTour = item.kind === 'tour';
  const title = isTour ? item.tour.title : item.title;
  const to = isTour ? `/tour/${item.tour.slug}` : item.to;
  const destination = isTour ? item.tour.region : item.destination;
  const overview = isTour ? item.tour.summary : item.overview;
  const highlights = (isTour ? item.tour.highlights : item.highlights).slice(0, 3);
  const message = isTour
    ? enquiryText(`${item.tour.title} (${item.tour.days} days)`, {})
    : enquiryText(item.title, {});
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line/70 transition duration-500 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[16/11] overflow-hidden bg-sage">
        {isTour ? (
          <img src={item.tour.img} alt={item.tour.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none" />
        ) : (
          <ArtFor kind={item.art} className="h-full w-full transition duration-700 group-hover:scale-105 motion-reduce:transition-none" />
        )}
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
          <CalendarDays className="h-3.5 w-3.5 text-forest" /> {isTour ? (item.tour.days === 1 ? '1 day' : `${item.tour.days} days`) : 'Tailor-made length'}
        </span>
        {isTour && <SaveButton slug={item.tour.slug} variant="icon" className="absolute right-4 top-4" />}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-deep"><MapPin className="h-3.5 w-3.5" /> {destination}</p>
        <h3 className="mt-2 font-display text-[22px] font-semibold leading-snug text-ink"><Link to={to} className="hover:text-forest-deep">{title}</Link></h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{overview}</p>
        <ul className="mt-4 space-y-1.5 text-[13px] text-ink-soft">
          {highlights.map((h) => <li key={h} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> <span className="line-clamp-1">{h}</span></li>)}
        </ul>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link to={to} className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-sage px-3 py-2.5 text-sm font-semibold text-forest-deep transition hover:bg-forest-deep hover:text-white">
            View details <ArrowRight className="h-4 w-4" />
          </Link>
          <WhatsAppButton message={message} label="WhatsApp" size="sm" className="flex-1 whitespace-nowrap !px-3" />
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------- services */

export function ServiceCard({ s }: { s: Service }) {
  const Icon = SERVICE_ICON[s.id];
  const tone = TONES[s.tone];
  return (
    <Link to={s.to} className={`group flex h-full flex-col overflow-hidden rounded-[28px] p-3 transition duration-500 hover:-translate-y-1 hover:shadow-lift ${tone.bg}`}>
      <div className="relative overflow-hidden rounded-[22px]">
        <img src={s.img} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none" />
        <span className={`absolute left-3 top-3 grid h-11 w-11 place-items-center rounded-2xl shadow-card ${tone.chip}`}><Icon className="h-5 w-5" /></span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
        <h3 className="font-display text-2xl font-semibold text-ink">{s.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.text}</p>
        <span className={`mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold ${tone.accent}`}>
          {s.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------- stays */

export function StayCategoryCard({ c, compact = false }: { c: StayCategory; compact?: boolean }) {
  const tone = TONES[c.tone];
  if (compact) {
    return (
      <Link to={`/stays#${c.id}`} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[26px] p-4 text-white shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        {c.img && <img src={c.img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/80 via-ink/15 to-transparent" />
        <h3 className="font-display text-xl font-semibold leading-tight">{c.title}</h3>
        <span className="mt-1 text-xs text-white/85">{c.bestFor}</span>
      </Link>
    );
  }
  return (
    <article id={c.id} className={`grid scroll-mt-28 overflow-hidden rounded-[28px] sm:grid-cols-[0.9fr_1.1fr] ${tone.bg}`}>
      {c.img && <img src={c.img} alt="" loading="lazy" className="h-56 w-full object-cover sm:h-full" />}
      <div className="flex flex-col p-6 sm:p-7">
        <h3 className="font-display text-2xl font-semibold text-ink">{c.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{c.text}</p>
        <p className={`mt-3 flex items-center gap-1.5 text-xs font-semibold ${tone.accent}`}><Users className="h-4 w-4" /> Best for: {c.bestFor}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <WhatsAppButton size="sm" label="Enquire" message={enquiryText(c.title, { Destination: '', Dates: '', Guests: '' })} />
          <Link to={`/plan?msg=${encodeURIComponent(enquiryText(c.title, {}))}`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:text-forest-deep">Email enquiry</Link>
        </div>
      </div>
    </article>
  );
}

export function PropertyCard({ p }: { p: Property }) {
  return (
    <article className="overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line/70">
      {p.images[0] && <img src={p.images[0]} alt={p.name} loading="lazy" className="aspect-[16/10] w-full object-cover" />}
      <div className="p-6">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-deep"><MapPin className="h-3.5 w-3.5" /> {p.location}</p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-ink">{p.name}</h3>
        <p className="mt-2 text-sm text-muted">{p.description}</p>
        {p.facilities.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">{p.facilities.map((f) => <li key={f} className="rounded-full bg-sage px-3 py-1 text-xs font-medium text-forest-deep">{f}</li>)}</ul>
        )}
        <WhatsAppButton size="sm" className="mt-5" message={enquiryText(`${p.name}, ${p.location}`, { Dates: '', Guests: '' })} />
      </div>
    </article>
  );
}

/* ------------------------------------------------------------- vehicles */

export function VehicleCard({ v, compact = false }: { v: Vehicle; compact?: boolean }) {
  const Icon = VEHICLE_ICON[v.icon];
  const tone = TONES[v.tone];
  return (
    <article className={`flex h-full flex-col rounded-[28px] transition duration-500 hover:-translate-y-1 hover:shadow-card ${compact ? 'p-4 sm:p-6' : 'p-6'} ${tone.bg}`}>
      {v.img ? (
        <img src={v.img} alt={v.title} loading="lazy" className="aspect-[16/10] w-full rounded-[20px] object-cover" />
      ) : (
        <span className={`grid h-14 w-14 place-items-center rounded-2xl shadow-card ${tone.chip}`}><Icon className="h-7 w-7" /></span>
      )}
      <h3 className={`mt-5 font-display font-semibold leading-tight text-ink ${compact ? 'text-xl sm:text-2xl' : 'text-2xl'}`}>{v.title}</h3>
      {!compact && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{v.text}</p>}
      <p className={`mt-3 text-xs font-semibold ${tone.accent}`}>Best for: {v.bestFor}</p>
      {v.capacity && <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-ink-soft"><Users className="h-4 w-4" /> {v.capacity}</p>}
      <div className="mt-auto pt-5">
        {compact ? (
          <Link to="/car-rentals" className={`inline-flex items-center gap-1.5 text-sm font-semibold ${tone.accent}`}>Enquire <ArrowRight className="h-4 w-4" /></Link>
        ) : (
          <WhatsAppButton size="sm" label="Enquire on WhatsApp" message={enquiryText(`${v.title} with driver`, { 'Pickup location': '', Dates: '', Passengers: '' })} />
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------- promotions */

export function PromoBanner({ p }: { p: Promotion }) {
  const tone = TONES[p.tone];
  return (
    <Link to={p.to} className={`group relative flex min-h-[220px] overflow-hidden rounded-[28px] transition duration-500 hover:-translate-y-1 hover:shadow-lift ${tone.bg}`}>
      <div className="relative z-10 flex max-w-[62%] flex-col p-6 sm:p-7">
        <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ${tone.chip}`}><Sparkles className="h-3 w-3" /> {p.eyebrow}</span>
        <h3 className="mt-3 font-display text-2xl font-semibold leading-tight text-ink">{p.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.text}</p>
        <span className={`mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold ${tone.accent}`}>{p.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
      </div>
      <div className="absolute inset-y-0 right-0 w-[42%] overflow-hidden">
        {p.img ? (
          <img src={p.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none [mask-image:linear-gradient(90deg,transparent,black_35%)]" />
        ) : (
          <ArtFor kind="mithila" className="h-full w-full transition duration-700 group-hover:scale-105 motion-reduce:transition-none [mask-image:linear-gradient(90deg,transparent,black_35%)]" />
        )}
      </div>
    </Link>
  );
}

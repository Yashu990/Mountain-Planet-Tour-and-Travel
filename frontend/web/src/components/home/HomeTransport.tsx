import { Link } from 'react-router-dom';
import { ArrowRight, Plane, Info } from 'lucide-react';
import { VEHICLE_ICON } from '../../lib/icons';
import { VEHICLES, ROAD_ROUTES, FLIGHT_ROUTES, enquiryText, waLink } from '../../data/services';
import { WhatsAppIcon } from '../BookingWidget';
import { Reveal, SectionHead } from '../ui';
import { h2 } from '../../lib/uiTokens';


/** Car rentals: a fleet of vehicle types beside a board of popular road routes. */
export function HomeCars() {
  return (
    <section id="cars" aria-labelledby="cars-title" className="mx-auto mt-24 max-w-7xl px-4 sm:mt-28 sm:px-6">
      <div className="overflow-hidden rounded-[36px] bg-sky p-5 sm:p-10 lg:p-12">
        <SectionHead id="cars-title" tone="eyebrow-blue" eyebrow="Car rentals & transfers" title="Comfortable travel," accent="door to door" text="Every vehicle comes with an experienced local driver who knows the mountain roads." link={{ to: '/car-rentals', label: 'Car rental enquiry' }} />
        <div className="mt-10 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {VEHICLES.map((v, k) => {
              const Icon = VEHICLE_ICON[v.icon];
              return (
                <Reveal as="li" key={v.id} delay={k * 0.05}>
                  <Link to={`/car-rentals#${v.id}`} className="group flex h-full flex-col rounded-[24px] bg-white/85 p-4 ring-1 ring-white transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-card sm:p-5">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky text-sky-deep transition group-hover:bg-sky-deep group-hover:text-white"><Icon className="h-6 w-6" /></span>
                    <b className="mt-4 font-display text-lg font-medium leading-tight text-ink sm:text-xl">{v.title}</b>
                    <span className="mt-1 text-xs leading-snug text-muted">{v.bestFor}</span>
                    {v.capacity && <span className="mt-2 text-xs font-semibold text-sky-deep">{v.capacity}</span>}
                  </Link>
                </Reveal>
              );
            })}
          </ul>
          <Reveal delay={0.1} className="rounded-[26px] bg-white p-5 shadow-card sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Popular road routes</p>
            <ul className="mt-3 divide-y divide-line">
              {ROAD_ROUTES.slice(0, 6).map((r) => (
                <li key={r.from + r.to} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm text-ink">{r.from} <span className="text-sky-deep">→</span> {r.to}</b>
                    <span className="block truncate text-xs text-muted">{r.good}</span>
                  </span>
                  <a href={waLink(enquiryText(`a vehicle with driver: ${r.from} to ${r.to}`, { Date: '', Passengers: '' }))} target="_blank" rel="noreferrer" aria-label={`Ask about a vehicle from ${r.from} to ${r.to} on WhatsApp`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage text-[#1DA851] transition hover:bg-whatsapp hover:text-[#073B1C]">
                    <WhatsAppIcon className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** Flights: a departures-board style list of domestic routes. Routes only: no schedules or fares. */
export function HomeFlights() {
  return (
    <section id="flights" aria-labelledby="fl-title" className="mx-auto mt-24 max-w-7xl px-4 sm:mt-28 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
        <Reveal>
          <p className="eyebrow eyebrow-blue">Flights</p>
          <h2 id="fl-title" className={`mt-4 ${h2}`}>Fly in, <em className="font-normal italic text-sky-deep">fly higher</em></h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">Mountain flights to Lukla and Jomsom, quick hops to Pokhara, Chitwan and Lumbini, and help with international connections. Send us your route and dates and we check schedules and fares with the airlines.</p>
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-canvas p-4 text-sm text-ink-soft"><Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> We don’t show live flight times or prices online. Mountain flights depend on the weather.</p>
          <Link to="/flights" className="mt-6 inline-flex items-center gap-2 rounded-full bg-sky-deep px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-accent">Request a flight <ArrowRight className="h-4 w-4" /></Link>
        </Reveal>
        <Reveal delay={0.1} className="overflow-hidden rounded-[28px] bg-white shadow-float ring-1 ring-line">
          <div className="flex items-center justify-between border-b border-line bg-canvas px-5 py-3.5">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Plane className="h-4 w-4 -rotate-45 text-sky-deep" /> Domestic routes</span>
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted ring-1 ring-line">By enquiry</span>
          </div>
          <ul className="divide-y divide-line">
            {FLIGHT_ROUTES.map((r) => (
              <li key={r.from + r.to}>
                <Link to={`/flights?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`} className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-3.5 transition hover:bg-canvas/60">
                  <span className="flex items-center gap-1.5 font-mono text-sm font-bold tracking-wider text-ink">
                    <span className="rounded-md bg-ink px-1.5 py-1 text-white">{r.fromCode}</span>
                    <span className="text-muted">→</span>
                    <span className="rounded-md bg-sky px-1.5 py-1 text-sky-deep">{r.toCode}</span>
                  </span>
                  <span className="min-w-0">
                    <b className="block text-sm text-ink">{r.from} to {r.to}</b>
                    <span className="block truncate text-xs text-muted">{r.note}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky px-3 py-1.5 text-xs font-semibold text-sky-deep transition group-hover:bg-sky-deep group-hover:text-white">Enquire <ArrowRight className="h-3.5 w-3.5" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

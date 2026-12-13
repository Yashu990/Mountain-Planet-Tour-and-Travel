import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Mountain, Route, Users, ShieldCheck } from 'lucide-react';
import { VEHICLES, ROAD_ROUTES, enquiryText, waLink, TONES } from '../data/services';
import BookingWidget, { WhatsAppIcon } from '../components/BookingWidget';
import PageHeader from './PageHeader';
import { WhatsAppButton } from '../components/WhatsApp';
import { VEHICLE_ICON } from '../lib/icons';
import { Reveal, SectionHead } from '../components/ui';

const uses = [
  { Icon: Camera, h: 'Sightseeing', p: 'Full or half-day vehicles for Kathmandu Valley, Bhaktapur, Patan, Nagarkot and Pokhara.', msg: 'a vehicle for sightseeing' },
  { Icon: Mountain, h: 'Trekking transfers', p: 'Drop-offs and pickups at trailheads such as Nayapul, Besisahar, Syabrubesi and Jomsom.', msg: 'a trekking transfer' },
  { Icon: Route, h: 'Long-distance journeys', p: 'Kathmandu to Pokhara, Chitwan, Lumbini, Janakpur and cross-country road trips.', msg: 'a long-distance journey' },
];

export default function CarRentals() {
  useEffect(() => { document.title = 'Car Rentals & Transfers · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader bg="/img/mustang.jpg" search={<BookingWidget initial="cars" overlap={false} portal title="Car rental enquiry" bare />} eyebrow="Car rentals & transport" title="Travel your way," accent="with a local driver." tone="bg-sky" img="/img/mustang.jpg" imgAlt="A road through the red cliffs of Mustang"
        text="Vehicles with experienced local drivers for airport transfers, sightseeing, trekking trailheads and long road trips across Nepal." />

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <SectionHead eyebrow="Our vehicles" tone="eyebrow-blue" title="Choose a" accent="vehicle" text="Every vehicle comes with a driver. Tell us your group size and route and we will confirm the right vehicle, availability and price." />
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {VEHICLES.map((v, k) => {
            const Icon = VEHICLE_ICON[v.icon];
            const tone = TONES[v.tone];
            return (
              <Reveal as="li" key={v.id} delay={(k % 3) * 0.06}>
                <article id={v.id} className="group flex h-full scroll-mt-28 flex-col overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line transition hover:-translate-y-1 hover:shadow-lift">
                  <div className={`relative flex h-40 items-center justify-center overflow-hidden ${tone.bg.replace(' ring-1 ring-line', '')}`}>
                    {v.img ? <img src={v.img} alt={v.title} loading="lazy" className="h-full w-full object-cover" /> : (
                      <>
                        <span className="topo absolute inset-0 opacity-70" aria-hidden />
                        <Icon className={`relative h-16 w-16 transition duration-500 group-hover:translate-x-2 ${tone.accent}`} strokeWidth={1.4} />
                      </>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-display text-2xl font-medium text-ink">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{v.text}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-forest-deep"><Users className="h-4 w-4" /> Best for: {v.bestFor}</p>
                    {v.capacity && <p className="mt-1 text-xs font-semibold text-ink-soft">{v.capacity}</p>}
                    <div className="mt-auto pt-5"><WhatsAppButton size="sm" label="Enquire on WhatsApp" message={enquiryText(`${v.title} with driver`, { 'Pickup location': '', Dates: '', Passengers: '' })} /></div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="rounded-[30px] bg-canvas p-6 ring-1 ring-line sm:p-8">
            <h2 className="font-display text-3xl font-medium text-ink">Popular road routes</h2>
            <ul className="mt-5 divide-y divide-line">
              {ROAD_ROUTES.map((r) => (
                <li key={r.from + r.to} className="flex items-center gap-3 py-3.5">
                  <span className="min-w-0 flex-1"><b className="block text-ink">{r.from} <span className="text-sky-deep">→</span> {r.to}</b><span className="text-sm text-muted">{r.good}</span></span>
                  <a href={waLink(enquiryText(`a vehicle with driver: ${r.from} to ${r.to}`, { Date: '', Passengers: '' }))} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">
                    <WhatsAppIcon className="h-4 w-4 text-[#1DA851]" /> Ask
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            {uses.map(({ Icon, h, p, msg }) => (
              <div key={h} className="flex flex-col gap-4 rounded-[26px] bg-white p-6 shadow-card ring-1 ring-line sm:flex-row sm:items-center">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sage text-forest-deep"><Icon className="h-5 w-5" /></span>
                <div className="flex-1"><h3 className="font-semibold text-ink">{h}</h3><p className="mt-1 text-sm text-muted">{p}</p></div>
                <Link to={`/plan?msg=${encodeURIComponent(enquiryText(msg, {}))}`} className="inline-flex shrink-0 items-center rounded-full bg-canvas px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">Enquire</Link>
              </div>
            ))}
            <p className="flex items-start gap-2 rounded-2xl bg-sage p-4 text-sm text-ink-soft"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> Prices depend on the route, vehicle and number of days. Our team confirms the price with you before anything is booked.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

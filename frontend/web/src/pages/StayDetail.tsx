import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Users, MapPin } from 'lucide-react';
import { STAY_CATEGORIES, PROPERTIES, enquiryText } from '../data/services';
import BookingWidget from '../components/BookingWidget';
import { PropertyCard } from '../components/Cards';
import { WhatsAppButton } from '../components/WhatsApp';
import NotFound from './NotFound';

/** Where each style of stay is typically found, and what to ask for. General guidance, not listings. */
const DETAILS: Record<string, { where: string[]; ask: string[] }> = {
  luxury: { where: ['Kathmandu', 'Pokhara', 'Chitwan'], ask: ['Mountain or garden view rooms', 'Airport pickup', 'Spa or pool, if important to you'] },
  boutique: { where: ['Bhaktapur', 'Patan', 'Kathmandu', 'Bandipur'], ask: ['Heritage building or courtyard', 'Walking distance to the old town', 'Rooftop views'] },
  resorts: { where: ['Pokhara', 'Nagarkot', 'Chitwan', 'Dhulikhel'], ask: ['Lake, jungle or mountain setting', 'Family rooms', 'Activities included'] },
  budget: { where: ['Thamel (Kathmandu)', 'Lakeside (Pokhara)', 'Sauraha (Chitwan)', 'Lumbini'], ask: ['Central location', 'Private bathroom', 'Breakfast included'] },
  lodges: { where: ['Everest (Khumbu)', 'Annapurna', 'Langtang', 'Manaslu'], ask: ['Attached bathroom where available', 'Hot shower and charging', 'Room heating in high villages'] },
};

export default function StayDetail() {
  const { id = '' } = useParams();
  const c = STAY_CATEGORIES.find((x) => x.id === id);
  useEffect(() => { if (c) document.title = `${c.title} · Mountain Planet Nepal`; }, [c]);
  if (id === 'homestays') return <Navigate to="/homestays" replace />;
  if (!c) return <NotFound />;
  const d = DETAILS[c.id] ?? { where: [], ask: [] };
  const props = PROPERTIES.filter((p) => p.category === c.id);
  const others = STAY_CATEGORIES.filter((x) => x.id !== c.id);

  return (
    <div className="pb-8">
      <section className="px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="relative isolate mx-auto flex min-h-[46svh] max-w-[1440px] items-end overflow-hidden rounded-[32px] text-white sm:rounded-[44px]">
          {c.img && <img src={c.img} alt="" className="kenburns absolute inset-0 -z-20 h-full w-full object-cover" />}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/80 via-ink/25 to-ink/10" />
          <div className="w-full px-6 pb-10 sm:px-10 lg:px-12">
            <Link to="/stays" className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm text-white backdrop-blur hover:bg-white/25"><ArrowLeft className="h-4 w-4" /> All stays</Link>
            <h1 className="font-display text-5xl font-medium tracking-tight sm:text-7xl">{c.title}</h1>
            <p className="mt-3 max-w-xl text-lg text-white/85">{c.text}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <div className="rounded-[28px] bg-canvas p-6 ring-1 ring-line sm:p-8">
            <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep"><Users className="h-4 w-4" /> Best for: {c.bestFor}</p>
            <h2 className="mt-5 font-display text-2xl font-medium text-ink">Where you’ll find them</h2>
            <ul className="mt-3 flex flex-wrap gap-2">{d.where.map((w) => <li key={w} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-medium text-ink ring-1 ring-line"><MapPin className="h-3.5 w-3.5 text-forest" /> {w}</li>)}</ul>
            <h2 className="mt-7 font-display text-2xl font-medium text-ink">Good things to ask for</h2>
            <ul className="mt-3 space-y-2">{d.ask.map((a) => <li key={a} className="flex items-start gap-2.5 text-ink-soft"><Check className="mt-0.5 h-5 w-5 shrink-0 text-forest" /> {a}</li>)}</ul>
          </div>
          {props.length > 0 && (
            <div>
              <h2 className="font-display text-3xl font-medium text-ink">Partner properties</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">{props.map((p) => <PropertyCard key={p.name} p={p} />)}</div>
            </div>
          )}
        </div>
        <aside className="h-fit rounded-[28px] bg-white p-6 shadow-card ring-1 ring-line lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-medium text-ink">Get hand-picked options</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">We don’t show live room availability online. Send your destination and dates and our team replies with suitable {c.title.toLowerCase()} and current prices.</p>
          <WhatsAppButton className="mt-5 w-full" message={enquiryText(c.title, { Destination: '', 'Check-in': '', 'Check-out': '', Guests: '', Budget: '' })} />
          <a href="#stay-search" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-canvas py-3 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">Use the search form <ArrowRight className="h-4 w-4" /></a>
        </aside>
      </div>

      <div id="stay-search" className="scroll-mt-28">
        <BookingWidget initial="hotels" overlap={false} portal prefill={{ Destination: d.where[0]?.replace(/ \(.*\)/, '') ?? '' }} title={`${c.title} enquiry`} />
      </div>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-medium text-ink">Other styles of stay</h2>
        <ul className="no-scrollbar snap-row -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {others.map((o) => (
            <li key={o.id} className="w-[44%] shrink-0 sm:w-auto">
              <Link to={o.id === 'homestays' ? '/homestays' : `/stays/${o.id}`} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[22px] p-4 text-white">
                {o.img && <img src={o.img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/80 to-transparent" />
                <b className="font-display text-lg font-medium leading-tight">{o.title}</b>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

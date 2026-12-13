import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, ArrowRight, CalendarDays } from 'lucide-react';
import { PLACES, FESTIVALS, CABLE_CARS, type PlaceKind, type Province } from '../data/nepal';
import { PageBand, Title, Rail } from '../components/portal';
import Photo from '../components/Photo';
import { wrap, railItem } from '../lib/portal';
import { waLink } from '../data/services';

const KINDS: ('All' | PlaceKind)[] = ['All', 'UNESCO Heritage', 'Temple', 'Stupa & Monastery', 'Palace & Old Town', 'Museum', 'Lake', 'National Park', 'Viewpoint & Village'];
const AREAS: ('All' | Province)[] = ['All', 'Kathmandu Valley', 'Pokhara & Gandaki', 'Mustang & Manang', 'Everest & East', 'Terai & Lumbini', 'Far West & Karnali'];

/** Temples, heritage sites and places across Nepal, with filters by type and region. */
export default function Heritage() {
  const [params, setParams] = useSearchParams();
  const kind = (params.get('type') ?? 'All') as 'All' | PlaceKind;
  const area = (params.get('region') ?? 'All') as 'All' | Province;
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v === 'All') p.delete(k); else p.set(k, v); setParams(p, { replace: true, preventScrollReset: true }); };
  useEffect(() => { document.title = 'Temples, Heritage & Places to Visit in Nepal · Mountain Planet Nepal'; }, []);

  const list = useMemo(() => PLACES.filter((p) => (kind === 'All' || p.kind === kind) && (area === 'All' || p.area === area)), [kind, area]);
  const chip = (on: boolean) => `shrink-0 rounded-full px-4 py-1.5 text-[14px] font-semibold transition ${on ? 'bg-[#2A86D6] text-white' : 'bg-white text-ink ring-1 ring-line hover:text-[#1A5FA8]'}`;

  return (
    <div className="-mb-24 bg-white pb-24">
      <PageBand title="Temples, Heritage & Places of Nepal" sub={`${PLACES.length} places: UNESCO World Heritage Sites, temples, monasteries, old towns, lakes and viewpoints`} crumbs={[{ label: 'Temples & Heritage' }]} />

      <div className={`${wrap} mt-6`}>
        <div role="group" aria-label="Type of place" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => set('type', k)} className={chip(kind === k)}>{k === 'All' ? 'All places' : k}</button>)}
        </div>
        <div role="group" aria-label="Region" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {AREAS.map((a) => (
            <button key={a} type="button" aria-pressed={area === a} onClick={() => set('region', a)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${area === a ? 'bg-sky text-[#1A5FA8] ring-1 ring-[#2A86D6]/40' : 'text-ink-soft hover:bg-canvas'}`}>
              <MapPin className="h-3.5 w-3.5" /> {a === 'All' ? 'All regions' : a}
            </button>
          ))}
        </div>

        <p className="mt-5 text-sm font-semibold text-ink">{list.length} {list.length === 1 ? 'place' : 'places'}</p>
        <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((p) => (
            <li key={p.slug} className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line">
              <div className="relative">
                <Photo slug={p.slug} alt={`${p.name}, ${p.where}`} fallback={p.fallback} className="aspect-[4/3]" />
                <span className={`absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[11px] font-bold ${p.kind === 'UNESCO Heritage' ? 'bg-[#1A5FA8] text-white' : 'bg-white/95 text-ink'}`}>{p.kind}</span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="text-[16px] font-bold leading-snug text-ink">{p.name}</h2>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted"><MapPin className="h-3.5 w-3.5" /> {p.where} · {p.area}</p>
                <p className="mt-2 text-[13.5px] leading-snug text-ink-soft">{p.text}</p>
                <a href={waLink(`Hello Mountain Planet Nepal, I would like to visit ${p.name} (${p.where}). Can you plan it for me?`)} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-1 pt-3 text-[14px] font-bold text-[#E2630F] hover:underline">
                  Plan a visit <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <section aria-labelledby="cable-title" className={`${wrap} mt-14`}>
        <Title id="cable-title" sub="The easy way to hilltop temples and views, great for families and older pilgrims">Cable cars in Nepal</Title>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CABLE_CARS.map((c) => (
            <li key={c.name} className="group overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line">
              <Photo slug={c.place ?? ''} alt={c.name} className="aspect-[4/3]" />
              <div className="p-3.5">
                <b className="block text-[15px] text-ink">{c.name}</b>
                <span className="block text-[12.5px] text-muted">{c.where}</span>
                <span className="mt-1.5 block text-[13px] leading-snug text-ink-soft">{c.text}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fest-title" className={`${wrap} mt-14`}>
        <Title id="fest-title" sub="Plan your trip around Nepal’s great celebrations" link={{ to: '/festivals', label: 'All festivals' }}>Festivals of Nepal</Title>
        <Rail label="festivals">
          {FESTIVALS.map((f) => (
            <Link key={f.slug} to={`/festivals#${f.slug}`} className={`group overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line ${railItem}`}>
              <Photo slug={f.slug} alt={f.name} className="aspect-[16/10]" />
              <span className="block p-3.5">
                <b className="block text-[15px] text-ink">{f.name}</b>
                <span className="mt-0.5 flex items-center gap-1 text-[12.5px] text-muted"><CalendarDays className="h-3.5 w-3.5" /> {f.when}</span>
              </span>
            </Link>
          ))}
        </Rail>
      </section>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, Mountain } from 'lucide-react';
import { destinations, slug, type Destination } from '../../data/destinations';
import { DestImage } from '../DestinationArt';
import { Reveal } from '../ui';

/** Home mosaic: grid area, phone/tablet shape. Order = reading order on phones. */
const LAYOUT: { name: string; cls: string; label?: string }[] = [
  { name: 'Everest', cls: 'max-lg:aspect-[3/4] lg:[grid-area:everest]' },
  { name: 'Pokhara', cls: 'max-lg:aspect-[3/4] lg:[grid-area:pokhara]' },
  { name: 'Annapurna', cls: 'max-lg:col-span-2 max-lg:aspect-[16/9] lg:[grid-area:annapurna]' },
  { name: 'Kathmandu', cls: 'max-lg:aspect-[3/4] lg:[grid-area:kathmandu]' },
  { name: 'Janakpur', cls: 'max-lg:aspect-[3/4] lg:[grid-area:janakpur]' },
  { name: 'Upper Mustang', cls: 'max-lg:col-span-2 max-lg:aspect-[16/9] lg:[grid-area:mustang]', label: 'Mustang' },
  { name: 'Langtang', cls: 'max-lg:aspect-square lg:[grid-area:langtang]' },
  { name: 'Chitwan', cls: 'max-lg:aspect-square lg:[grid-area:chitwan]' },
];

function MosaicCard({ d, cls, label, index }: { d: Destination; cls: string; label?: string; index: number }) {
  return (
    <Reveal delay={Math.min(index, 6) * 0.05} className={`${cls} min-h-0`} y={18}>
      <Link
        to={`/destinations/${slug(d.name)}`}
        aria-label={`Explore ${d.name}: ${d.tagline ?? d.fact}`}
        className="group relative isolate flex h-full w-full flex-col justify-end overflow-hidden rounded-[26px] bg-sage p-4 text-white shadow-card sm:p-6"
      >
        <DestImage d={d} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06] motion-reduce:transition-none" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/80 via-ink/15 to-transparent transition duration-500 group-hover:from-ink/90" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ink backdrop-blur sm:left-5 sm:top-5">{d.note ?? d.area}</span>
        <span className="absolute right-4 top-4 grid h-10 w-10 translate-y-1 place-items-center rounded-full bg-white text-ink opacity-0 shadow-card transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100 sm:right-5 sm:top-5" aria-hidden>
          <ArrowUpRight className="h-5 w-5" />
        </span>
        <h3 className="font-display text-[26px] font-medium leading-none tracking-tight sm:text-[32px]">{label ?? d.name}</h3>
        <p className="mt-2 line-clamp-2 max-w-xs text-[13px] leading-snug text-white/85 sm:text-sm">{d.tagline ?? d.fact}</p>
        <p className="mt-3 hidden items-center gap-3 text-[11px] font-semibold text-white/80 sm:flex">
          <span className="inline-flex items-center gap-1"><Mountain className="h-3.5 w-3.5" /> {d.alt}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {d.best}</span>
        </p>
      </Link>
    </Reveal>
  );
}

export default function HomeDestinations() {
  const cards = LAYOUT.map((l) => ({ ...l, d: destinations.find((x) => x.name === l.name) })).filter((c): c is typeof c & { d: Destination } => Boolean(c.d));
  return (
    <section id="destinations" aria-labelledby="dest-title" className="mx-auto mt-24 max-w-7xl px-4 sm:mt-28 sm:px-6">
      <div className="dest-grid grid grid-cols-2 gap-3 sm:gap-4">
        {/* Nepal: editorial intro tile */}
        <Reveal className="max-lg:col-span-2 lg:[grid-area:nepal]">
          <div className="flex h-full flex-col justify-between gap-6 rounded-[26px] bg-canvas p-6 ring-1 ring-line sm:p-8 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow">Popular destinations</p>
              <h2 id="dest-title" className="mt-3 font-display text-[40px] font-medium leading-[1] tracking-tight text-ink sm:text-[52px]">
                Discover <em className="font-normal italic text-forest-deep">Nepal</em>
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">From the foot of Everest to the temples of Janakpur and the jungles of Chitwan.</p>
            </div>
            <Link to="/destinations" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-white px-5 py-3 text-sm font-semibold text-forest-deep ring-1 ring-line transition hover:ring-forest/50 lg:self-auto">
              All {destinations.length} destinations <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        {cards.map((c, i) => <MosaicCard key={c.name} d={c.d} cls={c.cls} label={c.label} index={i} />)}

        {/* custom trip tile */}
        <Reveal className="max-lg:col-span-2 lg:[grid-area:plan]">
          <Link to="/plan" className="group flex h-full min-h-[150px] flex-col justify-between gap-4 rounded-[26px] bg-forest-deep p-6 text-white transition hover:bg-forest lg:min-h-[120px] lg:flex-row lg:items-center lg:px-8">
            <span className="font-display text-2xl leading-tight">Somewhere else in mind?</span>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-white/90">Plan a custom journey <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, House, Users } from 'lucide-react';
import { STAY_CATEGORIES, HOMESTAY_REGIONS, HOMESTAY_DAY, enquiryText } from '../../data/services';
import { WhatsAppButton } from '../WhatsApp';
import { Reveal } from '../ui';
import { h2 } from '../../lib/uiTokens';

const HOTEL_TYPES = STAY_CATEGORIES.filter((c) => c.id !== 'homestays');

/** Hotels & resorts: an index of stay styles; hovering or focusing a row previews it in the large frame. */
export function HomeHotels() {
  const [i, setI] = useState(0);
  const c = HOTEL_TYPES[i];
  return (
    <section id="stays" aria-labelledby="hotels-title" className="mx-auto mt-24 max-w-7xl px-4 sm:mt-28 sm:px-6">
      <div className="grid items-stretch gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <Reveal className="relative hidden overflow-hidden rounded-[34px] bg-canvas lg:block">
          <AnimatePresence initial={false}>
            <motion.img key={c.id} src={c.img} alt="" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-0 h-full w-full object-cover" />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
          <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Best for</p>
              <p className="mt-1 max-w-xs font-display text-2xl leading-tight">{c.bestFor}</p>
            </div>
            <span className="rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-ink backdrop-blur">0{i + 1} / 0{HOTEL_TYPES.length}</span>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <p className="eyebrow eyebrow-blue">Hotels & resorts</p>
            <h2 id="hotels-title" className={`mt-4 ${h2}`}>Places to stay, <em className="font-normal italic text-sky-deep">chosen with care</em></h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">From five-star comfort in Kathmandu to lakeside resorts and trailside lodges. Tell us your style and we reply with hand-picked options and current prices.</p>
          </Reveal>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {HOTEL_TYPES.map((x, k) => (
              <li key={x.id}>
                <Link to={`/stays/${x.id}`} onMouseEnter={() => setI(k)} onFocus={() => setI(k)}
                  className="group flex items-center gap-4 py-4 transition sm:py-5">
                  <img src={x.img} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl object-cover lg:hidden" />
                  <span className={`hidden w-8 font-display text-lg transition lg:block ${k === i ? 'text-sky-deep' : 'text-muted/60'}`}>0{k + 1}</span>
                  <span className="min-w-0 flex-1">
                    <b className={`block font-display text-xl font-medium transition sm:text-2xl ${k === i ? 'text-ink' : 'text-ink-soft group-hover:text-ink'}`}>{x.title}</b>
                    <span className="mt-0.5 line-clamp-1 block text-sm text-muted">{x.text}</span>
                  </span>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition ${k === i ? 'bg-sky-deep text-white' : 'bg-canvas text-ink-soft group-hover:bg-sky'}`}><ArrowUpRight className="h-4 w-4" /></span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/stays" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-ink-soft">Explore all stays <ArrowRight className="h-4 w-4" /></Link>
            <WhatsAppButton label="Ask for hotel options" message={enquiryText('hotel options', { Destination: '', Dates: '', Guests: '', Budget: '' })} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Homestays: storytelling layout with regions and a day-in-the-life timeline. */
export function HomeHomestays() {
  return (
    <section id="homestays" aria-labelledby="hs-title" className="topo relative mt-24 overflow-hidden bg-peach py-20 sm:mt-28 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_0.85fr_1fr] lg:items-center lg:gap-12">
        <Reveal>
          <p className="eyebrow">Homestays</p>
          <h2 id="hs-title" className={`mt-4 ${h2}`}>Live like a local, <em className="font-normal italic text-forest-deep">leave like family</em></h2>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">Share home-cooked meals, village life and the warmth of Nepali hospitality. Homestays also keep your spending in the community you visit.</p>
          <ul className="mt-6 grid gap-2.5">
            {HOMESTAY_REGIONS.map((r) => (
              <li key={r.name} className="flex items-start gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-white">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sage text-forest-deep"><House className="h-4 w-4" /></span>
                <span className="text-sm"><b className="text-ink">{r.name}</b> <span className="text-muted">· {r.people}</span><span className="mt-0.5 block text-[13px] leading-snug text-ink-soft">{r.text}</span></span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1} className="relative mx-auto w-full max-w-sm">
          <img src="/img/people.jpg" alt="A grandmother and child in traditional dress in a Himalayan village" loading="lazy" className="aspect-[3/4] w-full rounded-[200px_200px_32px_32px] object-cover shadow-lift" />
          <span className="absolute -bottom-5 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink shadow-lift"><Users className="h-4 w-4 text-forest" /> Hosted by local families</span>
        </Reveal>

        <Reveal delay={0.2}>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-forest-deep">A day in a homestay</p>
          <ol className="mt-5 space-y-5">
            {HOMESTAY_DAY.map((d, k) => (
              <li key={d.h} className="grid grid-cols-[72px_1fr] gap-4">
                <span className="pt-0.5 font-display text-sm italic text-forest-deep">{d.time}</span>
                <span className={`border-l-2 pl-4 ${k === 0 ? 'border-forest' : 'border-soft-green'}`}>
                  <b className="block text-ink">{d.h}</b>
                  <span className="text-sm leading-relaxed text-ink-soft">{d.p}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/homestays" className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-forest">Find a homestay <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { tours } from '../../data/tours';
import { ACTIVITY_TYPES } from '../../data/activities';
import { MithilaArt } from '../DestinationArt';
import { Reveal, SectionHead } from '../ui';
import { h2 } from '../../lib/uiTokens';


export function HomeActivities() {
  return (
    <section id="experiences" aria-labelledby="exp-title" className="mt-24 bg-lavender py-20 sm:mt-28 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead id="exp-title" tone="eyebrow-lavender" eyebrow="Tours & activities" title="Choose your" accent="kind of adventure" text="Trekking, sightseeing, cultural tours and adrenaline, all with licensed local guides." link={{ to: '/activities', label: 'All activities' }} />
        <ul className="accordion mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex lg:h-[460px] lg:gap-3">
          {ACTIVITY_TYPES.map((a, k) => {
            const n = tours.filter((t) => t.category === a.cat).length;
            return (
              <Reveal as="li" key={a.cat} delay={k * 0.05} className="min-w-0">
                <Link to={`/explore?cat=${encodeURIComponent(a.cat)}`} className="group relative isolate flex aspect-[3/4] h-full flex-col justify-end overflow-hidden rounded-[26px] p-4 text-white sm:p-5 lg:aspect-auto">
                  <img src={a.img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105 motion-reduce:transition-none" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink">{n} {n === 1 ? 'trip' : 'trips'}</span>
                  <b className="font-display text-xl font-medium leading-tight sm:text-2xl">{a.title}</b>
                  <span className="acc-more mt-1.5 hidden text-sm leading-snug text-white/85 sm:block lg:max-w-[260px]">{a.text}</span>
                  <span className="acc-more mt-3 hidden items-center gap-1 text-sm font-semibold sm:inline-flex">Explore <ArrowUpRight className="h-4 w-4" /></span>
                </Link>
              </Reveal>
            );
          })}
        </ul>

        {/* cultural spotlight: Janakpur & Mithila */}
        <div className="mt-16 grid items-center gap-8 rounded-[34px] bg-white p-5 shadow-card sm:p-8 lg:mt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:p-10">
          <Reveal className="grid grid-cols-[1.3fr_1fr] gap-3">
            <Link to="/destinations/janakpur" aria-label="Explore Janakpur" className="group overflow-hidden rounded-[26px]">
              <MithilaArt className="aspect-[4/5] w-full transition duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
            </Link>
            <div className="flex flex-col gap-3">
              <img src="/img/kathmandu.jpg" alt="Prayer flags over Boudhanath stupa in Kathmandu" loading="lazy" className="aspect-square w-full rounded-[22px] object-cover" />
              <div className="flex flex-1 flex-col justify-end rounded-[22px] bg-lavender p-4">
                <p className="font-display text-3xl font-medium text-lavender-deep">7</p>
                <p className="text-xs leading-snug text-ink-soft">UNESCO monument zones in the Kathmandu Valley</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="eyebrow eyebrow-lavender">Cultural experiences</p>
            <h2 className={`mt-4 ${h2}`}>Janakpur & <em className="font-normal italic text-lavender-deep">the art of Mithila</em></h2>
            <p className="mt-4 leading-relaxed text-ink-soft">Janakpur is linked in the Ramayana with King Janak and his daughter Sita. The white, many-domed Janaki Mandir honours Sita, and the city is a home of Mithila painting: bold, hand-drawn fish, peacocks, suns and gods, traditionally painted by women on the walls of their homes.</p>
            <ul className="mt-6 grid gap-2.5 text-sm text-ink-soft sm:grid-cols-2">
              {['Evening prayers at Janaki Mandir', 'Meet Mithila women artists', 'Sacred ponds of the old city', 'Vivah Panchami and Chhath festivals'].map((x) => (
                <li key={x} className="flex items-center gap-2.5 rounded-2xl bg-lavender/70 px-4 py-3"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lavender-deep" />{x}</li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/destinations/janakpur" className="inline-flex items-center gap-2 rounded-full bg-lavender-deep px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:brightness-110">Discover Janakpur <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/explore?cat=Culture" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink ring-1 ring-line transition hover:text-lavender-deep">Cultural tours</Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

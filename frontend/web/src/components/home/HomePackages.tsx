import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Gauge, Mountain, Sun, Sparkles } from 'lucide-react';
import { getTour, tours, type Tour, type Category } from '../../data/tours';
import { enquiryText, livePromotions, TONES } from '../../data/services';
import { WhatsAppButton } from '../WhatsApp';
import { SaveButton } from '../PinCard';
import { SectionHead, Reveal } from '../ui';

const FEATURED = ['everest-base-camp-trek', 'annapurna-circuit-trek', 'ghorepani-poon-hill-trek', 'kailash-mansarovar-via-kerung-lhasa', 'golden-triangle-nepal', 'mardi-himal-trek']
  .map(getTour)
  .filter((t): t is Tour => Boolean(t));

const CATS: Category[] = ['Trekking', 'Culture', 'Pilgrimage', 'Wildlife', 'Adventure', 'Peak Climbing', 'Heli Tours'];

export default function HomePackages() {
  const [i, setI] = useState(0);
  const t = FEATURED[i] ?? tours[0];
  const promos = livePromotions();
  return (
    <section id="packages" aria-labelledby="pk-title" className="section-curve mt-24 bg-sage pb-20 pt-16 sm:mt-28 sm:pb-24 sm:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead id="pk-title" eyebrow="Featured holiday packages" title="Journeys with a" accent="clear itinerary" text="Choose a journey to see how the days unfold. Every package can be shaped around your dates, pace and budget." link={{ to: '/explore', label: `All ${tours.length} packages` }} />

        <div className="mt-10 grid gap-4 lg:grid-cols-[340px_1fr] lg:gap-6">
          {/* selector */}
          <div role="tablist" aria-label="Featured journeys" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {FEATURED.map((x, k) => (
              <button key={x.slug} role="tab" aria-selected={k === i} aria-controls="pk-panel" onClick={() => setI(k)}
                className={`group flex shrink-0 items-center gap-3 rounded-2xl p-2 pr-4 text-left transition lg:w-full ${k === i ? 'bg-white shadow-card ring-1 ring-forest/30' : 'bg-white/50 hover:bg-white'}`}>
                <img src={x.img} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0">
                  <b className={`block max-w-[180px] truncate text-sm lg:max-w-none ${k === i ? 'text-forest-deep' : 'text-ink'}`}>{x.title}</b>
                  <span className="block text-xs text-muted">{x.days} days · {x.region}</span>
                </span>
                <ArrowRight className={`ml-auto hidden h-4 w-4 shrink-0 transition lg:block ${k === i ? 'text-forest-deep' : 'text-transparent group-hover:text-muted'}`} />
              </button>
            ))}
          </div>

          {/* feature panel */}
          <div id="pk-panel" role="tabpanel" className="relative min-h-[560px] overflow-hidden rounded-[30px] bg-white shadow-card ring-1 ring-line">
            <AnimatePresence mode="wait" initial={false}>
              <motion.article key={t.slug} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
                className="grid h-full md:grid-cols-[1fr_1.05fr]">
                <div className="relative min-h-[260px] overflow-hidden">
                  <motion.img key={t.img} src={t.img} alt={t.title} initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                  <SaveButton slug={t.slug} variant="icon" className="absolute right-4 top-4" />
                  <div className="absolute inset-x-5 bottom-5 text-white">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">{t.category} · {t.region}</p>
                    <h3 className="mt-1 font-display text-3xl leading-tight sm:text-4xl">{t.title}</h3>
                  </div>
                </div>
                <div className="flex flex-col p-5 sm:p-7">
                  <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-2">
                    {[
                      { I: CalendarDays, l: 'Duration', v: `${t.days} days` },
                      { I: Gauge, l: 'Level', v: t.difficulty },
                      { I: Mountain, l: 'Max alt.', v: `${t.maxAlt.toLocaleString()} m` },
                      { I: Sun, l: 'Season', v: t.season.split('·')[0].trim() },
                    ].map(({ I, l, v }) => (
                      <div key={l} className="rounded-2xl bg-canvas px-3 py-2.5">
                        <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted"><I className="h-3.5 w-3.5 text-forest" /> {l}</dt>
                        <dd className="mt-0.5 truncate font-semibold text-ink">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 line-clamp-3 text-[15px] leading-relaxed text-ink-soft">{t.summary}</p>

                  <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Itinerary at a glance</p>
                  <ol className="relative mt-3 space-y-2.5 border-l-2 border-dashed border-soft-green pl-5">
                    {t.itinerary.slice(0, 5).map((d) => (
                      <li key={d.day} className="relative text-sm">
                        <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-forest ring-2 ring-soft-green" />
                        <b className="text-forest-deep">{d.day}</b> <span className="text-ink-soft">· {d.title}</span>
                      </li>
                    ))}
                    {t.itinerary.length > 5 && <li className="text-sm text-muted">+ {t.itinerary.length - 5} more stages</li>}
                  </ol>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-6">
                    <p className="text-xs text-muted">{t.price > 0 ? 'From' : 'Price'} <b className="block font-display text-3xl font-medium text-ink">{t.price > 0 ? `US$${t.price.toLocaleString()}` : 'On request'}</b><span>{t.price > 0 ? 'per person, tailor-made' : 'Tell us your dates for a quote'}</span></p>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/tour/${t.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-forest-deep px-5 py-3 text-sm font-semibold text-white transition hover:bg-forest">Full itinerary <ArrowRight className="h-4 w-4" /></Link>
                      <WhatsAppButton size="sm" label="Ask" message={enquiryText(`${t.title} (${t.days} days)`, {})} className="!py-3" />
                    </div>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>

        {/* browse by type + live campaigns */}
        <Reveal className="mt-8 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-ink-soft">Browse by type:</span>
          {CATS.map((c) => {
            const n = tours.filter((x) => x.category === c).length;
            return n ? <Link key={c} to={`/explore?cat=${encodeURIComponent(c)}`} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:text-forest-deep hover:ring-forest/40">{c} <span className="text-muted">· {n}</span></Link> : null;
          })}
        </Reveal>
        {promos.length > 0 && (
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {promos.map((p) => (
              <Link key={p.id} to={p.to} className={`group flex items-center gap-4 rounded-[22px] p-3 pr-5 transition hover:-translate-y-0.5 hover:shadow-card ${p.tone === 'peach' ? 'bg-white' : TONES[p.tone].bg}`}>
                {p.img ? <img src={p.img} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl object-cover" /> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#FDF3E3] text-[#B8553A]"><Sparkles className="h-6 w-6" /></span>}
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{p.eyebrow}</span>
                  <b className="block text-sm text-ink group-hover:text-forest-deep">{p.title}</b>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-forest-deep">{p.cta} <ArrowRight className="h-3.5 w-3.5" /></span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

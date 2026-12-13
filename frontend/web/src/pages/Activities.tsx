import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays } from 'lucide-react';
import BookingWidget from '../components/BookingWidget';
import PageHeader from './PageHeader';
import { tours } from '../data/tours';
import { ACTIVITY_TYPES } from '../data/activities';
import { Reveal } from '../components/ui';

export default function Activities() {
  useEffect(() => { document.title = 'Tours & Activities · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader bg="/img/hero/sarangkot-paragliding.jpg" search={<BookingWidget initial="tours" overlap={false} portal title="Search tours and activities" bare />} eyebrow="Tours & activities" title="Trek, explore," accent="and feel alive." tone="bg-lavender" img="/img/paragliding.jpg" imgAlt="A paraglider above Phewa Lake in Pokhara"
        text="Trekking, sightseeing, cultural tours, wildlife safaris, paragliding, rafting and helicopter flights, all with licensed local guides." />

      <div className="mx-auto mt-20 max-w-7xl space-y-16 px-4 sm:px-6">
        {ACTIVITY_TYPES.map((a, k) => {
          const list = tours.filter((t) => t.category === a.cat);
          if (!list.length) return null;
          return (
            <section key={a.cat} aria-labelledby={`act-${k}`} className="grid gap-6 lg:grid-cols-[320px_1fr] lg:gap-10">
              <Reveal className="relative overflow-hidden rounded-[28px]">
                <img src={a.img} alt="" loading="lazy" className="h-56 w-full object-cover lg:h-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 text-white">
                  <h2 id={`act-${k}`} className="font-display text-3xl font-medium">{a.title}</h2>
                  <p className="mt-1 text-sm text-white/85">{a.text}</p>
                </div>
              </Reveal>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((t, i) => (
                  <Reveal as="li" key={t.slug} delay={i * 0.05}>
                    <Link to={`/tour/${t.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-line transition hover:-translate-y-1 hover:shadow-lift">
                      <div className="overflow-hidden"><img src={t.img} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none" /></div>
                      <div className="flex flex-1 flex-col p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-lavender-deep">{t.region}</p>
                        <b className="mt-1 font-display text-xl font-medium leading-snug text-ink group-hover:text-forest-deep">{t.title}</b>
                        <span className="mt-auto flex items-center justify-between pt-4 text-sm text-muted">
                          <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4 text-forest" /> {t.days === 1 ? '1 day' : `${t.days} days`} · {t.difficulty}</span>
                          <span>{t.days} days</span>
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </ul>
            </section>
          );
        })}
        <div className="flex flex-col items-start justify-between gap-5 rounded-[28px] bg-canvas p-7 sm:flex-row sm:items-center">
          <p className="max-w-xl text-ink-soft">Looking for something else, such as a cooking class, a monastery visit or a mountain bike day? Tell us and we will plan it.</p>
          <Link to="/plan" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-forest-deep px-6 py-3.5 font-semibold text-white hover:bg-forest">Ask our team <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, Leaf, Soup, Users, ArrowRight } from 'lucide-react';
import BookingWidget from '../components/BookingWidget';
import { HomestayVillages } from '../components/portalSections';
import LiveStays from '../components/LiveStays';
import PageHeader from './PageHeader';
import { HOMESTAY_REGIONS, HOMESTAY_DAY, enquiryText } from '../data/services';
import { WhatsAppButton } from '../components/WhatsApp';
import { Reveal, SectionHead } from '../components/ui';
import { h2 } from '../lib/uiTokens';

const values = [
  { Icon: Users, h: 'Family hosts', p: 'You stay in a family home and share meals with your hosts.' },
  { Icon: Soup, h: 'Home-cooked food', p: 'Dal bhat, seasonal vegetables and local specialities, cooked in the family kitchen.' },
  { Icon: Leaf, h: 'Community tourism', p: 'Your stay supports village families directly and keeps traditions alive.' },
  { Icon: HeartHandshake, h: 'Respectful travel', p: 'A few local customs go a long way, and we are happy to explain them before you go.' },
];

export default function Homestays() {
  useEffect(() => { document.title = 'Homestays in Nepal · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader bg="/img/hero/dhampus-village.jpg" search={<BookingWidget initial="homestays" overlap={false} portal title="Homestay enquiry" bare />} img="/img/people.jpg" eyebrow="Homestays" title="Live like a local," accent="leave like family." tone="bg-peach"
        text="Stay with local families in mountain villages and Terai communities. Share meals, daily life and the warmth of Nepali hospitality."
        media={
          <div className="relative hidden lg:block">
            <img src="/img/people.jpg" alt="A grandmother and child in traditional dress in a Himalayan village" className="mx-auto aspect-[3/4] w-[78%] rounded-[220px_220px_36px_36px] object-cover shadow-lift" />
            <img src="/img/annapurna.jpg" alt="Annapurna range above terraced village fields" className="absolute -left-2 bottom-8 w-[44%] rotate-[-4deg] rounded-[22px] border-[6px] border-white object-cover shadow-lift" />
          </div>
        } />
      <LiveStays kind="homestay" title="Book a Homestay Online" sub="Family homestays you can book here and in the Mountain Planet app" />
      <HomestayVillages />

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <SectionHead eyebrow="Where to stay with a family" title="Homestay" accent="regions" text="Places known for community and family homestays. Tell us your route and we suggest a homestay that fits." />
        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {HOMESTAY_REGIONS.map((r, k) => (
            <Reveal as="li" key={r.name} delay={(k % 2) * 0.08}>
              <article className="grid h-full overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-line sm:grid-cols-[0.9fr_1.1fr]">
                {r.img ? <img src={r.img} alt="" loading="lazy" className="h-48 w-full object-cover sm:h-full" /> : <div className="topo h-48 bg-sage sm:h-full" aria-hidden />}
                <div className="flex flex-col p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-deep">{r.people}</p>
                  <h3 className="mt-1 font-display text-2xl font-medium text-ink">{r.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{r.text}</p>
                  <div className="mt-auto pt-5"><WhatsAppButton size="sm" label="Ask about a homestay" message={enquiryText(`a homestay in ${r.name}`, { Dates: '', Guests: '' })} /></div>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="topo mx-auto mt-20 max-w-7xl overflow-hidden rounded-[36px] bg-sage px-5 py-12 sm:px-10 lg:px-14">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal>
            <p className="eyebrow">What to expect</p>
            <h2 className={`mt-4 ${h2}`}>A day in <em className="font-normal italic text-forest-deep">a homestay</em></h2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {values.map(({ Icon, h, p }) => (
                <li key={h} className="rounded-[22px] bg-white p-4">
                  <Icon className="h-5 w-5 text-forest" />
                  <b className="mt-2 block text-ink">{h}</b>
                  <span className="text-sm leading-relaxed text-muted">{p}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <ol className="space-y-6">
              {HOMESTAY_DAY.map((d) => (
                <li key={d.h} className="grid grid-cols-[90px_1fr] gap-4 border-b border-soft-green pb-6 last:border-0">
                  <span className="font-display text-lg italic text-forest-deep">{d.time}</span>
                  <span><b className="block font-display text-xl font-medium text-ink">{d.h}</b><span className="mt-1 block leading-relaxed text-ink-soft">{d.p}</span></span>
                </li>
              ))}
            </ol>
            <Link to="/explore?q=village" className="mt-4 inline-flex items-center gap-2 font-semibold text-forest-deep hover:gap-3">Treks with village stays <ArrowRight className="h-4 w-4" /></Link>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

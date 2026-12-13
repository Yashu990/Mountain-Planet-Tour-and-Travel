import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldCheck, HeartHandshake, MapPinned, Headset, Target, Eye, ArrowRight, Mail } from 'lucide-react';
import { COMPANY, STORY } from '../data/company';
import { SERVICES, WHATSAPP_DISPLAY, waLink } from '../data/services';
import { tours, CONTACT } from '../data/tours';
import { destinations } from '../data/destinations';
import { SERVICE_ICON } from '../components/Cards';
import { WhatsAppIcon } from '../components/BookingWidget';
import { Reveal, SectionHead } from '../components/ui';
import { h2 } from '../lib/uiTokens';

const expertise = [
  { Icon: Compass, h: 'Travel expertise', p: 'Treks from Poon Hill to Everest Base Camp, cultural tours across Nepal and Bhutan, Chitwan safaris and the Kailash Mansarovar Yatra.' },
  { Icon: MapPinned, h: 'Local knowledge', p: 'A Kathmandu team that knows the trails, teahouses, festivals, permits and the best season for every region.' },
  { Icon: ShieldCheck, h: 'Careful planning', p: 'Acclimatisation days built into high-altitude itineraries, permits prepared, and transport and stays arranged in advance.' },
  { Icon: HeartHandshake, h: 'Tailor-made journeys', p: 'Your dates, your pace, your comfort level and budget. Every itinerary can be changed to suit you.' },
];

export default function About() {
  useEffect(() => { document.title = 'About Us · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      {/* hero */}
      <section className="px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="topo mx-auto grid max-w-[1440px] items-center gap-10 overflow-hidden rounded-[32px] bg-canvas px-5 py-12 sm:rounded-[44px] sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:px-14 lg:py-16">
          <Reveal>
            <p className="eyebrow">About us{COMPANY.founded && ` · Since ${COMPANY.founded}`}</p>
            <h1 className="mt-5 font-display text-[44px] font-medium leading-[1.03] tracking-tight text-ink sm:text-6xl">
              Born beneath <em className="block font-normal italic text-forest-deep">the world’s highest peaks.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">{STORY.intro}</p>
            <p className="mt-4 text-xl font-bold text-forest-deep">{COMPANY.tagline}</p>
            <dl className="mt-8 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              {COMPANY.stats.map((f) => (
                <div key={f.l} className="rounded-[20px] bg-white p-4 shadow-card">
                  <dt className="sr-only">{f.l}</dt>
                  <dd className="font-display text-3xl font-medium text-ink">{f.n}</dd>
                  <dd className="mt-0.5 text-xs leading-snug text-muted">{f.l}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={0.1} className="grid grid-cols-[1.2fr_1fr] gap-3 sm:gap-4">
            <img src="/img/people.jpg" alt="A Himalayan grandmother and child in traditional dress" className="aspect-[3/4] w-full rounded-[30px] object-cover shadow-card" />
            <div className="flex flex-col gap-3 pt-10 sm:gap-4">
              <img src="/img/bridge.jpg" alt="A trekker crossing a suspension bridge with prayer flags" className="aspect-[4/5] w-full rounded-[26px] object-cover shadow-card" />
              <div className="rounded-[26px] bg-white p-5 shadow-card"><img src="/logo-full-dark.webp" alt="Mountain Planet Nepal logo" className="w-full" /></div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* who we are, mission, vision */}
      <section className="mx-auto mt-20 grid max-w-7xl gap-5 px-4 sm:px-6 md:grid-cols-3">
        {[
          { Icon: MapPinned, h: 'Who we are', p: `${COMPANY.name} is a trekking, tour and travel company based in ${COMPANY.base}. One local team plans and runs your whole journey.` },
          { Icon: Target, h: 'Our mission', p: STORY.mission },
          { Icon: Eye, h: 'Our vision', p: STORY.vision },
        ].map(({ Icon, h, p }, k) => (
          <Reveal key={h} delay={k * 0.08} className={`rounded-[28px] p-7 ${['bg-sage', 'bg-sky', 'bg-lavender'][k]}`}>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-forest-deep shadow-card"><Icon className="h-5 w-5" /></span>
            <h2 className="mt-5 font-display text-2xl font-medium text-ink">{h}</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{p}</p>
          </Reveal>
        ))}
      </section>

      {/* expertise */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <p className="eyebrow">What we know</p>
            <h2 className={`mt-4 ${h2}`}>Expertise you can <em className="font-normal italic text-forest-deep">lean on</em></h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">{STORY.belief}</p>
            <div className="mt-8 grid grid-cols-3 gap-3">
              {[{ n: tours.length, l: 'Published itineraries' }, { n: destinations.length, l: 'Destinations' }, { n: SERVICES.length, l: 'Travel services' }].map((f) => (
                <div key={f.l} className="rounded-[22px] bg-canvas p-4 ring-1 ring-line"><p className="font-display text-3xl font-medium text-ink">{f.n}</p><p className="mt-0.5 text-xs text-muted">{f.l}</p></div>
              ))}
            </div>
            {(COMPANY.registration || COMPANY.memberships.length > 0) && (
              <div className="mt-5 rounded-[22px] bg-white p-4 text-sm text-ink-soft ring-1 ring-line">
                {COMPANY.registration && <p>{COMPANY.registration}</p>}
                {COMPANY.memberships.length > 0 && <p className="mt-1">Member of {COMPANY.memberships.join(', ')}</p>}
              </div>
            )}
          </Reveal>
          <ul className="grid gap-4 sm:grid-cols-2">
            {expertise.map(({ Icon, h, p }, k) => (
              <Reveal as="li" key={h} delay={(k % 2) * 0.08} className="rounded-[28px] bg-white p-7 shadow-card ring-1 ring-line">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest-deep"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-5 font-display text-xl font-medium text-ink">{h}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* services */}
      <section className="mt-24 bg-sage py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead eyebrow="Our services" title="Everything for your trip," accent="arranged by one team" />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, k) => {
              const Icon = SERVICE_ICON[s.id];
              return (
                <Reveal as="li" key={s.id} delay={(k % 3) * 0.06}>
                  <Link to={s.to} className="group flex h-full items-start gap-4 rounded-[24px] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-card">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sage text-forest-deep transition group-hover:bg-forest-deep group-hover:text-white"><Icon className="h-5 w-5" /></span>
                    <span><b className="block text-ink">{s.title}</b><span className="mt-1 block text-sm leading-relaxed text-muted">{s.text}</span></span>
                  </Link>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* support */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-8 rounded-[34px] bg-sky p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-sky-deep shadow-card"><Headset className="h-5 w-5" /></span>
            <h2 className={`mt-5 ${h2}`}>Customer support, <em className="font-normal italic text-sky-deep">person to person</em></h2>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-soft">Talk to our team on WhatsApp or by email while you plan, and while you travel. Our office is at {CONTACT.address}.</p>
          </div>
          <div className="space-y-3">
            <a href={waLink('Hello Mountain Planet Nepal, I have a question.')} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-card transition hover:-translate-y-0.5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-[#1DA851]"><WhatsAppIcon className="h-6 w-6" /></span>
              <span><span className="block text-xs font-bold uppercase tracking-[0.14em] text-muted">WhatsApp</span><b className="text-ink">{WHATSAPP_DISPLAY}</b></span>
            </a>
            <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-card transition hover:-translate-y-0.5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky text-sky-deep"><Mail className="h-6 w-6" /></span>
              <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-[0.14em] text-muted">Email</span><b className="text-ink [overflow-wrap:anywhere]">{CONTACT.email}</b></span>
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-3xl font-bold text-forest-deep">Ready when you are</p>
        <h2 className={`mt-2 ${h2}`}>Let’s plan your Himalayan story</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/plan" className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-7 py-4 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-forest">Plan a trip <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/stories" className="rounded-full bg-white px-7 py-4 font-semibold text-ink ring-1 ring-line transition hover:text-forest-deep">Read traveller stories</Link>
        </div>
      </section>
    </div>
  );
}

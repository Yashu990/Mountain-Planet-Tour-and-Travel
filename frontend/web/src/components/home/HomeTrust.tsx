import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, MapPinned, HeartHandshake, Landmark, Headset, Layers, Route, Plus, Quote, Star, Mail } from 'lucide-react';
import { CONTACT, SOCIAL } from '../../data/tours';
import { WHATSAPP_DISPLAY, waLink } from '../../data/services';
import { COMPANY, STORY } from '../../data/company';
import { useStories, type Story } from '../../lib/stories';
import { sharedStorage } from '../../lib/stories';
import { ShareStoryModal, StoryCard, StoryLightbox } from '../Stories';
import { WhatsAppIcon } from '../BookingWidget';
import { FacebookIcon, InstagramIcon } from '../Footer';
import EnquiryForm from '../EnquiryForm';
import { Reveal } from '../ui';
import { h2 } from '../../lib/uiTokens';

/* ------------------------------------------------------------- about */

export function HomeAbout() {
  const facts = COMPANY.stats;
  return (
    <section id="who-we-are" aria-labelledby="about-title" className="mx-auto mt-24 max-w-7xl px-4 sm:mt-28 sm:px-6">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <Reveal className="relative order-2 lg:order-1">
          <div className="grid grid-cols-[1.15fr_1fr] gap-3 sm:gap-4">
            <img src="/img/bridge.jpg" alt="A trekker crossing a suspension bridge strung with prayer flags" loading="lazy" className="aspect-[3/4] w-full rounded-[30px] object-cover shadow-card" />
            <div className="flex flex-col gap-3 pt-10 sm:gap-4">
              <img src="/img/climb.jpg" alt="A climber in the snow on a Himalayan peak" loading="lazy" className="aspect-[4/5] w-full rounded-[26px] object-cover shadow-card" />
              <div className="rounded-[26px] bg-sage p-5">
                <p className="text-xl font-bold leading-snug text-forest-deep">{COMPANY.tagline}</p>
              </div>
            </div>
          </div>
          <img src="/logo-mark.webp" alt="" className="absolute -bottom-6 left-6 h-16 w-auto rounded-2xl bg-white p-3 shadow-lift" />
        </Reveal>
        <Reveal delay={0.1} className="order-1 lg:order-2">
          <p className="eyebrow">About Mountain Planet Nepal{COMPANY.founded && ` · Since ${COMPANY.founded}`}</p>
          <h2 id="about-title" className={`mt-4 ${h2}`}>Born in Kathmandu, <em className="font-normal italic text-forest-deep">raised on the trails</em></h2>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">{STORY.intro}</p>
          <p className="mt-3 leading-relaxed text-muted">{STORY.belief}</p>
          <dl className="mt-8 grid grid-cols-2 gap-3">
            {facts.map((f) => (
              <div key={f.l} className="rounded-[22px] bg-canvas p-4 ring-1 ring-line">
                <dt className="sr-only">{f.l}</dt>
                <dd className="font-display text-2xl font-medium text-ink sm:text-3xl">{f.n}</dd>
                <dd className="mt-0.5 text-xs text-muted">{f.l}</dd>
              </div>
            ))}
          </dl>
          {COMPANY.memberships.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">{COMPANY.memberships.map((m) => <li key={m} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink ring-1 ring-line">{m}</li>)}</ul>
          )}
          <Link to="/about" className="mt-7 inline-flex items-center gap-2 rounded-full bg-forest-deep px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-forest">Our story <ArrowRight className="h-4 w-4" /></Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- why us */

const reasons = [
  { Icon: MapPinned, h: 'Local knowledge', p: 'Our guides grew up beneath these peaks and know the trails, teahouses, festivals and the best seasons for each.' },
  { Icon: HeartHandshake, h: 'Personal planning', p: 'Every itinerary is shaped around your dates, pace, comfort and budget, not a fixed template.' },
  { Icon: Route, h: 'Carefully planned journeys', p: 'Acclimatisation built into treks, permits prepared, transport and stays arranged in advance.' },
  { Icon: Layers, h: 'One team, every service', p: 'Tours, hotels, homestays, flights and vehicles arranged together, so your trip fits.' },
  { Icon: Landmark, h: 'Culture at the heart', p: 'Janakpur and Mithila art, Newar cities, monasteries and village homestays.' },
  { Icon: Headset, h: 'Real people to talk to', p: 'Message our team on WhatsApp or by email before and during your trip.' },
];

export function HomeWhyUs() {
  return (
    <section id="why-us" aria-labelledby="why-title" className="mt-24 bg-canvas py-20 sm:mt-28 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Reveal>
            <p className="eyebrow">Why choose us</p>
            <h2 id="why-title" className={`mt-4 ${h2}`}>Travel with people <em className="font-normal italic text-forest-deep">who live here</em></h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">{STORY.mission}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/plan" className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-forest">Start planning <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/faq" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink ring-1 ring-line transition hover:text-forest-deep">Read FAQs</Link>
            </div>
          </Reveal>
        </div>
        <ol className="grid gap-px overflow-hidden rounded-[30px] bg-line ring-1 ring-line sm:grid-cols-2">
          {reasons.map(({ Icon, h, p }, k) => (
            <Reveal as="li" key={h} delay={(k % 2) * 0.08} className="group bg-white p-6 transition hover:bg-sage/50 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest-deep transition group-hover:bg-forest-deep group-hover:text-white"><Icon className="h-5 w-5" /></span>
                <span className="font-display text-3xl font-medium text-line transition group-hover:text-soft-green">0{k + 1}</span>
              </div>
              <h3 className="mt-5 font-display text-xl font-medium text-ink sm:text-2xl">{h}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- traveller stories */

function FeaturedStory({ s, onOpen }: { s: Story; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`Read ${s.name}’s story`} className="group grid h-full w-full overflow-hidden rounded-[30px] bg-white text-left shadow-card ring-1 ring-line transition duration-500 hover:shadow-lift md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:col-span-2">
      <div className="relative min-h-[260px] overflow-hidden bg-sage">
        {s.photos[0] && <img src={s.photos[0]} alt={`${s.name}${s.trip ? ` on ${s.trip}` : ''}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[1.2s] group-hover:scale-105 motion-reduce:transition-none" />}
        {s.photos.length > 1 && <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-ink"><Camera className="h-3.5 w-3.5" /> {s.photos.length}</span>}
      </div>
      <div className="flex flex-col p-6 sm:p-8">
        <Quote className="h-8 w-8 text-soft-green" />
        <p className="mt-3 line-clamp-6 font-display text-xl leading-snug text-ink sm:text-2xl">{s.text}</p>
        <div className="mt-auto flex items-center gap-3 pt-6">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-sage font-display text-lg text-forest-deep">{s.name.charAt(0)}</span>
          <span className="min-w-0">
            <b className="block text-ink">{s.name}</b>
            <span className="block truncate text-sm text-muted">{[s.country, s.trip].filter(Boolean).join(' · ')}</span>
          </span>
          {s.rating > 0 && <span className="ml-auto flex shrink-0 gap-0.5" aria-label={`Rated ${s.rating} out of 5 by the traveller`}>{Array.from({ length: s.rating }, (_, k) => <Star key={k} className="h-4 w-4 fill-star text-star" />)}</span>}
        </div>
      </div>
    </button>
  );
}

export function HomeStories() {
  const { stories, loading } = useStories();
  const [open, setOpen] = useState<Story | null>(null);
  const [sharing, setSharing] = useState(false);
  const withPhoto = stories.filter((s) => s.photos.length > 0);
  const lead = withPhoto[0] ?? stories[0];
  const rest = stories.filter((s) => s !== lead).slice(0, 2);
  const photoCount = stories.reduce((n, s) => n + s.photos.length, 0);
  return (
    <section id="stories" aria-labelledby="stories-title" className="mx-auto mt-24 max-w-7xl px-4 sm:mt-28 sm:px-6">
      <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="eyebrow">Traveller stories</p>
          <h2 id="stories-title" className={`mt-4 ${h2}`}>Come as a traveller, <em className="font-normal italic text-forest-deep">leave as family</em></h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">Photos and words shared by people who travelled with us{!loading && stories.length > 0 ? ` (${stories.length} stories, ${photoCount} photos so far)` : ''}. {sharedStorage ? 'New stories appear after a quick check by our team.' : ''}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <button onClick={() => setSharing(true)} className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-6 py-3.5 font-semibold text-white shadow-[0_14px_30px_-14px_rgba(44,107,72,.7)] transition hover:-translate-y-0.5 hover:bg-forest">
            <Camera className="h-5 w-5" /> Share your story
          </button>
          <Link to="/stories" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-forest-deep ring-1 ring-line transition hover:ring-forest">
            All stories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-5 lg:grid-cols-4">
        {loading ? (
          <>
            <div className="shimmer h-[420px] rounded-[30px] lg:col-span-2" />
            <div className="shimmer h-[420px] rounded-[28px]" />
            <div className="shimmer h-[420px] rounded-[28px]" />
          </>
        ) : (
          <>
            {lead && <FeaturedStory s={lead} onOpen={() => setOpen(lead)} />}
            {rest.map((s, i) => <StoryCard key={s.id} story={s} index={i} onOpen={() => setOpen(s)} />)}
            {rest.length < 2 && (
              <button onClick={() => setSharing(true)} className={`flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-soft-green bg-canvas p-8 text-center transition hover:bg-sage ${!lead ? 'lg:col-span-4' : ''}`}>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-forest-deep text-white"><Plus className="h-6 w-6" /></span>
                <b className="font-display text-xl font-medium">Your story could be here</b>
                <span className="text-sm text-muted">Add your photos and a few words about your trip.</span>
              </button>
            )}
          </>
        )}
      </div>
      <StoryLightbox story={open} onClose={() => setOpen(null)} />
      <ShareStoryModal open={sharing} onClose={() => setSharing(false)} />
    </section>
  );
}

/* ------------------------------------------------------------- enquiry */

export function HomeEnquiry() {
  const hello = 'Hello Mountain Planet Nepal, I would like to plan a trip.';
  return (
    <section id="enquiry" aria-labelledby="enq-title" className="section-curve mt-24 bg-sky pb-20 pt-16 sm:mt-28 sm:pb-24 sm:pt-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <Reveal>
          <p className="eyebrow eyebrow-blue">Customer enquiry</p>
          <h2 id="enq-title" className={`mt-4 ${h2}`}>Tell us about <em className="font-normal italic text-sky-deep">your journey</em></h2>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">Share your dates, interests and budget. Our Kathmandu team turns them into a free, tailor-made plan with clear prices.</p>
          <ul className="mt-8 space-y-3">
            <li>
              <a href={waLink(hello)} target="_blank" rel="noreferrer" className="group flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-card transition hover:-translate-y-0.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sage text-[#1DA851]"><WhatsAppIcon className="h-6 w-6" /></span>
                <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-[0.14em] text-muted">WhatsApp, quickest reply</span><b className="block text-ink">{WHATSAPP_DISPLAY}</b></span>
                <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-forest-deep" />
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.email}`} className="group flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-card transition hover:-translate-y-0.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky text-sky-deep"><Mail className="h-6 w-6" /></span>
                <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-[0.14em] text-muted">Email</span><b className="block text-ink [overflow-wrap:anywhere]">{CONTACT.email}</b></span>
                <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-forest-deep" />
              </a>
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={SOCIAL.facebook} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-white hover:text-[#1877F2]"><FacebookIcon className="h-4 w-4 text-[#1877F2]" /> Facebook</a>
            <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-white hover:text-[#C13584]"><InstagramIcon className="h-4 w-4 text-[#C13584]" /> @mountainplanetnepal</a>
          </div>
        </Reveal>
        <Reveal delay={0.1}><EnquiryForm compact /></Reveal>
      </div>
    </section>
  );
}

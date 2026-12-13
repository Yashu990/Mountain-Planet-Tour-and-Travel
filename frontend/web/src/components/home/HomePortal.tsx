import { HOME_SLIDES, MobileHero } from '../HeroSlides';
/**
 * Travel-portal style home sections: compact, card-based, sans-serif headings.
 * Everything shown here comes from the site's own data (tours, destinations, services):
 * no live prices, availability or invented discounts.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Info, CloudSun, Route, Mail, Camera, Plus, Tag, FileCheck, CalendarDays, Mountain, Heart, CircleHelp,
} from 'lucide-react';
import { useStories, type Story } from '../../lib/stories';
import ServiceIcon from '../ServiceIcon';
import type { IconTone } from '../../lib/iconTones';
import { ShareStoryModal, StoryCard, StoryLightbox } from '../Stories';
import BookingWidget, { WhatsAppIcon } from '../BookingWidget';
import { Title, Rail, TourCard } from '../portal';
import { wrap, railItem } from '../../lib/portal';
import { tours, guides, CONTACT, type Category } from '../../data/tours';
import { destinations, slug } from '../../data/destinations';
import { livePromotions, waLink, WHATSAPP_DISPLAY, TONES } from '../../data/services';
import { STORY } from '../../data/company';

/* ------------------------------------------------------------- hero + search */

export function PortalHero() {
  return (
    <section aria-label="Search and services">
      <h1 className="sr-only">Mountain Planet Nepal: treks, tours, stays and transport across Nepal</h1>

      {/* phones and tablets: full-screen photo hero with a one-line search */}
      <div className="lg:hidden"><MobileHero slides={HOME_SLIDES} /></div>
      {/* desktop: the photo band with the full search bar; every size: the strip of quick links */}
      <div>
        <div className="hidden lg:block"><BookingWidget overlap={false} portal fixed bg="/img/hero/poonhill-panorama.jpg" heading="Holidays in Nepal, planned by locals" slides={HOME_SLIDES} /></div>
        {/* light strip of extra links under the band */}
        <nav aria-label="More ways to plan" className="border-b border-line bg-white">
          <ul className={`${wrap} no-scrollbar flex items-center gap-6 overflow-x-auto py-2.5`}>
            {STRIP.map(({ label, to, icon: I, tone }) => (
              <li key={label} className="shrink-0">
                <Link to={to} className="group flex items-center gap-2 text-[14.5px] font-semibold text-ink transition hover:text-[#1A5FA8]">
                  <ServiceIcon icon={I} tone={tone} size={28} /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

    </section>
  );
}

const STRIP: { label: string; to: string; icon: typeof Mountain; tone: IconTone }[] = [
  { label: 'Kailash Yatra', to: '/yatra', icon: Mountain, tone: 'kailash' },
  { label: 'Travel from India', to: '/nepal-travel-for-indians', icon: Route, tone: 'india' },
  { label: 'Holiday Deals', to: '/explore?sort=price', icon: Tag, tone: 'deals' },
  { label: 'Trekking Permits', to: '/guide/nepal-trekking-permits', icon: FileCheck, tone: 'permits' },
  { label: 'Best Time to Trek', to: '/guide/best-time-to-trek-nepal', icon: CalendarDays, tone: 'calendar' },
  { label: 'Altitude Guide', to: '/guide/altitude-sickness-guide', icon: Mountain, tone: 'altitude' },
  { label: 'Traveller Stories', to: '/stories', icon: Camera, tone: 'stories' },
  { label: 'Saved Trips', to: '/saved', icon: Heart, tone: 'saved' },
  { label: 'FAQs', to: '/faq', icon: CircleHelp, tone: 'faq' },
];

/* ------------------------------------------------------------- offers */

export function PortalOffers() {
  const promos = livePromotions();
  const kinds = ['All', ...Array.from(new Set(promos.map((p) => p.eyebrow)))];
  const [kind, setKind] = useState('All');
  if (!promos.length) return null;
  const shown = kind === 'All' ? promos : promos.filter((p) => p.eyebrow === kind);
  return (
    <section aria-labelledby="offers-title" className={`${wrap} mt-8 md:mt-12`}>
      <h2 id="offers-title" className="text-left text-[22px] font-bold tracking-tight text-ink md:text-center md:text-[34px]">Offers &amp; Highlights</h2>
      <div className="mt-3 flex items-center gap-2 md:justify-center">
        <div role="tablist" aria-label="Filter offers" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {kinds.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-[15px] font-semibold transition ${kind === k ? 'bg-[#2A86D6] text-white' : 'text-ink hover:text-[#1A5FA8]'}`}>
              {k === 'All' ? 'Best Offers' : k}
            </button>
          ))}
        </div>
        <Link to="/explore" className="hidden shrink-0 text-[15px] font-semibold text-[#1A5FA8] underline underline-offset-4 md:inline">View all</Link>
      </div>
      <div className="mt-6">
        <Rail label="offers">
          {shown.map((p) => (
            <Link key={p.id} to={p.to} className="group flex w-[82%] shrink-0 flex-col overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line transition hover:-translate-y-0.5 sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
              <span className="relative block aspect-[16/8] overflow-hidden">
                {p.img
                  ? <img src={p.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  : <span className={`grid h-full w-full place-items-center ${TONES[p.tone].bg}`}><img src="/logo-mark.webp" alt="" className="h-14 w-auto opacity-80" /></span>}
                <span className="absolute inset-0 bg-gradient-to-r from-[#0E3350]/80 via-[#0E3350]/30 to-transparent" aria-hidden />
                <span className="absolute left-4 top-4 max-w-[70%] text-white">
                  <span className="block text-[12px] font-semibold uppercase tracking-wider text-white/80">{p.eyebrow}</span>
                  <b className="mt-1 block text-[20px] font-bold leading-tight">{p.title}</b>
                </span>
              </span>
              <span className="flex flex-1 flex-col p-4">
                <span className="line-clamp-2 text-[14px] leading-snug text-ink">{p.text}</span>
                <span className="mt-auto flex items-center justify-between pt-3 text-[13px]">
                  <span className="text-muted">{p.endsOn ? `Valid till: ${new Date(`${p.endsOn}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Plan with our team'}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-ink group-hover:text-[#1A5FA8]">{p.cta} <ArrowRight className="h-3.5 w-3.5" /></span>
                </span>
              </span>
            </Link>
          ))}
        </Rail>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- info boxes */

export function PortalInfo() {
  return (
    <section aria-label="Helpful information" className={`${wrap} mt-8 grid gap-3 md:grid-cols-2`}>
      <a href={waLink('Hello Mountain Planet Nepal, I would like to change or ask about my booking.')} target="_blank" rel="noreferrer" className="group flex items-center gap-4 rounded-2xl bg-canvas p-4 ring-1 ring-line transition hover:ring-accent/40">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-accent-deep ring-1 ring-line"><Info className="h-5 w-5" /></span>
        <span className="min-w-0 text-sm text-ink-soft">
          <b className="block text-ink">Already booked with us?</b>
          To change dates or ask about your trip, message our team on WhatsApp. <span className="font-semibold text-accent-deep group-hover:underline">Click here…</span>
        </span>
      </a>
      <Link to="/flights" className="group flex items-center gap-4 rounded-2xl bg-canvas p-4 ring-1 ring-line transition hover:ring-accent/40">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-accent-deep ring-1 ring-line"><CloudSun className="h-5 w-5" /></span>
        <span className="min-w-0 text-sm text-ink-soft">
          <b className="block text-ink">Mountain flights depend on the weather</b>
          Lukla and Jomsom flights often change at short notice. Read what to expect. <span className="font-semibold text-accent-deep group-hover:underline">Click here…</span>
        </span>
      </Link>
    </section>
  );
}

/* ------------------------------------------------------------- holiday packages */

const FILTERS: { label: string; cats: Category[] }[] = ([
  { label: 'All', cats: [] },
  { label: 'Trekking', cats: ['Trekking'] },
  { label: 'Culture', cats: ['Culture'] },
  { label: 'Pilgrimage', cats: ['Pilgrimage'] },
  { label: 'Wildlife', cats: ['Wildlife'] },
  { label: 'Adventure', cats: ['Adventure', 'Heli Tours'] },
  { label: 'Peak climbing', cats: ['Peak Climbing'] },
] as { label: string; cats: Category[] }[]).filter((f) => !f.cats.length || tours.some((t) => f.cats.includes(t.category)));

export function PortalPackages() {
  const [f, setF] = useState(0);
  const list = useMemo(() => {
    const cats = FILTERS[f].cats;
    return cats.length ? tours.filter((t) => cats.includes(t.category)) : tours;
  }, [f]);
  return (
    <section id="packages" aria-labelledby="pkg-title" className="mt-14 bg-canvas py-10 sm:py-12">
      <div className={wrap}>
        <Title id="pkg-title" sub="Published itineraries, tailored to your dates and pace" link={{ to: '/explore', label: 'View all packages' }}>Holiday packages</Title>
        <div role="tablist" aria-label="Filter packages" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {FILTERS.map((x, i) => (
            <button key={x.label} type="button" role="tab" aria-selected={f === i} onClick={() => setF(i)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${f === i ? 'bg-accent-deep text-white shadow-[0_8px_18px_-10px_rgba(36,97,140,.9)]' : 'bg-white text-ink-soft ring-1 ring-line hover:text-accent-deep'}`}>
              {x.label}
            </button>
          ))}
        </div>
        <Rail label="packages">
          {list.map((t) => <TourCard key={t.slug} t={t} className={railItem} />)}
        </Rail>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- traveller stories */

export function PortalStories() {
  const { stories, loading } = useStories();
  const [open, setOpen] = useState<Story | null>(null);
  const [sharing, setSharing] = useState(false);
  const item = railItem;
  return (
    <section id="stories" aria-labelledby="stories-title" className={`${wrap} mt-12`}>
      <Title
        id="stories-title"
        sub="Photos and words from people who travelled with us"
        right={
          <span className="flex items-center gap-4">
            <button type="button" onClick={() => setSharing(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-forest-deep px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-forest">
              <Camera className="h-4 w-4" /> Share your story
            </button>
            <Link to="/stories" className="group inline-flex items-center gap-1 text-sm font-semibold text-accent-deep hover:text-accent">View all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></Link>
          </span>
        }
      >
        Traveller stories
      </Title>
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((k) => <div key={k} className={`shimmer h-[340px] rounded-2xl ${k > 0 ? 'hidden sm:block' : ''} ${k > 1 ? 'sm:hidden lg:block' : ''}`} />)}</div>
      ) : (
        <Rail label="stories">
          {stories.slice(0, 8).map((st, i) => <div key={st.id} className={item}><StoryCard story={st} index={i} onOpen={() => setOpen(st)} /></div>)}
          <div className={item}>
            <button type="button" onClick={() => setSharing(true)} className="flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-soft-green bg-white p-6 text-center transition hover:bg-sage">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-forest-deep text-white"><Plus className="h-6 w-6" /></span>
              <b className="text-base text-ink">Your story could be here</b>
              <span className="text-sm text-muted">Add your photos and a few words about your trip.</span>
            </button>
          </div>
        </Rail>
      )}
      <StoryLightbox story={open} onClose={() => setOpen(null)} />
      <ShareStoryModal open={sharing} onClose={() => setSharing(false)} />
    </section>
  );
}

/* ------------------------------------------------------------- keep in touch strip */

export function PortalContactStrip() {
  const hello = 'Hello Mountain Planet Nepal, I would like to plan a trip.';
  return (
    <section aria-labelledby="touch-title" className={`${wrap} mt-12`}>
      <div className="flex flex-col items-start justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#0E3350] to-[#1F6A9A] p-6 text-white sm:p-8 md:flex-row md:items-center">
        <div>
          <h2 id="touch-title" className="text-[22px] font-bold tracking-tight sm:text-[26px]">Let’s plan your trip together</h2>
          <p className="mt-1 text-sm text-white/85">Tell us your dates and ideas. Our Kathmandu team replies with options and prices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={waLink(hello)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-whatsapp px-5 py-3 text-sm font-bold text-[#073B1C] transition hover:brightness-95">
            <WhatsAppIcon className="h-4 w-4" /> {WHATSAPP_DISPLAY}
          </a>
          <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/30 transition hover:bg-white/20">
            <Mail className="h-4 w-4" /> Email us
          </a>
          <Link to="/plan" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-accent-deep transition hover:bg-sky">
            Plan your trip <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- quick links (SEO block) */

export function PortalQuickLinks() {
  const cols: { h: string; links: { label: string; to: string }[] }[] = [
    { h: 'Popular treks', links: tours.filter((t) => t.category === 'Trekking').slice(0, 7).map((t) => ({ label: t.title, to: `/tour/${t.slug}` })) },
    { h: 'Tours & activities', links: tours.filter((t) => t.category !== 'Trekking').slice(0, 7).map((t) => ({ label: t.title, to: `/tour/${t.slug}` })) },
    { h: 'Destinations', links: destinations.slice(0, 9).map((d) => ({ label: d.name, to: `/destinations/${slug(d.name)}` })) },
    { h: 'Travel guides', links: [...guides.map((g) => ({ label: g.title, to: `/guide/${g.slug}` })), { label: 'FAQs', to: '/faq' }] },
  ];
  return (
    <section aria-labelledby="ql-title" className={`${wrap} mt-14`}>
      <div className="border-t border-line pt-10">
        <h2 id="ql-title" className="text-lg font-bold text-ink">Treks, tours, hotels, flights and car rentals in Nepal</h2>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted">{STORY.intro}</p>
        <nav aria-label="Quick links" className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {cols.map((c) => (
            <div key={c.h} className="min-w-0">
              <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-ink">{c.h}</h3>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l.to}><Link to={l.to} className="text-[13.5px] text-muted transition hover:text-accent-deep">{l.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Heart, Sparkles, X, Mail, MapPin, Plus, ArrowRight, Plane, Luggage, BedDouble, Car, Compass, BookOpen, House, Trees, ChevronRight,  Landmark, Mountain, CircleUser, Store,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { useAuth } from '../lib/auth';
import ServiceIcon from './ServiceIcon';
import type { IconTone } from '../lib/iconTones';
import { CONTACT } from '../data/tours';
import { waLink, WHATSAPP_DISPLAY, FLIGHT_ROUTES } from '../data/services';
import { WhatsAppIcon } from './BookingWidget';

type Icon = ComponentType<{ className?: string }>;

/** Service tabs shown directly in the bar (desktop), travel-portal style: icon above label. */
const primary: { label: string; to: string; icon: Icon; tone: IconTone }[] = [
  { label: 'Flights', to: '/flights', icon: Plane, tone: 'flights' },
  { label: 'Hotels', to: '/stays', icon: BedDouble, tone: 'hotels' },
  { label: 'Homestays', to: '/homestays', icon: House, tone: 'homestays' },
  { label: 'Holidays', to: '/explore', icon: Luggage, tone: 'holidays' },
  { label: 'Cars', to: '/car-rentals', icon: Car, tone: 'cars' },
  { label: 'Activities', to: '/activities', icon: Compass, tone: 'activities' },
  { label: 'Destinations', to: '/destinations', icon: MapPin, tone: 'destinations' },
  { label: 'Heritage', to: '/heritage', icon: Landmark, tone: 'heritage' },
];

/** Everything else lives in the menu. */
const book: { label: string; to: string; desc: string; icon: Icon; tint: string }[] = [
  { label: 'Holidays', to: '/explore', desc: 'Tours & holiday packages', icon: Luggage, tint: 'bg-sage text-forest-deep' },
  { label: 'Stays', to: '/stays', desc: 'Hotels, resorts & lodges', icon: BedDouble, tint: 'bg-lavender text-lavender-deep' },
  { label: 'Car Rentals', to: '/car-rentals', desc: 'Vehicles for road journeys', icon: Car, tint: 'bg-canvas text-accent-deep' },
  { label: 'Activities', to: '/activities', desc: 'Culture, wildlife & adventure', icon: Compass, tint: 'bg-sage text-forest-deep' },
  { label: 'Kailash & Yatra', to: '/yatra', desc: 'Kailash Mansarovar, Muktinath & more', icon: Mountain, tint: 'bg-[#FDF1DF] text-[#B45309]' },
];

const flightCodes = [...new Set(FLIGHT_ROUTES.map((r) => r.toCode))].slice(0, 4);

/** Active test that ignores the query string (e.g. /stories?share=1 → /stories). */
function useIsActive() {
  const { pathname } = useLocation();
  return (to: string) => {
    const path = to.split('?')[0];
    return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(path + '/');
  };
}

/** Animated three-line icon that folds into an X. */
function MenuGlyph({ open }: { open: boolean }) {
  const line = 'absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(.2,.7,.2,1)]';
  return (
    <span className="relative block h-3.5 w-[18px]" aria-hidden="true">
      <span className={`${line} ${open ? 'top-1/2 w-full -translate-y-1/2 rotate-45' : 'top-0 w-full'}`} />
      <span className={`${line} top-1/2 -translate-y-1/2 ${open ? 'w-0 opacity-0' : 'w-[70%] opacity-100'}`} />
      <span className={`${line} ${open ? 'top-1/2 w-full -translate-y-1/2 -rotate-45' : 'bottom-0 w-[85%]'}`} />
    </span>
  );
}

/** Menu contents, shared by the desktop dropdown and the phone/tablet drawer. */
function MenuBody({ onNavigate, compact }: { onNavigate: () => void; compact?: boolean }) {
  const { saved, setAgentOpen } = useStore();
  const isActive = useIsActive();
  const flightsActive = isActive('/flights');

  const item = 'group flex items-center gap-3 rounded-2xl p-2.5 outline-none transition hover:bg-canvas focus-visible:bg-canvas';
  const activeItem = '!bg-sage ring-1 ring-forest/25';
  const label = 'flex items-center gap-1.5 text-[14.5px] font-semibold text-ink';
  const desc = 'mt-0.5 block text-[12.5px] leading-snug text-muted';

  const community: { key: string; node: ReactNode }[] = [
    {
      key: 'stories',
      node: (
        <Link to="/stories" onClick={onNavigate} aria-current={isActive('/stories') ? 'page' : undefined} className={`${item} ${isActive('/stories') ? activeItem : ''}`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-forest-deep ring-1 ring-line"><BookOpen className="h-[17px] w-[17px]" /></span>
          <span className="min-w-0"><span className={label}>Stories</span><span className={desc}>From people who travelled with us</span></span>
        </Link>
      ),
    },
    {
      key: 'guides',
      node: (
        <Link to="/explore?cat=Guides" onClick={onNavigate} className={item}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-forest-deep ring-1 ring-line"><Compass className="h-[17px] w-[17px]" /></span>
          <span className="min-w-0"><span className={label}>Travel guides</span><span className={desc}>Seasons, permits and tips</span></span>
        </Link>
      ),
    },
    {
      key: 'share',
      node: (
        <Link to="/stories?share=1" onClick={onNavigate} className={item}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-forest-deep ring-1 ring-line"><Plus className="h-[17px] w-[17px]" /></span>
          <span className="min-w-0"><span className={label}>Share your story</span><span className={desc}>Post photos from your trip</span></span>
        </Link>
      ),
    },
    {
      key: 'saved',
      node: (
        <Link to="/saved" onClick={onNavigate} aria-current={isActive('/saved') ? 'page' : undefined} className={`${item} ${isActive('/saved') ? activeItem : ''}`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-forest-deep ring-1 ring-line"><Heart className="h-[17px] w-[17px]" /></span>
          <span className="min-w-0">
            <span className={label}>
              Saved trips
              {saved.length > 0 && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-forest px-1 text-[10.5px] font-bold text-white">{saved.length}</span>}
            </span>
            <span className={desc}>Tours you’ve shortlisted</span>
          </span>
        </Link>
      ),
    },
    {
      key: 'ai',
      node: (
        <button type="button" onClick={() => { onNavigate(); setAgentOpen(true); }} className={`${item} w-full text-left`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-accent-deep ring-1 ring-line"><Sparkles className="h-[17px] w-[17px]" /></span>
          <span className="min-w-0"><span className={label}>Planet AI</span><span className={desc}>Ask our trip assistant</span></span>
        </button>
      ),
    },
  ];

  return (
    <div className={compact ? 'space-y-6' : 'grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]'}>
      {/* Book & explore */}
      <div className={compact ? '' : 'p-5'}>
        <p className="mb-3 px-1 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">Book &amp; explore</p>

        {/* Flights — its own boarding-pass style card */}
        <Link
          to="/flights"
          onClick={onNavigate}
         
          aria-current={flightsActive ? 'page' : undefined}
          className={`group relative mb-2 flex items-center gap-3.5 overflow-hidden rounded-2xl bg-sky p-3.5 outline-none ring-1 transition hover:ring-accent/50 focus-visible:ring-2 focus-visible:ring-accent ${flightsActive ? 'ring-2 ring-accent' : 'ring-accent/15'}`}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-accent-deep shadow-sm">
            <Plane className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <span aria-hidden="true">✈️</span> Flights
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-deep">Domestic</span>
            </span>
            <span className="mt-1 flex items-center gap-1.5 font-mono text-[11.5px] font-semibold tracking-wide text-accent-deep/90" aria-label={`Routes from Kathmandu including ${flightCodes.join(', ')}`}>
              KTM
              <span className="relative inline-block h-px w-6 border-t border-dashed border-accent-deep/50" aria-hidden="true" />
              {flightCodes.join(' · ')}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-accent-deep transition-transform group-hover:translate-x-0.5" />
          {/* faint flight path */}
          <svg aria-hidden="true" viewBox="0 0 120 60" className="pointer-events-none absolute -right-3 -top-3 h-16 w-32 text-accent/20">
            <path d="M2 55 C 40 50, 70 30, 118 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" />
          </svg>
        </Link>

        <div className={`grid gap-1 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'}`}>
          {book.map((b) => {
            const active = isActive(b.to);
            const I = b.icon;
            return (
              <Link key={b.to} to={b.to} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={`${item} ${active ? activeItem : ''}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${b.tint}`}><I className="h-[17px] w-[17px]" /></span>
                <span className="min-w-0"><span className={label}>{b.label}</span><span className={desc}>{b.desc}</span></span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Community */}
      <div className={compact ? 'rounded-2xl bg-canvas/70 p-2' : 'border-l border-line bg-canvas/60 p-5'}>
        <p className={`mb-3 px-1 text-[11px] font-bold uppercase tracking-[0.2em] text-muted ${compact ? 'px-2.5 pt-2' : ''}`}>Your journey</p>
        <div className="grid gap-1">{community.map((c) => <div key={c.key}>{c.node}</div>)}</div>
      </div>
    </div>
  );
}

/** "Log in / Sign up" when signed out; the customer's name (to My account) when signed in. */
function AccountButton({ compact = false }: { compact?: boolean }) {
  const { enabled, user, loading } = useAuth();
  const isActive = useIsActive();
  if (!enabled || loading) return null;
  if (compact) {
    return (
      <Link to={user ? '/account' : '/login'} aria-label={user ? 'My account' : 'Log in or sign up'} title={user ? 'My account' : 'Log in'}
        className={`grid h-10 w-10 place-items-center rounded-full transition ${isActive('/account') ? 'bg-sky text-[#1A5FA8]' : 'text-ink-soft hover:bg-canvas'}`}>
        {user ? <span className="grid h-7 w-7 place-items-center rounded-full bg-[#1A5FA8] text-[12px] font-bold text-white">{user.name.trim()[0]?.toUpperCase()}</span> : <CircleUser className="h-[21px] w-[21px]" />}
      </Link>
    );
  }
  return user ? (
    <Link to="/account" className={`flex shrink-0 items-center gap-2 rounded-full px-2 py-1.5 transition hover:bg-canvas ${isActive('/account') ? 'bg-sky/60' : ''}`}>
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1A5FA8] text-[13px] font-bold text-white">{user.name.trim()[0]?.toUpperCase()}</span>
      <span className="leading-tight"><b className="block max-w-[120px] truncate text-[13.5px] font-semibold text-ink">Hi, {user.name.split(' ')[0]}</b><span className="block text-[11.5px] text-muted">My account</span></span>
    </Link>
  ) : (
    <Link to="/login" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40 transition hover:bg-sky/60">
      <CircleUser className="h-4 w-4" /> Log in / Sign up
    </Link>
  );
}

/** Heart icon with the number of shortlisted trips. */
function SavedLink() {
  const { saved } = useStore();
  const isActive = useIsActive();
  const a = isActive('/saved');
  return (
    <Link to="/saved" aria-label={`Saved trips (${saved.length})`} title="Saved trips" aria-current={a ? 'page' : undefined}
      className={`relative grid h-10 w-10 place-items-center rounded-full transition ${a ? 'bg-sage text-forest-deep' : 'text-ink-soft hover:bg-canvas hover:text-forest-deep'}`}>
      <Heart className="h-[19px] w-[19px]" />
      {saved.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-forest px-1 text-[10px] font-bold text-white">{saved.length}</span>}
    </Link>
  );
}

export default function Header() {
  const { pathname, hash } = useLocation();
  const isActive = useIsActive();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      // home hero is held for 75% of a screen while it zooms; the header turns white once it starts to leave
      setPastHero(window.scrollY > window.innerHeight * (window.innerWidth >= 1024 ? 0.8 : 0.45));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // close the menu whenever the page changes
  const here = pathname + hash;
  const [lastHere, setLastHere] = useState(here);
  if (here !== lastHere) {
    setLastHere(here);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    // dropdown: close on outside click; drawer: lock page scroll
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const prev = document.body.style.overflow;
    if (wide) document.addEventListener('pointerdown', onDown);
    else document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    // move focus into the menu for keyboard users
    const id = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('pointerdown', onDown);
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, wide]);

  // the menu trigger is "active" when the current page lives inside the menu
  // only pages that live in the menu alone (everything else has its own tab in the header)
  const menuActive = ['/stories'].some(isActive);
  const close = () => setOpen(false);
  // home page: the header floats over the hero photo, then turns solid white once the hero starts to leave
  const over = pathname === '/';
  const glass = over && !pastHero && !open;

  return (
    <>
      {/* one bar: logo, service tabs, menu and actions (desktop) / compact bar (phones) */}
      <header className={`${over ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-50 border-b transition-[background-color,box-shadow,border-color] duration-300 ${glass ? 'hdr-over border-transparent bg-transparent text-white' : `bg-white text-ink ${scrolled || open ? 'border-transparent shadow-[0_6px_20px_-12px_rgba(38,55,70,.35)]' : 'border-line'}`}`}>
        <div className="relative mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:h-[76px] lg:gap-4 xl:gap-6">
          <Link to="/" className="flex shrink-0 items-center" aria-label="Mountain Planet Nepal — home">
            <img src={glass ? '/logo-full.webp' : '/logo-full-dark.webp'} alt="Mountain Planet — Heaven is a myth, Himalayas are real" width="900" height="593" className="h-11 w-auto lg:h-[54px]" />
          </Link>

          <nav aria-label="Main menu" className="hidden h-full items-stretch lg:flex">
            {primary.map(({ label, to, icon: I, tone }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive: a }) =>
                  `group relative flex items-center gap-1.5 whitespace-nowrap px-1.5 text-[13.5px] font-semibold transition xl:px-2.5 xl:text-[14.5px] 2xl:px-2 ${a ? 'text-[#1A5FA8]' : 'text-ink hover:text-[#1A5FA8]'}`
                }
              >
                {({ isActive: a }) => (
                  <>
                    <span className={`hidden rounded-[8px] 2xl:block ${glass ? 'bg-white/95 shadow-sm' : ''}`}><ServiceIcon icon={I} tone={tone} size={26} active={a} /></span>
                    {label}
                    {a && <motion.span layoutId="nav-line" className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#1A5FA8]" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="lg:hidden"><SavedLink /></span>
            <span className="lg:hidden"><AccountButton compact /></span>

            <button
              ref={triggerRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className={`relative flex h-10 items-center gap-2.5 rounded-full border px-3 text-[14px] font-semibold transition lg:h-9 lg:border-transparent lg:px-3 lg:text-[15px] ${
                open ? 'border-ink bg-ink text-white' : menuActive ? 'border-forest/40 bg-sage text-forest-deep hover:border-forest' : 'border-line bg-white text-ink hover:text-[#1A5FA8] lg:hover:bg-canvas'
              }`}
            >
              <MenuGlyph open={open} />
              <span className="hidden xl:inline">More</span>
              {menuActive && !open && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-forest" aria-hidden="true" />}
            </button>

            <span className="hidden lg:contents">
              <Link to="/partner" title="Partner with us" className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#EE6A12] px-2.5 py-2 text-sm xl:px-3.5 font-bold text-[#C2530C] transition hover:bg-[#FFF4EA] ${isActive('/partner') ? 'bg-[#FFF4EA]' : ''}`}>
                <Store className="h-4 w-4" /><span className="hidden xl:inline">Partner</span><span className="hidden min-[1800px]:inline">with us</span>
              </Link>
              <span className="min-[1800px]:hidden"><AccountButton compact /></span>
              <span className="hidden min-[1800px]:contents"><AccountButton /></span>
            </span>
            <Link to="/plan" className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#1A5FA8] to-[#2A86D6] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_-10px_rgba(26,95,168,.9)] transition hover:brightness-110 sm:inline-flex ${isActive('/plan') ? 'lg:ring-2 lg:ring-[#2A86D6]/40 lg:ring-offset-2' : ''}`}>
              Plan your trip <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* desktop dropdown */}
          <AnimatePresence>
            {open && wide && (
              <motion.div
                ref={panelRef}
                id="site-menu"
                role="navigation"
                aria-label="More from Mountain Planet"
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
                style={{ transformOrigin: 'top right' }}
                className="absolute right-6 top-[calc(100%+10px)] w-[min(720px,calc(100vw-48px))] overflow-hidden rounded-3xl bg-white shadow-[0_30px_70px_-25px_rgba(38,55,70,.45)] ring-1 ring-line"
              >
                <MenuBody onNavigate={close} />
                <div className="flex items-center justify-between gap-4 border-t border-line bg-white px-5 py-3 text-[13px] text-muted">
                  <span>Not sure where to start? We plan every trip personally.</span>
                  <a href={waLink('Hello Mountain Planet Nepal, I would like to plan a trip.')} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1.5 font-semibold text-forest-deep hover:underline">
                    <WhatsAppIcon className="h-4 w-4 text-[#1DA851]" /> Chat on WhatsApp
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* phone / tablet drawer */}
      <AnimatePresence>
        {open && !wide && (
          <motion.div className="fixed inset-0 z-[80]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={close} aria-label="Close menu" tabIndex={-1} />
            <motion.aside
              ref={panelRef}
              id="site-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
              className="absolute inset-y-0 right-0 flex w-[min(92vw,420px)] flex-col overflow-y-auto bg-white text-ink shadow-2xl"
            >
              <div className="sticky top-0 z-10 flex h-[68px] shrink-0 items-center justify-between border-b border-line bg-white/95 px-5 backdrop-blur">
                <img src="/logo-full-dark.webp" alt="Mountain Planet" width="900" height="593" className="h-12 w-auto" />
                <button onClick={() => { close(); triggerRef.current?.focus(); }} className="grid h-10 w-10 place-items-center rounded-full bg-sage text-ink hover:bg-soft-green/50" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-6 px-4 py-5">
                {/* main links */}
                <nav aria-label="Main pages" className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Home', to: '/', icon: House },
                    { label: 'Destinations', to: '/destinations', icon: MapPin },
                    { label: 'About', to: '/about', icon: Trees },
                    { label: 'Contact', to: '/contact', icon: Mail },
                  ].map(({ label, to, icon: I }) => {
                    const a = isActive(to);
                    return (
                      <Link key={to} to={to} onClick={close} aria-current={a ? 'page' : undefined} className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-[15px] font-semibold transition ${a ? 'bg-sage text-forest-deep ring-1 ring-forest/25' : 'bg-canvas text-ink hover:bg-sage'}`}>
                        <I className="h-4 w-4 text-forest" /> {label}
                      </Link>
                    );
                  })}
                </nav>

                <MenuBody onNavigate={close} compact />

                <Link to="/homestays" onClick={close} className={`flex items-center justify-between rounded-2xl px-4 py-3 text-[14px] font-semibold ring-1 transition ${isActive('/homestays') ? 'bg-sage text-forest-deep ring-forest/25' : 'ring-line hover:bg-canvas'}`}>
                  Village homestays <ChevronRight className="h-4 w-4 text-muted" />
                </Link>
              </div>

              <div className="mt-auto space-y-3 border-t border-line p-5">
                <Link to="/partner" onClick={close} className="flex items-center justify-center gap-2 rounded-full border-2 border-[#EE6A12] py-3 font-bold text-[#C2530C] hover:bg-[#FFF4EA]">
                  <Store className="h-4 w-4" /> Partner with us: list your hotel or homestay
                </Link>
                <Link to="/plan" onClick={close} className="flex items-center justify-center gap-2 rounded-full bg-forest-deep py-3.5 font-semibold text-white hover:bg-forest">
                  Plan your trip <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-muted">
                  <a href={waLink('Hello Mountain Planet Nepal, I would like to plan a trip.')} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-forest-deep">
                    <WhatsAppIcon className="h-4 w-4 text-[#1DA851]" /> {WHATSAPP_DISPLAY}
                  </a>
                  <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-1.5 hover:text-forest-deep">
                    <Mail className="h-4 w-4" /> Email us
                  </a>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

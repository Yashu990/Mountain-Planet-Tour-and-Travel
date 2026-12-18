/**
 * Staff admin dashboard (full screen, own sidebar + top bar) in the Mountain Planet red (newdegine.md).
 * Every number comes from the live database; the database itself only lets role = 'admin' read it.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, BarChart3, Building2, FileCheck2, Hotel, CalendarCheck2, Users, Wallet, Star, Search, Bell, Menu, X, ExternalLink, LogOut, ChevronDown, RefreshCw, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useBareChrome } from '../../lib/chrome';
import { AdminProvider, useAdmin, type Page } from './ws/data';
import Overview from './ws/Overview';
import Partners from './ws/Partners';
import Documents from './ws/Documents';
import Listings from './ws/Listings';
import Bookings from './ws/Bookings';
import UsersPage from './ws/Users';
import Finance from './ws/Finance';
import Analytics from './ws/Analytics';
import Reviews from './ws/Reviews';

const NAV: { id: Page; label: string; I: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Admin Overview', I: LayoutDashboard },
  { id: 'partners', label: 'Hotel Partners', I: Building2 },
  { id: 'documents', label: 'Partner Documents', I: FileCheck2 },
  { id: 'listings', label: 'Property Listings', I: Hotel },
  { id: 'bookings', label: 'All Bookings', I: CalendarCheck2 },
  { id: 'users', label: 'Users & Guests', I: Users },
  { id: 'finance', label: 'Financials & Payouts', I: Wallet },
  { id: 'analytics', label: 'Sales & Analytics', I: BarChart3 },
  { id: 'reviews', label: 'Reviews & Moderation', I: Star },
];

export default function AdminWorkspace() {
  useBareChrome();
  const [page, setPage] = useState<Page>(() => (NAV.find((n) => n.id === new URLSearchParams(window.location.search).get('tab'))?.id ?? 'overview'));
  const [query, setQuery] = useState('');
  const [nav, setNav] = useState(0);
  const go = useCallback((p: Page, q?: string) => {
    setPage(p); setQuery(q ?? ''); setNav((n) => n + 1);
    window.history.replaceState(null, '', p === 'overview' ? '/admin' : `/admin?tab=${p}`);
    document.getElementById('ad-main')?.scrollTo({ top: 0 });
  }, []);
  useEffect(() => { document.title = 'Admin · Mountain Planet Nepal'; }, []);
  // Drawn straight on <body>: the site wraps every page in a fade/slide animation, and a transformed
  // parent would trap this full-screen dashboard inside it (offset, clipped or blank content).
  return createPortal(
    <AdminProvider go={go} query={query}>
      <Shell page={page}>
        <div key={`${page}-${nav}`}>
          {page === 'overview' && <Overview />}
          {page === 'partners' && <Partners />}
          {page === 'documents' && <Documents />}
          {page === 'listings' && <Listings />}
          {page === 'bookings' && <Bookings />}
          {page === 'users' && <UsersPage />}
          {page === 'finance' && <Finance />}
          {page === 'analytics' && <Analytics />}
          {page === 'reviews' && <Reviews />}
        </div>
      </Shell>
    </AdminProvider>,
    document.body,
  );
}

function Shell({ page, children }: { page: Page; children: ReactNode }) {
  const { partners, listings, bookings, reviews, stories, loaded, error, reload, go } = useAdmin();
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const pRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!profile) return;
    const close = (e: MouseEvent) => { if (!pRef.current?.contains(e.target as Node)) setProfile(false); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [profile]);

  const waiting = {
    partners: partners.filter((p) => p.status === 'submitted').length,
    listings: listings.filter((l) => l.status === 'pending').length,
    bookings: bookings.filter((b) => b.status === 'requested' || (b.partner_status === 'pending' && b.status !== 'cancelled')).length,
    reviews: reviews.filter((r) => !r.approved).length + stories.filter((s) => !s.approved).length,
  };
  const badge: Partial<Record<Page, number>> = { partners: waiting.partners, documents: waiting.partners, listings: waiting.listings, bookings: waiting.bookings, reviews: waiting.reviews };
  const total = waiting.partners + waiting.listings + waiting.bookings + waiting.reviews;
  const name = user?.name || user?.email?.split('@')[0] || 'Admin';
  const nav = (p: Page) => { go(p); setMenu(false); };
  const refresh = async () => { setBusy(true); await reload(); setBusy(false); };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#F6F8FB] text-ink" style={{ fontFamily: 'Roboto, system-ui, sans-serif' }}>
      <header className="flex h-[72px] shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
        <button type="button" onClick={() => setMenu(true)} className="rounded-lg p-2 text-ink hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
        <Link to="/" className="flex shrink-0 items-center gap-2.5" title="Mountain Planet website">
          <img src="/logo-mark.webp" alt="" className="h-9 w-9 object-contain" />
          <span className="hidden text-[19px] font-bold text-ink sm:inline">Mountain Planet <span className="text-[#dc354b]">Admin</span></span>
        </Link>
        <span className="hidden shrink-0 rounded-full bg-[#1F2533] px-3 py-1 text-[13px] font-semibold text-white md:inline">Super Admin</span>
        <span className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold xl:inline-flex ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          <i className={`h-2 w-2 rounded-full ${error ? 'bg-red-500' : 'bg-emerald-500'}`} />{error ? 'Data error' : loaded ? 'Live data connected' : 'Loading…'}
        </span>
        <form className="relative ml-auto hidden w-full max-w-lg md:block" onSubmit={(e) => { e.preventDefault(); const s = q.trim(); if (!s) return; go(/^mp-|^#?mp/i.test(s) || /\d{3,}/.test(s) ? 'bookings' : 'partners', s); }}>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search hotels, partners, bookings…" className="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-3 text-[15px] outline-none focus:border-[#dc354b]" />
        </form>
        <button type="button" onClick={refresh} className="hidden rounded-lg p-2 text-ink hover:bg-slate-100 sm:block" aria-label="Refresh data" title="Refresh data"><RefreshCw className={`h-5 w-5 ${busy ? 'animate-spin' : ''}`} /></button>
        <button type="button" onClick={() => go('overview')} className="relative ml-auto rounded-lg p-2 text-ink hover:bg-slate-100 md:ml-0" aria-label={`${total} items waiting for you`}>
          <Bell className="h-5 w-5" />{total > 0 && <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#dc354b] px-1 text-[10px] font-bold text-white">{total}</span>}
        </button>
        <div ref={pRef} className="relative border-l border-line pl-3">
          <button type="button" onClick={() => setProfile((v) => !v)} className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-slate-50" aria-expanded={profile} aria-label="Account menu">
            <span className="relative grid h-10 w-10 place-items-center rounded-full bg-[#dc354b] text-sm font-bold text-white">{name.slice(0, 1).toUpperCase()}<i className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" /></span>
            <span className="hidden text-left leading-tight lg:block"><b className="block text-[15px] font-semibold text-ink">{name}</b><span className="text-[13px] text-muted">Platform admin</span></span>
            <ChevronDown className="hidden h-4 w-4 text-muted lg:block" />
          </button>
          {profile && (
            <div className="absolute right-0 top-14 z-40 w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-2xl">
              <div className="border-b border-line p-5">
                <b className="block truncate text-lg text-ink">{name}</b>
                <span className="block truncate text-sm text-muted">{user?.email}</span>
                <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#FDECEF] px-2 py-0.5 text-xs font-semibold text-[#dc354b]"><ShieldCheck className="h-3.5 w-3.5" /> Admin</span>
              </div>
              <ul className="p-2 text-sm">
                <li><Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50"><ExternalLink className="h-5 w-5 text-ink-soft" /><b className="font-semibold text-ink">Exit to website</b></Link></li>
                <li><button type="button" onClick={async () => { await logout(); window.location.href = '/'; }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-5 w-5" /> Log out</button></li>
              </ul>
            </div>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-white transition-transform lg:static lg:z-auto lg:translate-x-0 ${menu ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
          <div className="flex h-16 items-center justify-between border-b border-line px-4 lg:hidden"><b className="text-ink">Menu</b><button type="button" onClick={() => setMenu(false)} className="rounded-lg p-1.5 text-muted hover:bg-slate-100" aria-label="Close menu"><X className="h-5 w-5" /></button></div>
          <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Admin menu">
            {NAV.map(({ id, label, I }) => {
              const n = badge[id] ?? 0;
              const on = page === id;
              return (
                <button key={id} type="button" onClick={() => nav(id)} aria-current={on ? 'page' : undefined}
                  className={`relative mb-1 flex w-full items-center gap-3.5 rounded-lg px-3.5 py-3 text-left text-[15.5px] transition ${on ? 'bg-[#FDECEF] font-semibold text-[#dc354b]' : 'font-medium text-ink hover:bg-slate-50'}`}>
                  {on && <i className="absolute -left-3 top-1.5 h-[calc(100%-12px)] w-1 rounded-r bg-[#dc354b]" />}
                  <I className="h-5 w-5 shrink-0" /> <span className="flex-1">{label}</span>
                  {n > 0 && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${on ? 'bg-white text-[#dc354b]' : 'bg-[#FDECEF] text-[#dc354b]'}`}>{n}</span>}
                </button>
              );
            })}
          </nav>
          <div className="border-t border-line p-3">
            <Link to="/" className="flex items-center gap-3 rounded-xl bg-[#FFF5F6] p-3 hover:bg-[#FDECEF]">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#dc354b] text-white"><ExternalLink className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px] text-ink">View website</b><span className="text-[13px] text-muted">See what travellers see</span></span>
            </Link>
          </div>
          <div className="flex items-center gap-3 border-t border-line px-5 py-4 text-[15px] text-ink"><ShieldCheck className="h-5 w-5 text-ink-soft" /><b className="font-semibold">#ADM-{(user?.id ?? '').slice(0, 4).toUpperCase()}</b></div>
        </aside>
        {menu && <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="fixed inset-0 z-40 bg-black/30 lg:hidden" />}

        <main id="ad-main" className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1560px] px-4 py-6 sm:px-8 sm:py-9">
            {error && <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 ring-1 ring-red-200">Could not load some data: {error}</p>}
            {children}
            <p className="mt-12 border-t border-line pt-5 text-xs text-muted">© {new Date().getFullYear()} Mountain Planet Nepal · Admin dashboard</p>
          </div>
        </main>
      </div>
    </div>
  );
}

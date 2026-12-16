/**
 * Partner extranet (full screen, own sidebar + top bar) for hotel/homestay partners whose listing is live or paused.
 * Every number comes from real data: booking requests, the room calendar and approved guest reviews.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, CalendarCheck2, BedDouble, Percent, LineChart, Star, FileText, Settings, Headset, Search, Bell, HelpCircle,
  Download, CalendarDays, X, Menu, MessageCircle, ExternalLink, CircleAlert, CircleCheck, Pencil, LogOut, Building2, ChevronDown, UserRound, Wallet, Users, CircleUserRound,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useBareChrome } from '../../lib/chrome';
import { WHATSAPP_NUMBER } from '../../data/services';
import type { Partner, PartnerBooking, Listing } from '../../lib/partner';
import { WsProvider, useWs, type Page } from './ws/data';
import { Bar, Btn, Card, Kpi, KpiRow, PageHeader, Spark, StatusPill, Tabs, confirmed, diff, downloadCsv, fmt, fmtY, money, nightsOf, pct, payout, shift, short, today } from './ws/kit';
import Reservations from './ws/Reservations';
import Inventory from './ws/Inventory';
import Rates from './ws/Rates';
import Revenue from './ws/Revenue';
import Reviews from './ws/Reviews';
import Payments from './ws/Payments';
import SettingsPage from './ws/Settings';
import Support from './ws/Support';
import Profile from './ws/Profile';

const NAV: { id: Page; label: string; I: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', I: LayoutDashboard },
  { id: 'reservations', label: 'Reservations & Bookings', I: CalendarCheck2 },
  { id: 'inventory', label: 'Room Inventory', I: BedDouble },
  { id: 'rates', label: 'Rates & Availability', I: Percent },
  { id: 'revenue', label: 'Revenue & Analytics', I: LineChart },
  { id: 'reviews', label: 'Guest Reviews', I: Star },
  { id: 'payments', label: 'Invoices & Payments', I: FileText },
  { id: 'settings', label: 'Property Settings', I: Settings },
  { id: 'profile', label: 'Profile & Logo', I: CircleUserRound },
  { id: 'support', label: 'Partner Support', I: Headset },
];

export default function PartnerWorkspace({ partner, listing, bookings, reloadBookings, reloadListing, onPauseToggle, media }: {
  partner: Partner; listing: Listing; bookings: PartnerBooking[] | null; reloadBookings: () => Promise<void>; reloadListing: () => Promise<void>;
  onPauseToggle: () => Promise<void>; media: ReactNode;
}) {
  useBareChrome();
  const [page, setPage] = useState<Page>('dashboard');
  const [query, setQuery] = useState('');
  const [nav, setNav] = useState(0);
  const go = (p: Page, q?: string) => { setPage(p); setQuery(q ?? ''); setNav((n) => n + 1); document.getElementById('ws-main')?.scrollTo({ top: 0 }); };
  return (
    <WsProvider partner={partner} listing={listing} bookings={bookings} reloadBookings={reloadBookings} reloadListing={reloadListing} go={go} query={query}>
      <Shell page={page} onPauseToggle={onPauseToggle}>
        <div key={`${page}-${nav}`}>
          {page === 'dashboard' && <Dashboard />}
          {page === 'reservations' && <Reservations />}
          {page === 'inventory' && <Inventory />}
          {page === 'rates' && <Rates />}
          {page === 'revenue' && <Revenue />}
          {page === 'reviews' && <Reviews />}
          {page === 'payments' && <Payments />}
          {page === 'settings' && <SettingsPage media={media} />}
          {page === 'profile' && <Profile />}
          {page === 'support' && <Support />}
        </div>
      </Shell>
    </WsProvider>
  );
}

/* ================================================================ frame */

function Shell({ page, onPauseToggle, children }: { page: Page; onPauseToggle: () => Promise<void>; children: ReactNode }) {
  const { partner, listing, bookings, reviews, go } = useWs();
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const [q, setQ] = useState('');
  const pRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!profile) return;
    const close = (e: MouseEvent) => { if (!pRef.current?.contains(e.target as Node)) setProfile(false); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [profile]);
  const pending = bookings.filter((b) => b.partner_status === 'pending').length;
  const unreplied = (reviews ?? []).filter((r) => !r.partner_reply).length;
  const rating = reviews && reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const owner = partner.owner_name || user?.email?.split('@')[0] || 'Partner';
  const pid = `#MP-${partner.id.slice(0, 6).toUpperCase()}`;
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Namaste, I am from ${partner.business_name} (${pid}).`)}`;
  const nav = (p: Page) => { go(p); setMenu(false); };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#F6F8FB] text-ink">
      <header className="flex h-[72px] shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
        <button type="button" onClick={() => setMenu(true)} className="rounded-lg p-2 text-ink hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
        <Link to="/" className="flex shrink-0 items-center gap-2.5 lg:w-[232px]" title="Mountain Planet website">
          <img src="/logo-mark.webp" alt="" className="h-9 w-9 object-contain" />
          <span className="hidden text-[19px] font-bold text-ink sm:inline">Mountain Planet <span className="text-[#2563EB]">Partner</span></span>
        </Link>
        <div className="hidden min-w-0 items-center gap-2 rounded-lg border border-line px-3.5 py-2 md:flex">
          <Building2 className="h-4 w-4 shrink-0 text-ink-soft" />
          <b className="truncate text-[15px] font-semibold text-ink">{listing.name}</b>
          {rating != null && <span className="inline-flex shrink-0 items-center gap-0.5 text-[15px] font-semibold text-ink">· {rating.toFixed(1)}<Star className="h-4 w-4 fill-amber-400 text-amber-400" /></span>}
        </div>
        <span className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold xl:inline-flex ${listing.status === 'live' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
          <i className={`h-2 w-2 rounded-full ${listing.status === 'live' ? 'bg-emerald-500' : 'bg-slate-500'}`} />{listing.status === 'live' ? 'Active partner' : 'Bookings paused'}
        </span>
        <form className="relative ml-auto hidden w-full max-w-md md:block" onSubmit={(e) => { e.preventDefault(); go('reservations', q); }}>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bookings, guests, rooms…" className="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-3 text-[15px] outline-none focus:border-[#2563EB]" />
        </form>
        <button type="button" onClick={() => go('support')} className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-medium text-ink hover:bg-slate-100 xl:inline-flex"><HelpCircle className="h-5 w-5" /> Help Center</button>
        <button type="button" onClick={() => go('reservations')} className="relative ml-auto rounded-lg p-2 text-ink hover:bg-slate-100 md:ml-0" aria-label={`${pending} booking requests waiting`}>
          <Bell className="h-5 w-5" />{pending > 0 && <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">{pending}</span>}
        </button>
        <a href={wa} target="_blank" rel="noreferrer" className="hidden rounded-lg p-2 text-ink hover:bg-slate-100 sm:block" aria-label="Message partner support"><MessageCircle className="h-5 w-5" /></a>
        <div ref={pRef} className="relative border-l border-line pl-3">
          <button type="button" onClick={() => setProfile((v) => !v)} className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-slate-50" aria-expanded={profile} aria-label="Account menu">
            <span className="relative grid h-10 w-10 place-items-center rounded-full bg-[#2563EB] text-sm font-bold text-white">{owner.slice(0, 1).toUpperCase()}<i className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" /></span>
            <span className="hidden text-left leading-tight lg:block"><b className="block text-[15px] font-semibold text-ink">{owner}</b><span className="text-[13px] text-muted">Property owner</span></span>
            <ChevronDown className="hidden h-4 w-4 text-muted lg:block" />
          </button>
          {profile && (
            <div className="absolute right-0 top-14 z-40 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-2xl">
              <div className="border-b border-line p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#2563EB] text-xl font-bold text-white">{owner.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0"><b className="block truncate text-lg text-ink">{owner}</b><span className="block text-sm text-muted">Property owner · Partner admin</span><span className="block truncate text-sm text-muted">{user?.email}</span></span>
                </div>
                <p className="mt-3 flex items-center gap-2 text-sm text-ink"><Building2 className="h-4 w-4 text-ink-soft" />{listing.name}</p>
                <span className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-ink-soft">{pid}</span>
              </div>
              <ul className="p-2 text-sm">
                {([['profile', UserRound, 'Profile & logo', 'Logos, cover image, tagline'], ['settings', Settings, 'Property & business details', 'Policies, photos, amenities'], ['payments', Wallet, 'Billing & payout info', partner.bank_name ? `${partner.bank_name} •••• ${(partner.bank_account_number ?? '').slice(-4)}` : 'Bank account'], ['support', HelpCircle, 'Help & partner guide', 'Guides, FAQs, contact us']] as const).map(([p, I, title, sub]) => (
                  <li key={p}><button type="button" onClick={() => { setProfile(false); go(p); }} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-50"><I className="mt-0.5 h-5 w-5 text-ink-soft" /><span><b className="block font-semibold text-ink">{title}</b><span className="text-muted">{sub}</span></span></button></li>
                ))}
                <li><Link to="/" className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50"><ExternalLink className="mt-0.5 h-5 w-5 text-ink-soft" /><span><b className="block font-semibold text-ink">Exit to website</b><span className="text-muted">Back to the Mountain Planet site</span></span></Link></li>
              </ul>
              <div className="border-t border-line p-2"><button type="button" onClick={async () => { await logout(); window.location.href = '/'; }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-5 w-5" /> Log out</button></div>
            </div>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-white transition-transform lg:static lg:z-auto lg:translate-x-0 ${menu ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
          <div className="flex h-16 items-center justify-between border-b border-line px-4 lg:hidden"><b className="text-ink">Menu</b><button type="button" onClick={() => setMenu(false)} className="rounded-lg p-1.5 text-muted hover:bg-slate-100" aria-label="Close menu"><X className="h-5 w-5" /></button></div>
          <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Partner menu">
            {NAV.map(({ id, label, I }) => {
              const badge = id === 'reservations' ? pending : id === 'reviews' ? unreplied : 0;
              const on = page === id;
              return (
                <button key={id} type="button" onClick={() => nav(id)} aria-current={on ? 'page' : undefined}
                  className={`relative mb-1 flex w-full items-center gap-3.5 rounded-lg px-3.5 py-3 text-left text-[15.5px] transition ${on ? 'bg-[#EEF4FF] font-semibold text-[#2563EB]' : 'font-medium text-ink hover:bg-slate-50'}`}>
                  {on && <i className="absolute -left-3 top-1.5 h-[calc(100%-12px)] w-1 rounded-r bg-[#2563EB]" />}
                  <I className="h-5 w-5 shrink-0" /> <span className="flex-1">{label}</span>
                  {badge > 0 && <span className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-xs font-bold text-[#2563EB]">{badge}</span>}
                </button>
              );
            })}
          </nav>
          <div className="border-t border-line p-3">
            <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-[#F2F6FC] p-3 hover:bg-[#E8F0FB]">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#2563EB] text-white"><MessageCircle className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px] text-ink">Partner support chat</b><span className="text-[13px] text-muted">Quick help on WhatsApp</span></span>
            </a>
          </div>
          <div className="flex items-center gap-3 border-t border-line px-5 py-4 text-[15px] text-ink"><Building2 className="h-5 w-5 text-ink-soft" /><b className="font-semibold">{pid}</b></div>
        </aside>
        {menu && <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="fixed inset-0 z-40 bg-black/30 lg:hidden" />}

        <main id="ws-main" className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-8 sm:py-9">
            {listing.status === 'paused' && (
              <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <CircleAlert className="h-4 w-4" /> Your property is paused and hidden from travellers. <button type="button" onClick={onPauseToggle} className="ml-auto rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white">Resume bookings</button>
              </div>
            )}
            {children}
            <p className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5 text-xs text-muted">
              <span>© {new Date().getFullYear()} Mountain Planet Nepal · Partner extranet</span>
              {listing.status === 'live' && <button type="button" onClick={onPauseToggle} className="font-semibold hover:text-ink">Pause bookings</button>}
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

/* ================================================================ dashboard */

type RangeId = 'week' | 'last7' | 'month' | 'next30';
function rangeOf(id: RangeId): [string, string] {
  const t = today();
  if (id === 'last7') return [shift(t, -6), t];
  if (id === 'next30') return [t, shift(t, 29)];
  if (id === 'month') { const d = new Date(); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return [`${t.slice(0, 7)}-01`, `${t.slice(0, 7)}-${String(last).padStart(2, '0')}`]; }
  const mon = shift(t, -((new Date().getDay() + 6) % 7));
  return [mon, shift(mon, 6)];
}

function Dashboard() {
  const { partner, listing, bookings, loadingBookings, rooms, cal, reviews, go } = useWs();
  const [range, setRange] = useState<RangeId>('week');
  const [mode, setMode] = useState<'daily' | 'monthly'>('daily');
  const [from, to] = rangeOf(range);
  const len = diff(from, to) + 1;
  const t = today();
  const nightList = useMemo(() => bookings.filter(confirmed).flatMap(nightsOf), [bookings]);
  const stat = useMemo(() => (a: string, b: string) => {
    let revenue = 0, roomNights = 0, booked = 0, open = 0;
    for (const n of nightList) if (n.day >= a && n.day <= b) { revenue += n.revenue; roomNights += n.rooms; }
    for (const days of cal.values()) for (const d of days) if (d.day >= a && d.day <= b && !d.closed) { booked += Math.min(d.booked, d.units); open += d.units; }
    return { revenue, roomNights, booked, open, occ: open ? (booked / open) * 100 : 0, adr: roomNights ? revenue / roomNights : 0, created: bookings.filter((x) => x.created_at.slice(0, 10) >= a && x.created_at.slice(0, 10) <= b).length };
  }, [nightList, cal, bookings]);
  const cur = stat(from, to);
  const old = stat(shift(from, -len), shift(from, -1));
  const spark = Array.from({ length: len }, (_, i) => nightList.filter((n) => n.day === shift(from, i)).reduce((s, n) => s + n.revenue, 0));
  const checkIns = bookings.filter((b) => confirmed(b) && b.start_date === t).length;
  const checkOuts = bookings.filter((b) => confirmed(b) && b.end_date === t).length;
  const pending = bookings.filter((b) => b.partner_status === 'pending');
  const unreplied = (reviews ?? []).filter((r) => !r.partner_reply);

  const chart = useMemo(() => {
    if (mode === 'monthly') {
      const n = new Date();
      return Array.from({ length: 6 }, (_, i) => { const m = new Date(n.getFullYear(), n.getMonth() - 4 + i, 1); const k = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`; const xs = nightList.filter((x) => x.day.startsWith(k)); return { label: m.toLocaleDateString('en-GB', { month: 'short' }), rev: xs.reduce((s, x) => s + x.revenue, 0), rooms: xs.reduce((s, x) => s + x.rooms, 0) }; });
    }
    return Array.from({ length: Math.min(len, 31) }, (_, i) => { const d = shift(from, i); let roomsBooked = 0; for (const days of cal.values()) for (const x of days) if (x.day === d) roomsBooked += Math.min(x.booked, x.units); return { label: len <= 7 ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short' }) : String(Number(d.slice(8))), rev: nightList.filter((x) => x.day === d).reduce((s, x) => s + x.revenue, 0), rooms: roomsBooked }; });
  }, [mode, nightList, cal, from, len]);

  const exportCsv = () => downloadCsv(`bookings-${from}-to-${to}.csv`, ['Reference', 'Guest', 'Room', 'Check-in', 'Check-out', 'Nights', 'Status', 'Total NPR', 'Your payout NPR'],
    bookings.filter((b) => b.end_date >= from && b.start_date <= to).map((b) => [b.reference, b.guest_name, b.room_name, b.start_date, b.end_date, b.nights, b.partner_status, b.total_npr, payout(b)]));

  return (
    <div>
      <PageHeader title={`Welcome back, ${listing.name}`} sub={`Partner dashboard · Overview for ${fmt(from)} – ${fmtY(to)}`}
        actions={<>
          <label className="relative inline-flex h-10 items-center rounded-lg border border-line bg-white pl-3"><CalendarDays className="pointer-events-none h-4 w-4 text-muted" /><select value={range} onChange={(e) => setRange(e.target.value as RangeId)} className="h-full appearance-none bg-transparent pl-2 pr-8 text-sm font-semibold text-ink outline-none" aria-label="Date range"><option value="week">This week</option><option value="last7">Last 7 days</option><option value="month">This month</option><option value="next30">Next 30 days</option></select><ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted" /></label>
          <Btn icon={Download} onClick={exportCsv}>Export data</Btn>
          <Btn primary icon={Pencil} onClick={() => go('rates')}>Update rates</Btn>
        </>} />
      <KpiRow>
        <Kpi I={Wallet} label="Total revenue" value={money(cur.revenue)} valueSize="text-[26px]" delta={pct(cur.revenue, old.revenue)} deltaLabel={`vs previous ${len} days`} extra={<Spark values={spark} />} />
        <Kpi I={Users} label="Occupancy rate" value={`${cur.occ.toFixed(1)}%`} note={<span className="w-full"><span className="mb-2 block"><Bar value={cur.occ} /></span>{cur.booked} of {cur.open} room-nights booked</span>} />
        <Kpi I={CalendarCheck2} label="New bookings" value={`${cur.created} booking${cur.created === 1 ? '' : 's'}`} note={`${checkIns} check-in${checkIns === 1 ? '' : 's'} today · ${checkOuts} check-out${checkOuts === 1 ? '' : 's'} today`} />
        <Kpi I={Percent} label="Avg. daily rate (ADR)" value={money(cur.adr)} valueSize="text-[26px]" delta={pct(cur.adr, old.adr)} deltaLabel={`vs previous ${len} days`} />
      </KpiRow>

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card title="Revenue & booking trends" right={<Tabs value={mode} onChange={setMode} tabs={[{ id: 'daily', label: 'Daily' }, { id: 'monthly', label: 'Monthly' }]} />}>
          <TrendChart data={chart} />
        </Card>
        <Card title="Room inventory & occupancy" right={<button type="button" onClick={() => go('inventory')} className="text-sm font-semibold text-[#2563EB] hover:underline">Manage</button>}>
          {!rooms ? <p className="text-sm text-muted">Loading…</p> : rooms.length === 0 ? <p className="text-sm text-muted">No room types yet.</p> : (
            <ul className="space-y-5">
              {rooms.map((r) => {
                let b = 0, u = 0;
                for (const d of cal.get(r.id) ?? []) if (d.day >= from && d.day <= to && !d.closed) { b += Math.min(d.booked, d.units); u += d.units; }
                const p = u ? Math.round((b / u) * 100) : 0;
                return <li key={r.id}><div className="mb-2 flex justify-between gap-2 text-[15px]"><b className="truncate font-semibold text-ink">{r.name}</b><span className="shrink-0 text-ink-soft">{b}/{u} booked · {p}%</span></div><Bar value={p} /></li>;
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card title="Recent bookings & arrivals" right={<button type="button" onClick={() => go('reservations')} className="text-sm font-semibold text-[#2563EB] hover:underline">View all</button>} pad={false}>
          {loadingBookings ? <p className="px-6 pb-6 text-sm text-muted">Loading…</p> : bookings.length === 0 ? <p className="px-6 pb-6 text-sm text-muted">No bookings yet. New requests will appear here.</p> : (
            <div className="overflow-x-auto px-1 pb-2">
              <table className="w-full min-w-[680px] text-[14.5px]">
                <thead><tr className="bg-[#F9FAFC] text-ink-soft"><th className="px-5 py-3 text-left font-medium">Guest</th><th className="px-4 py-3 text-left font-medium">Room type</th><th className="px-4 py-3 text-left font-medium">Check-in / out</th><th className="px-4 py-3 text-left font-medium">Status</th><th className="px-4 py-3 text-right font-medium">Total amount</th><th className="px-5 py-3 text-right font-medium">Action</th></tr></thead>
                <tbody>
                  {[...bookings].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).map((b) => (
                    <tr key={b.id} className="border-t border-line">
                      <td className="px-5 py-3.5 text-ink">{b.guest_name}</td><td className="px-4 py-3.5 text-ink">{b.room_name || 'Room'}</td><td className="px-4 py-3.5 text-ink">{fmt(b.start_date)} – {fmt(b.end_date)}</td><td className="px-4 py-3.5"><StatusPill b={b} /></td><td className="px-4 py-3.5 text-right text-ink">{money(b.total_npr ?? 0)}</td>
                      <td className="px-5 py-3.5 text-right"><button type="button" onClick={() => go('reservations', b.reference)} className="font-semibold text-[#2563EB] hover:underline">{b.partner_status === 'pending' ? 'Reply' : 'View'}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Quick actions & alerts">
          <ul className="space-y-3">
            {pending.length > 0 ? (
              <li className="flex items-center gap-3 rounded-lg border border-line p-3.5"><CircleAlert className="h-5 w-5 shrink-0 text-red-600" /><span className="flex-1 text-sm"><b className="block text-ink">{pending.length} booking request{pending.length === 1 ? '' : 's'} waiting</b><span className="text-muted">Reply within 2 hours</span></span><Btn primary onClick={() => go('reservations')}>Reply</Btn></li>
            ) : <li className="flex items-center gap-3 rounded-lg border border-line p-3.5"><CircleCheck className="h-5 w-5 shrink-0 text-emerald-600" /><span className="text-sm text-ink">No booking requests waiting</span></li>}
            {unreplied.length > 0 && <li className="flex items-center gap-3 rounded-lg border border-line p-3.5"><MessageCircle className="h-5 w-5 shrink-0 text-ink-soft" /><span className="flex-1 text-sm font-semibold text-ink">{unreplied.length} guest review{unreplied.length === 1 ? '' : 's'} to reply to</span><Btn onClick={() => go('reviews')}>View</Btn></li>}
            {reviews && reviews[0] ? <li className="rounded-lg border border-line p-3.5 text-sm"><b className="flex items-center gap-1.5 text-ink"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Recent review: {reviews[0].rating}/5</b><p className="mt-1 line-clamp-2 text-muted">“{reviews[0].text}” — {reviews[0].name}</p></li>
              : <li className="flex items-center gap-3 rounded-lg border border-line p-3.5 text-sm"><Star className="h-5 w-5 shrink-0 text-slate-300" /><span className="text-muted">No guest reviews yet</span></li>}
            {(listing.images?.length ?? 0) < 5 && <li className="flex items-center gap-3 rounded-lg border border-line p-3.5"><Building2 className="h-5 w-5 shrink-0 text-amber-600" /><span className="flex-1 text-sm"><b className="block text-ink">Add more photos</b><span className="text-muted">{listing.images?.length ?? 0} photos · 5+ get more bookings</span></span><Btn onClick={() => go('settings')}>Add</Btn></li>}
          </ul>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button type="button" onClick={() => go('rates')} className="rounded-lg border border-line px-2 py-2 text-[13px] font-semibold text-ink hover:bg-slate-50">Update rates</button>
            <button type="button" onClick={() => go('rates')} className="rounded-lg border border-line px-2 py-2 text-[13px] font-semibold text-ink hover:bg-slate-50">Bulk availability</button>
            <button type="button" onClick={() => go('settings')} className="rounded-lg border border-line px-2 py-2 text-[13px] font-semibold text-ink hover:bg-slate-50">Edit listing</button>
          </div>
          <p className="mt-4 text-xs text-muted">Commission {partner.commission_pct}% · revenue counts confirmed stays by night.</p>
        </Card>
      </div>
    </div>
  );
}

function TrendChart({ data }: { data: { label: string; rev: number; rooms: number }[] }) {
  const W = 760, H = 280, pl = 56, pr = 16, pt = 14, pb = 30;
  const maxRev = Math.max(1000, ...data.map((d) => d.rev)), maxRooms = Math.max(1, ...data.map((d) => d.rooms));
  const step = (W - pl - pr) / Math.max(1, data.length);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / maxRev);
  const every = Math.ceil(data.length / 12);
  const pts = data.map((d, i) => [pl + step * i + step / 2, y(d.rev)] as const);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue and rooms booked">
        <defs><linearGradient id="rv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2563EB" stopOpacity="0.18" /><stop offset="1" stopColor="#2563EB" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => <g key={v}><line x1={pl} x2={W - pr} y1={y(maxRev * v)} y2={y(maxRev * v)} stroke="#E8EEF6" strokeDasharray="3 4" /><text x={pl - 8} y={y(maxRev * v) + 4} textAnchor="end" fontSize="11" fill="#8A94A6">{short(maxRev * v)}</text></g>)}
        {data.map((d, i) => { const h = ((H - pt - pb) * d.rooms) / maxRooms * 0.7; return <rect key={i} x={pl + step * i + step * 0.3} y={H - pb - h} width={step * 0.4} height={h} rx="3" fill="#93B8F6"><title>{`${d.label}: ${d.rooms} room-night(s)`}</title></rect>; })}
        {pts.length > 1 && <path d={`M${pts.map((p) => p.join(',')).join(' L')} L${pts[pts.length - 1][0]},${H - pb} L${pts[0][0]},${H - pb} Z`} fill="url(#rv)" />}
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke="#2563EB" strokeWidth="2"><title>{`${data[i].label}: ${money(data[i].rev)}`}</title></circle>)}
        {data.map((d, i) => (i % every === 0 ? <text key={i} x={pl + step * i + step / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#5B6577">{d.label}</text> : null))}
      </svg>
      <div className="mt-2 flex justify-center gap-6 text-sm text-ink-soft"><span className="inline-flex items-center gap-2"><i className="h-0.5 w-5 bg-[#2563EB]" /> Revenue (NPR)</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#93B8F6]" /> Rooms booked</span></div>
    </div>
  );
}

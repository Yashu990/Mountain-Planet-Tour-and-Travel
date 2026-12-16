/**
 * Partner extranet (full screen, own sidebar + top bar) for partners whose listing is live or paused.
 * Every number comes from real data: booking requests (partner_bookings), the room calendar
 * (room_calendar_view: booked / units / closed / price per day) and approved guest reviews.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, CalendarCheck2, BedDouble, Percent, LineChart, Star, Building2, Settings, LifeBuoy, Search, Bell, HelpCircle,
  ArrowUpRight, ArrowDownRight, Download, CalendarDays, X, Menu, MessageCircle, ExternalLink, CircleAlert, CircleCheck, Pencil, LogOut,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { useBareChrome } from '../../lib/chrome';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '../../data/services';
import { CONTACT } from '../../data/tours';
import { listRooms, roomCalendar, type Partner, type PartnerBooking, type Listing, type Room, type CalendarDay } from '../../lib/partner';

export type Page = 'dashboard' | 'reservations' | 'inventory' | 'rates' | 'revenue' | 'reviews' | 'listing' | 'settings' | 'support';

const NAV: { id: Page; label: string; I: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', I: LayoutDashboard },
  { id: 'reservations', label: 'Reservations & Bookings', I: CalendarCheck2 },
  { id: 'inventory', label: 'Room Inventory', I: BedDouble },
  { id: 'rates', label: 'Rates & Availability', I: Percent },
  { id: 'revenue', label: 'Revenue & Analytics', I: LineChart },
  { id: 'reviews', label: 'Guest Reviews', I: Star },
  { id: 'listing', label: 'Property Listing', I: Building2 },
  { id: 'settings', label: 'Property Settings', I: Settings },
  { id: 'support', label: 'Partner Support', I: LifeBuoy },
];

/* ---------------------------------------------------------------- date helpers */
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (s: string) => new Date(`${s}T00:00:00`);
const shift = (s: string, n: number) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 864e5);
const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => at(s).toLocaleDateString('en-GB', o);
const money = (n: number) => `NPR ${Math.round(n).toLocaleString('en-IN')}`;
const short = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

type RangeId = 'week' | 'last7' | 'month' | 'next30';
const RANGES: { id: RangeId; label: string }[] = [
  { id: 'week', label: 'This week' }, { id: 'last7', label: 'Last 7 days' }, { id: 'month', label: 'This month' }, { id: 'next30', label: 'Next 30 days' },
];
function rangeOf(id: RangeId): [string, string] {
  const today = iso(new Date());
  if (id === 'last7') return [shift(today, -6), today];
  if (id === 'next30') return [today, shift(today, 29)];
  if (id === 'month') { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; }
  const d = new Date(); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return [iso(mon), shift(iso(mon), 6)];
}

const confirmed = (b: PartnerBooking) => b.partner_status === 'accepted' && b.status !== 'cancelled';
/** Each confirmed booking spread over its nights: revenue per night and rooms per night. */
function nightsOf(b: PartnerBooking) {
  const n = Math.max(1, b.nights ?? diff(b.start_date, b.end_date));
  return Array.from({ length: n }, (_, i) => ({ day: shift(b.start_date, i), revenue: (b.total_npr ?? 0) / n, rooms: b.rooms_count || 1 }));
}

/* ---------------------------------------------------------------- data */
function useCalendar(slug: string) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [cal, setCal] = useState<Map<string, CalendarDay[]>>(new Map());
  useEffect(() => {
    let alive = true;
    const today = iso(new Date());
    listRooms(slug).then(async (r) => {
      if (!alive) return;
      setRooms(r);
      const all = await Promise.all(r.map((x) => roomCalendar(x.id, shift(today, -70), shift(today, 65)).then((d) => [x.id, d] as const).catch(() => [x.id, [] as CalendarDay[]] as const)));
      if (alive) setCal(new Map(all));
    }).catch(() => alive && setRooms([]));
    return () => { alive = false; };
  }, [slug]);
  return { rooms, cal };
}

type Review = { name: string; country: string | null; rating: number; text: string; created_at: string };
function useReviews(slug: string) {
  const [rows, setRows] = useState<Review[] | null>(null);
  useEffect(() => {
    let alive = true;
    if (!supabase) return;
    supabase.from('reviews').select('name,country,rating,text,created_at').eq('stay_slug', slug).eq('approved', true).order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => alive && setRows((data as Review[]) ?? []));
    return () => { alive = false; };
  }, [slug]);
  return rows;
}

function stats(bookings: PartnerBooking[], cal: Map<string, CalendarDay[]>, from: string, to: string) {
  let revenue = 0, roomNights = 0, booked = 0, open = 0;
  for (const b of bookings.filter(confirmed)) for (const n of nightsOf(b)) if (n.day >= from && n.day <= to) { revenue += n.revenue; roomNights += n.rooms; }
  for (const days of cal.values()) for (const d of days) if (d.day >= from && d.day <= to && !d.closed) { booked += Math.min(d.booked, d.units); open += d.units; }
  const created = bookings.filter((b) => b.created_at.slice(0, 10) >= from && b.created_at.slice(0, 10) <= to).length;
  return { revenue, roomNights, occupancy: open ? (booked / open) * 100 : 0, booked, open, adr: roomNights ? revenue / roomNights : 0, created };
}

/* ================================================================ shell */

export default function PartnerWorkspace({ partner, listing, bookings, onPauseToggle, pages }: {
  partner: Partner; listing: Listing; bookings: PartnerBooking[] | null; onPauseToggle: () => Promise<void>;
  /** Pages that reuse the existing editors (reservations get the search text). */
  pages: { reservations: (q: string) => ReactNode; inventory: ReactNode; rates: ReactNode; revenue: ReactNode; listing: ReactNode };
}) {
  useBareChrome();
  const { user, logout } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const { rooms, cal } = useCalendar(listing.slug);
  const reviews = useReviews(listing.slug);
  const rows = bookings ?? [];
  const pending = rows.filter((b) => b.partner_status === 'pending').length;
  const rating = reviews && reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const go = (p: Page) => { setPage(p); setMenu(false); window.scrollTo({ top: 0 }); };
  const owner = partner.owner_name || user?.email?.split('@')[0] || 'Partner';

  const content = (() => {
    switch (page) {
      case 'dashboard': return <Dashboard partner={partner} listing={listing} rows={rows} loading={!bookings} rooms={rooms} cal={cal} reviews={reviews} go={go} />;
      case 'reservations': return <PageShell title="Reservations & Bookings" sub="Every booking request for your property. Reply to new requests within 2 hours.">{pages.reservations(q)}</PageShell>;
      case 'inventory': return <PageShell title="Room Inventory" sub="Your room types, how many of each, and the normal price per night.">{pages.inventory}</PageShell>;
      case 'rates': return <PageShell title="Rates & Availability" sub="Open or close dates and set special prices for any day.">{pages.rates}</PageShell>;
      case 'revenue': return <PageShell title="Revenue & Analytics" sub="Confirmed bookings, commission and what you earn."><RevenueChart rows={rows} cal={cal} big /><div className="mt-6">{pages.revenue}</div></PageShell>;
      case 'reviews': return <PageShell title="Guest Reviews" sub="Approved reviews travellers left for your property."><Reviews rows={reviews} /></PageShell>;
      case 'listing': return <PageShell title="Property Listing" sub="Photos, description and amenities travellers see.">{pages.listing}</PageShell>;
      case 'settings': return <PageShell title="Property Settings" sub="Your business and payout details."><SettingsPage partner={partner} /></PageShell>;
      default: return <PageShell title="Partner Support" sub="We usually reply within a few hours."><Support partner={partner} /></PageShell>;
    }
  })();

  return (
    <div className="fixed inset-0 z-[70] flex overflow-hidden bg-[#F4F6FA] text-ink">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-line bg-white transition-transform lg:static lg:translate-x-0 ${menu ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          <img src="/logo-mark.webp" alt="" className="h-8 w-8 object-contain" />
          <span className="leading-tight"><b className="block text-[15px] text-ink">Mountain Planet</b><span className="text-[11px] font-bold uppercase tracking-[.14em] text-[#1A5FA8]">Partner</span></span>
          <button type="button" onClick={() => setMenu(false)} className="ml-auto rounded-lg p-1.5 text-muted hover:bg-slate-100 lg:hidden" aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3" aria-label="Partner menu">
          {NAV.map(({ id, label, I }) => {
            const badge = id === 'reservations' ? pending : id === 'reviews' ? reviews?.length ?? 0 : 0;
            return (
              <button key={id} type="button" onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}
                className={`mb-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[14px] font-medium transition ${page === id ? 'bg-[#EAF2FC] font-semibold text-[#1A5FA8]' : 'text-ink-soft hover:bg-slate-50 hover:text-ink'}`}>
                <I className="h-[18px] w-[18px] shrink-0" /> <span className="flex-1">{label}</span>
                {badge > 0 && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${id === 'reservations' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-ink-soft'}`}>{badge}</span>}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-line p-3">
          <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Namaste, I am ${owner} from ${partner.business_name} (partner).`)}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-[#EAF2FC] p-3 hover:bg-[#DCEAFA]">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#1A5FA8] text-white"><MessageCircle className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1 leading-tight"><b className="block text-sm text-ink">Partner support chat</b><span className="text-xs text-muted">WhatsApp {WHATSAPP_DISPLAY}</span></span>
          </a>
          <p className="mt-3 flex items-center justify-between px-1 text-xs text-muted"><span>Partner ID</span><b className="font-mono text-ink-soft">#MP-{partner.id.slice(0, 6).toUpperCase()}</b></p>
        </div>
      </aside>
      {menu && <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="fixed inset-0 z-20 bg-black/30 lg:hidden" />}

      {/* main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white px-4 sm:px-6">
          <button type="button" onClick={() => setMenu(true)} className="rounded-lg p-2 text-ink hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="hidden min-w-0 items-center gap-2 rounded-lg border border-line px-3 py-1.5 md:flex">
            <Building2 className="h-4 w-4 shrink-0 text-[#1A5FA8]" />
            <b className="truncate text-sm text-ink">{listing.name}</b>
            {rating != null && <span className="inline-flex items-center gap-0.5 text-sm text-ink-soft">· {rating.toFixed(1)}<Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /></span>}
          </div>
          <span className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold sm:inline-flex ${listing.status === 'live' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
            <i className={`h-1.5 w-1.5 rounded-full ${listing.status === 'live' ? 'bg-emerald-600' : 'bg-slate-500'}`} />{listing.status === 'live' ? 'Active partner' : 'Bookings paused'}
          </span>
          <form className="relative ml-auto w-full max-w-md" onSubmit={(e) => { e.preventDefault(); go('reservations'); }}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bookings by guest or reference…" className="h-10 w-full rounded-lg border border-line bg-[#F7F9FC] pl-9 pr-3 text-sm outline-none focus:border-[#2A86D6] focus:bg-white" />
          </form>
          <button type="button" onClick={() => go('support')} className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-soft hover:bg-slate-100 xl:inline-flex"><HelpCircle className="h-4 w-4" /> Help Center</button>
          <button type="button" onClick={() => go('reservations')} className="relative rounded-lg p-2 text-ink-soft hover:bg-slate-100" aria-label={`${pending} booking requests waiting`}>
            <Bell className="h-5 w-5" />{pending > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{pending}</span>}
          </button>
          <div className="hidden items-center gap-2.5 border-l border-line pl-3 sm:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#1A5FA8] text-sm font-bold text-white">{owner.slice(0, 1).toUpperCase()}</span>
            <span className="hidden leading-tight lg:block"><b className="block text-sm text-ink">{owner}</b><span className="text-xs text-muted">Property owner</span></span>
          </div>
          <Link to="/" className="hidden rounded-lg p-2 text-ink-soft hover:bg-slate-100 sm:block" title="Exit to website" aria-label="Exit to website"><LogOut className="h-5 w-5" /></Link>
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
            {page === 'dashboard' && listing.status === 'paused' && (
              <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <CircleAlert className="h-4 w-4" /> Your property is hidden from travellers. <button type="button" onClick={onPauseToggle} className="ml-auto rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white">Resume bookings</button>
              </div>
            )}
            {content}
            <p className="mt-10 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>© {new Date().getFullYear()} Mountain Planet Nepal · Partner extranet</span>
              <span className="flex gap-4"><button type="button" onClick={() => go('support')} className="hover:text-ink">Support</button><button type="button" onClick={async () => { await logout(); window.location.href = '/'; }} className="hover:text-ink">Sign out</button></span>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

function PageShell({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink sm:text-[28px]">{title}</h1>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Card({ title, right, children, className = '' }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-white p-5 ${className}`}>
      {(title || right) && <div className="mb-4 flex items-center justify-between gap-3">{title && <h2 className="text-[15px] font-bold text-ink">{title}</h2>}{right}</div>}
      {children}
    </section>
  );
}

/* ================================================================ dashboard */

function Dashboard({ partner, listing, rows, loading, rooms, cal, reviews, go }: {
  partner: Partner; listing: Listing; rows: PartnerBooking[]; loading: boolean; rooms: Room[] | null; cal: Map<string, CalendarDay[]>; reviews: Review[] | null; go: (p: Page) => void;
}) {
  const [range, setRange] = useState<RangeId>('week');
  const [from, to] = rangeOf(range);
  const len = diff(from, to) + 1;
  const prev = useMemo(() => [shift(from, -len), shift(from, -1)] as const, [from, len]);
  const cur = useMemo(() => stats(rows, cal, from, to), [rows, cal, from, to]);
  const old = useMemo(() => stats(rows, cal, prev[0], prev[1]), [rows, cal, prev]);
  const today = iso(new Date());
  const checkIns = rows.filter((b) => confirmed(b) && b.start_date === today).length;
  const checkOuts = rows.filter((b) => confirmed(b) && b.end_date === today).length;
  const pending = rows.filter((b) => b.partner_status === 'pending');
  const spark = useMemo(() => Array.from({ length: len }, (_, i) => { const d = shift(from, i); return rows.filter(confirmed).flatMap(nightsOf).filter((n) => n.day === d).reduce((s, n) => s + n.revenue, 0); }), [rows, from, len]);

  const exportCsv = () => {
    const list = rows.filter((b) => b.end_date >= from && b.start_date <= to);
    const head = ['Reference', 'Guest', 'Room', 'Check-in', 'Check-out', 'Nights', 'Rooms', 'Guests', 'Status', 'Total NPR', 'Commission NPR', 'Payment'];
    const body = list.map((b) => [b.reference, b.guest_name, b.room_name ?? '', b.start_date, b.end_date, b.nights ?? '', b.rooms_count, b.guests, b.partner_status, b.total_npr ?? '', b.commission_npr ?? '', b.pay_at_property ? 'At property' : 'Online']);
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `bookings-${from}-to-${to}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-[28px]">Welcome back, {listing.name}</h1>
          <p className="mt-1 text-sm text-muted">Partner dashboard · Overview for {fmt(from)} – {fmt(to, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative inline-flex items-center">
            <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4 text-muted" />
            <select value={range} onChange={(e) => setRange(e.target.value as RangeId)} className="h-10 appearance-none rounded-lg border border-line bg-white pl-9 pr-8 text-sm font-semibold text-ink outline-none focus:border-[#2A86D6]" aria-label="Date range">
              {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </label>
          <button type="button" onClick={exportCsv} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 text-sm font-semibold text-ink hover:bg-slate-50"><Download className="h-4 w-4" /> Export data</button>
          <button type="button" onClick={() => go('rates')} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#1A5FA8] px-4 text-sm font-bold text-white hover:bg-[#164f8d]"><Pencil className="h-4 w-4" /> Update rates</button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi I={LineChart} label="Total revenue" value={money(cur.revenue)} delta={pct(cur.revenue, old.revenue)} note={`vs previous ${len} days`} extra={<Spark values={spark} />} />
        <Kpi I={BedDouble} label="Occupancy rate" value={`${cur.occupancy.toFixed(1)}%`} delta={cur.occupancy - old.occupancy} deltaUnit="pts" note={`${cur.booked} of ${cur.open} room-nights booked`} extra={<Bar pct={cur.occupancy} />} />
        <Kpi I={CalendarCheck2} label="New bookings" value={`${cur.created} booking${cur.created === 1 ? '' : 's'}`} note={`${checkIns} check-in${checkIns === 1 ? '' : 's'} today · ${checkOuts} check-out${checkOuts === 1 ? '' : 's'} today`} />
        <Kpi I={Percent} label="Avg. daily rate (ADR)" value={money(cur.adr)} delta={pct(cur.adr, old.adr)} note={`vs previous ${len} days`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Revenue & booking trends"><RevenueChart rows={rows} cal={cal} from={from} len={len} /></Card>
        <Card title="Room inventory & occupancy" right={<button type="button" onClick={() => go('inventory')} className="text-xs font-semibold text-[#1A5FA8] hover:underline">Manage</button>}>
          {!rooms ? <p className="text-sm text-muted">Loading…</p> : rooms.length === 0 ? <p className="text-sm text-muted">No room types yet.</p> : (
            <ul className="space-y-4">
              {rooms.map((r) => {
                let b = 0, u = 0;
                for (const d of cal.get(r.id) ?? []) if (d.day >= from && d.day <= to && !d.closed) { b += Math.min(d.booked, d.units); u += d.units; }
                const p = u ? Math.round((b / u) * 100) : 0;
                return (
                  <li key={r.id}>
                    <div className="flex justify-between text-sm"><b className="truncate pr-2 text-ink">{r.name}</b><span className="shrink-0 text-muted">{b}/{u} booked · {p}%</span></div>
                    <Bar pct={p} />
                    <p className="mt-1 text-xs text-muted">{r.units} room{r.units === 1 ? '' : 's'} · {money(r.price_npr)} / night</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Recent bookings & arrivals" right={<button type="button" onClick={() => go('reservations')} className="text-xs font-semibold text-[#1A5FA8] hover:underline">View all</button>}>
          {loading ? <p className="text-sm text-muted">Loading…</p> : rows.length === 0 ? <p className="text-sm text-muted">No bookings yet. New requests will appear here.</p> : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead><tr className="border-y border-line bg-[#F7F9FC] text-left text-xs uppercase tracking-wide text-muted"><th className="px-5 py-2.5 font-semibold">Guest</th><th className="px-3 py-2.5 font-semibold">Room type</th><th className="px-3 py-2.5 font-semibold">Check-in / out</th><th className="px-3 py-2.5 font-semibold">Status</th><th className="px-3 py-2.5 text-right font-semibold">Total</th><th className="px-5 py-2.5 text-right font-semibold">Action</th></tr></thead>
                <tbody>
                  {[...rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).map((b) => (
                    <tr key={b.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3"><b className="block text-ink">{b.guest_name}</b><span className="text-xs text-muted">{b.reference}</span></td>
                      <td className="px-3 py-3 text-ink-soft">{b.room_name || 'Room'}{b.rooms_count > 1 ? ` × ${b.rooms_count}` : ''}</td>
                      <td className="px-3 py-3 text-ink-soft">{fmt(b.start_date)} – {fmt(b.end_date)}</td>
                      <td className="px-3 py-3"><StatusPill b={b} /></td>
                      <td className="px-3 py-3 text-right font-semibold text-ink">{money(b.total_npr ?? 0)}</td>
                      <td className="px-5 py-3 text-right"><button type="button" onClick={() => go('reservations')} className="font-semibold text-[#1A5FA8] hover:underline">{b.partner_status === 'pending' ? 'Reply' : 'View'}</button></td>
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
              <li className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
                <CircleAlert className="h-5 w-5 shrink-0 text-red-600" />
                <span className="flex-1 text-sm"><b className="block text-ink">{pending.length} booking request{pending.length === 1 ? '' : 's'} waiting</b><span className="text-xs text-muted">Reply within 2 hours or it goes to our team</span></span>
                <button type="button" onClick={() => go('reservations')} className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-bold text-white">Reply</button>
              </li>
            ) : (
              <li className="flex items-center gap-3 rounded-lg border border-line p-3"><CircleCheck className="h-5 w-5 shrink-0 text-emerald-600" /><span className="text-sm text-ink">No booking requests waiting</span></li>
            )}
            {(listing.images?.length ?? 0) < 5 && (
              <li className="flex items-center gap-3 rounded-lg border border-line p-3">
                <Building2 className="h-5 w-5 shrink-0 text-amber-600" />
                <span className="flex-1 text-sm"><b className="block text-ink">Add more photos</b><span className="text-xs text-muted">{listing.images?.length ?? 0} photos · 5+ get more bookings</span></span>
                <button type="button" onClick={() => go('listing')} className="rounded-md border border-line px-3 py-1.5 text-xs font-bold text-ink">Add</button>
              </li>
            )}
            {reviews && reviews[0] ? (
              <li className="rounded-lg border border-line p-3 text-sm">
                <b className="flex items-center gap-1 text-ink"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Latest review: {reviews[0].rating}/5</b>
                <p className="mt-1 line-clamp-2 text-xs text-muted">“{reviews[0].text}” — {reviews[0].name}</p>
              </li>
            ) : (
              <li className="flex items-center gap-3 rounded-lg border border-line p-3 text-sm"><Star className="h-5 w-5 shrink-0 text-slate-300" /><span className="text-muted">No guest reviews yet</span></li>
            )}
          </ul>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button type="button" onClick={() => go('rates')} className="rounded-lg border border-line px-2 py-2 text-xs font-semibold text-ink hover:bg-slate-50">Update rates</button>
            <button type="button" onClick={() => go('rates')} className="rounded-lg border border-line px-2 py-2 text-xs font-semibold text-ink hover:bg-slate-50">Bulk availability</button>
            <button type="button" onClick={() => go('listing')} className="rounded-lg border border-line px-2 py-2 text-xs font-semibold text-ink hover:bg-slate-50">Edit listing</button>
          </div>
          <a href={`/book/${listing.slug}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A5FA8] hover:underline"><ExternalLink className="h-3.5 w-3.5" /> View your page as a guest</a>
        </Card>
      </div>
      <p className="text-xs text-muted">Commission {partner.commission_pct}% · revenue counts confirmed bookings by night of stay.</p>
    </div>
  );
}

const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);

function Kpi({ I, label, value, delta, deltaUnit = '%', note, extra }: { I: typeof LineChart; label: string; value: string; delta?: number; deltaUnit?: string; note?: string; extra?: ReactNode }) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <p className="flex items-center gap-2 text-sm font-medium text-ink-soft"><I className="h-4 w-4 text-[#1A5FA8]" /> {label}</p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <b className="text-[26px] font-bold leading-none text-ink">{value}</b>
        {extra}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        {delta != null && <span className={`inline-flex items-center gap-0.5 font-semibold ${up ? 'text-emerald-600' : 'text-red-600'}`}>{up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{up ? '+' : ''}{delta.toFixed(1)}{deltaUnit === '%' ? '%' : ' pts'}</span>}
        {note}
      </p>
    </div>
  );
}

function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 96 + 2},${30 - (v / max) * 26}`).join(' ');
  return <svg viewBox="0 0 100 32" className="h-9 w-24 shrink-0" aria-hidden><polyline points={pts} fill="none" stroke="#22A06B" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

function Bar({ pct: p }: { pct: number }) {
  return <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E8EEF6]"><div className="h-full rounded-full bg-[#1A5FA8]" style={{ width: `${Math.min(100, Math.max(0, p))}%` }} /></div>;
}

function StatusPill({ b }: { b: PartnerBooking }) {
  const today = iso(new Date());
  const [label, cls] = b.status === 'cancelled' ? ['Cancelled', 'bg-slate-100 text-slate-600']
    : b.partner_status === 'pending' ? ['Pending', 'bg-amber-50 text-amber-700']
    : b.partner_status === 'declined' ? ['Declined', 'bg-red-50 text-red-700']
    : b.start_date <= today && b.end_date > today ? ['Checked in', 'bg-sky-50 text-sky-700']
    : b.end_date <= today ? ['Completed', 'bg-slate-100 text-slate-600']
    : ['Confirmed', 'bg-emerald-50 text-emerald-700'];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>;
}

/* ---------------------------------------------------------------- chart */

function RevenueChart({ rows, cal, from, len, big }: { rows: PartnerBooking[]; cal: Map<string, CalendarDay[]>; from?: string; len?: number; big?: boolean }) {
  const [mode, setMode] = useState<'daily' | 'monthly'>(big ? 'monthly' : 'daily');
  const data = useMemo(() => {
    const nights = rows.filter(confirmed).flatMap(nightsOf);
    if (mode === 'daily') {
      const start = from ?? shift(iso(new Date()), -6), n = Math.min(len ?? 7, 31);
      return Array.from({ length: n }, (_, i) => {
        const d = shift(start, i);
        let rooms = 0;
        for (const days of cal.values()) for (const x of days) if (x.day === d) rooms += Math.min(x.booked, x.units);
        const rev = nights.filter((x) => x.day === d).reduce((s, x) => s + x.revenue, 0);
        return { label: n <= 7 ? at(d).toLocaleDateString('en-GB', { weekday: 'short' }) : String(Number(d.slice(8))), rev, rooms };
      });
    }
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const m = new Date(now.getFullYear(), now.getMonth() - 4 + i, 1);
      const key = iso(m).slice(0, 7);
      const inM = nights.filter((x) => x.day.startsWith(key));
      return { label: m.toLocaleDateString('en-GB', { month: 'short' }), rev: inM.reduce((s, x) => s + x.revenue, 0), rooms: inM.reduce((s, x) => s + x.rooms, 0) };
    });
  }, [rows, cal, from, len, mode]);

  const W = 640, H = big ? 280 : 230, pl = 52, pr = 16, pt = 12, pb = 28;
  const maxRev = Math.max(1000, ...data.map((d) => d.rev));
  const maxRooms = Math.max(1, ...data.map((d) => d.rooms));
  const step = (W - pl - pr) / data.length;
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / maxRev);
  const line = data.map((d, i) => `${pl + step * i + step / 2},${y(d.rev)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxRev * t);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-[#1A5FA8]" /> Revenue (NPR)</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#9CC3EE]" /> Rooms booked</span>
        </div>
        <div className="inline-flex rounded-lg border border-line p-0.5 text-xs font-semibold">
          {(['daily', 'monthly'] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-md px-3 py-1 capitalize ${mode === m ? 'bg-[#EAF2FC] text-[#1A5FA8]' : 'text-muted'}`}>{m === 'daily' ? 'Daily' : 'Monthly'}</button>)}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue and rooms booked">
        {ticks.map((t) => <g key={t}><line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} stroke="#E8EEF6" strokeDasharray="3 4" /><text x={pl - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#8A94A6">{short(t)}</text></g>)}
        {data.map((d, i) => {
          const h = ((H - pt - pb) * d.rooms) / maxRooms * 0.75;
          return <rect key={i} x={pl + step * i + step * 0.3} y={H - pb - h} width={step * 0.4} height={h} rx="3" fill="#9CC3EE" />;
        })}
        <polyline points={line} fill="none" stroke="#1A5FA8" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) => <circle key={i} cx={pl + step * i + step / 2} cy={y(d.rev)} r="3.5" fill="#fff" stroke="#1A5FA8" strokeWidth="2" />)}
        {data.map((d, i) => <text key={i} x={pl + step * i + step / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#5B6577">{d.label}</text>)}
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- other pages */

function Reviews({ rows }: { rows: Review[] | null }) {
  if (!rows) return <p className="text-sm text-muted">Loading…</p>;
  if (!rows.length) return <Card><p className="text-sm text-muted">No reviews yet. After guests stay, their approved reviews appear here.</p></Card>;
  const avg = rows.reduce((s, r) => s + r.rating, 0) / rows.length;
  return (
    <div className="space-y-4">
      <Card><p className="flex items-center gap-2 text-ink"><Star className="h-6 w-6 fill-amber-400 text-amber-400" /><b className="text-2xl">{avg.toFixed(1)}</b><span className="text-muted">from {rows.length} review{rows.length === 1 ? '' : 's'}</span></p></Card>
      {rows.map((r, i) => (
        <Card key={i}>
          <div className="flex items-center justify-between"><b className="text-ink">{r.name}{r.country ? <span className="font-normal text-muted"> · {r.country}</span> : null}</b><span className="text-sm text-muted">{fmt(r.created_at.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
          <p className="mt-1 flex gap-0.5">{Array.from({ length: 5 }, (_, k) => <Star key={k} className={`h-4 w-4 ${k < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}</p>
          <p className="mt-2 text-sm text-ink-soft">{r.text}</p>
        </Card>
      ))}
    </div>
  );
}

function SettingsPage({ partner }: { partner: Partner }) {
  const rows: [string, string | null | number][] = [
    ['Business name', partner.business_name], ['Type', partner.kind], ['Owner', partner.owner_name], ['Email', partner.email], ['Phone', partner.phone], ['WhatsApp', partner.whatsapp],
    ['City', partner.city], ['Address', partner.address], ['PAN / VAT', partner.pan_vat], ['Commission', `${partner.commission_pct}%`],
  ];
  const bank: [string, string | null][] = [['Bank', partner.bank_name], ['Account name', partner.bank_account_name], ['Account number', partner.bank_account_number ? `•••• ${partner.bank_account_number.slice(-4)}` : null], ['Branch', partner.bank_branch]];
  const table = (r: [string, string | null | number][]) => <dl className="divide-y divide-line">{r.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold capitalize text-ink">{v ?? '—'}</dd></div>)}</dl>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Business details">{table(rows)}</Card>
      <Card title="Payout account">{table(bank)}<p className="mt-4 text-xs text-muted">To change business or bank details, message Partner Support — we verify changes before payouts.</p></Card>
    </div>
  );
}

function Support({ partner }: { partner: Partner }) {
  const msg = encodeURIComponent(`Namaste, I am from ${partner.business_name} (partner #MP-${partner.id.slice(0, 6).toUpperCase()}).`);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`} target="_blank" rel="noreferrer" className="rounded-xl border border-line bg-white p-5 hover:border-[#2A86D6]"><MessageCircle className="h-6 w-6 text-emerald-600" /><b className="mt-3 block text-ink">WhatsApp</b><span className="text-sm text-muted">{WHATSAPP_DISPLAY} · fastest reply</span></a>
      <a href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`Partner support: ${partner.business_name}`)}`} className="rounded-xl border border-line bg-white p-5 hover:border-[#2A86D6]"><HelpCircle className="h-6 w-6 text-[#1A5FA8]" /><b className="mt-3 block text-ink">Email</b><span className="text-sm text-muted">{CONTACT.email}</span></a>
    </div>
  );
}

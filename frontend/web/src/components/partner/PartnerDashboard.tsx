import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox, Building2, BedDouble, CalendarDays, Loader2, Check, X, Clock, Upload, Trash2, Plus, Pencil, Pause, Play, Send, ChevronLeft, ChevronRight,
  ExternalLink, Info, LayoutDashboard, Wallet, LogIn, Search, CircleAlert, CircleCheck, TrendingUp, Percent, MapPin,
} from 'lucide-react';
import {
  partnerBookings, respondToBooking, myListing, createListing, saveListing, uploadListingPhoto, submitListing, setListingPaused,
  listRooms, addRoom, updateRoom, deleteRoom, roomCalendar, setRoomDays,
  type Partner, type PartnerBooking, type Listing, type Room, type RoomInput, type CalendarDay,
} from '../../lib/partner';
import { errorText } from '../../lib/supabase';
import { Field, Box, inputCls, npr } from './ui';
import { Progress } from './PartnerGuide';
import PartnerWorkspace from './PartnerWorkspace';

/* ================================================================ shell
   Before the listing is live: the sign-up progress bar and the setup tabs.
   Once live (or paused): a full partner extranet — header, side menu, overview with numbers. */

type Tab = 'overview' | 'bookings' | 'calendar' | 'rooms' | 'listing' | 'earnings';
const MENU: { id: Tab; label: string; I: typeof Inbox }[] = [
  { id: 'overview', label: 'Overview', I: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', I: Inbox },
  { id: 'calendar', label: 'Calendar', I: CalendarDays },
  { id: 'rooms', label: 'Rooms & rates', I: BedDouble },
  { id: 'listing', label: 'Listing', I: Building2 },
  { id: 'earnings', label: 'Earnings', I: Wallet },
];
const SETUP: { id: Tab; label: string; I: typeof Inbox }[] = [
  { id: 'listing', label: 'My listing', I: Building2 },
  { id: 'rooms', label: 'Rooms & prices', I: BedDouble },
  { id: 'calendar', label: 'Calendar', I: CalendarDays },
  { id: 'bookings', label: 'Booking requests', I: Inbox },
];

export default function PartnerDashboard({ partner }: { partner: Partner }) {
  const canList = partner.kind === 'hotel' || partner.kind === 'homestay';
  const [listing, setListing] = useState<Listing | null | undefined>(canList ? undefined : null);
  const [bookings, setBookings] = useState<PartnerBooking[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab | null>(null);

  const reloadListing = useCallback(() => myListing(partner.id).then(setListing).catch((e) => { setError(errorText(e)); setListing(null); }), [partner.id]);
  const reloadBookings = useCallback(() => partnerBookings().then(setBookings).catch((e) => { setError(errorText(e)); setBookings([]); }), []);
  useEffect(() => {
    let alive = true;
    if (canList) myListing(partner.id).then((l) => alive && setListing(l)).catch((e) => { if (alive) { setError(errorText(e)); setListing(null); } });
    partnerBookings().then((r) => alive && setBookings(r)).catch((e) => { if (alive) { setError(errorText(e)); setBookings([]); } });
    return () => { alive = false; };
  }, [partner.id, canList]);

  if (listing === undefined) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  const live = !canList || listing?.status === 'live' || listing?.status === 'paused';

  /* ---------------- setting up: progress bar + setup tabs */
  if (!live) {
    const t = tab ?? 'listing';
    return (
      <div>
        <PartnerHead partner={partner} listing={listing} onChange={reloadListing} />
        <Progress at={3} />
        <nav className="mb-5 flex gap-2 overflow-x-auto pb-1" aria-label="Partner sections">
          {SETUP.map(({ id, label, I }) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-current={t === id ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${t === id ? 'bg-[#1A5FA8] text-white shadow' : 'bg-white text-ink ring-1 ring-line hover:ring-[#2A86D6]/50'}`}>
              <I className="h-4 w-4" /> {label}
            </button>
          ))}
        </nav>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
        <Section tab={t} partner={partner} listing={listing} canList={canList} bookings={bookings} reloadListing={reloadListing} reloadBookings={reloadBookings} go={setTab} />
      </div>
    );
  }

  /* ---------------- live hotel / homestay: full-screen partner extranet */
  if (canList && listing) {
    const togglePause = async () => { try { await setListingPaused(listing.slug, listing.status === 'live'); await reloadListing(); } catch (e) { setError(errorText(e)); } };
    return (
      <PartnerWorkspace
        partner={partner}
        listing={listing}
        bookings={bookings}
        onPauseToggle={togglePause}
        pages={{
          reservations: (q) => <Bookings key={q} rows={bookings} onDone={reloadBookings} initialQuery={q} />,
          inventory: <Rooms slug={listing.slug} />,
          rates: <Calendar slug={listing.slug} />,
          revenue: <Earnings partner={partner} rows={bookings} />,
          listing: <ListingEditor listing={listing} onChange={reloadListing} />,
        }}
      />
    );
  }

  /* ---------------- live transport / trek partner (no listing): simple extranet */
  const t = tab ?? 'overview';
  const pending = (bookings ?? []).filter((b) => b.partner_status === 'pending').length;
  return (
    <div>
      <PartnerHead partner={partner} listing={listing} onChange={reloadListing} />
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Partner menu" className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:flex-col lg:self-start lg:overflow-visible lg:rounded-2xl lg:bg-white lg:p-2 lg:shadow-card lg:ring-1 lg:ring-line">
          {MENU.filter((m) => canList || m.id === 'overview' || m.id === 'bookings' || m.id === 'earnings').map(({ id, label, I }) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-current={t === id ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${t === id ? 'bg-[#1A5FA8] text-white shadow' : 'bg-white text-ink ring-1 ring-line hover:bg-[#EEF6FD] lg:ring-0'}`}>
              <I className="h-4 w-4" /> <span className="flex-1 text-left">{label}</span>
              {id === 'bookings' && pending > 0 && <span className={`rounded-full px-1.5 text-xs font-bold ${t === id ? 'bg-white text-[#1A5FA8]' : 'bg-red-600 text-white'}`}>{pending}</span>}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
          <Section tab={t} partner={partner} listing={listing} canList={canList} bookings={bookings} reloadListing={reloadListing} reloadBookings={reloadBookings} go={setTab} />
        </div>
      </div>
    </div>
  );
}

function Section({ tab, partner, listing, canList, bookings, reloadListing, reloadBookings, go }: {
  tab: Tab; partner: Partner; listing: Listing | null; canList: boolean; bookings: PartnerBooking[] | null;
  reloadListing: () => void; reloadBookings: () => void; go: (t: Tab) => void;
}) {
  if (tab === 'overview') return <Overview partner={partner} listing={listing} bookings={bookings} onBookingDone={reloadBookings} go={go} />;
  if (tab === 'bookings') return <Bookings rows={bookings} onDone={reloadBookings} />;
  if (tab === 'earnings') return <Earnings partner={partner} rows={bookings} />;
  if (!canList) return <Box title="Listings are for hotels and homestays"><p className="text-ink-soft">Your partner account is for {partner.kind === 'cab' ? 'transport' : 'trekking'}. Our team assigns you bookings directly and you will see them under Bookings.</p></Box>;
  if (!listing) return <CreateListing partner={partner} onCreated={reloadListing} />;
  if (tab === 'listing') return <ListingEditor listing={listing} onChange={reloadListing} />;
  if (tab === 'rooms') return <Rooms slug={listing.slug} />;
  return <Calendar slug={listing.slug} />;
}

/* ---------------------------------------------------------------- property header */

const STATUS_PILL: Record<Listing['status'], string> = {
  draft: 'bg-slate-100 text-slate-700', pending: 'bg-amber-100 text-amber-800', live: 'bg-emerald-100 text-emerald-800', rejected: 'bg-red-100 text-red-800', paused: 'bg-slate-200 text-slate-800',
};
const STATUS_NAME: Record<Listing['status'], string> = { draft: 'Draft', pending: 'In review', live: 'Live', rejected: 'Changes needed', paused: 'Paused' };

function PartnerHead({ partner, listing, onChange }: { partner: Partner; listing: Listing | null; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pause = async (paused: boolean) => {
    if (!listing) return;
    setBusy(true); setError('');
    try { await setListingPaused(listing.slug, paused); onChange(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const cover = listing?.images?.[0];
  return (
    <div className="mb-6 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line sm:p-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EEF6FD] sm:h-20 sm:w-20">
          {cover ? <img src={cover} alt="" className="h-full w-full object-cover" /> : <Building2 className="m-auto mt-5 h-7 w-7 text-[#1A5FA8]" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-xl font-bold text-ink sm:text-2xl">{listing?.name || partner.business_name}</h2>
            {listing && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_PILL[listing.status]}`}>{listing.status === 'live' && <i className="h-1.5 w-1.5 rounded-full bg-emerald-600" />}{STATUS_NAME[listing.status]}</span>}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {(listing?.city || partner.city) && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{listing?.city || partner.city}</span>}
            <span className="capitalize">{partner.kind}</span>
            <span className="inline-flex items-center gap-1"><Percent className="h-3.5 w-3.5" />{partner.commission_pct}% commission</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {listing?.status === 'live' && <Link to={`/book/${listing.slug}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40 hover:bg-[#EEF6FD]"><ExternalLink className="h-4 w-4" /> View on website</Link>}
          {listing?.status === 'live' && <button type="button" disabled={busy} onClick={() => pause(true)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-slate-50 disabled:opacity-60"><Pause className="h-4 w-4" /> Pause bookings</button>}
          {listing?.status === 'paused' && <button type="button" disabled={busy} onClick={() => pause(false)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60"><Play className="h-4 w-4" /> Resume bookings</button>}
        </div>
      </div>
      {listing?.status === 'paused' && <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">Your property is hidden from travellers until you resume bookings.</p>}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- numbers */

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const isConfirmed = (b: PartnerBooking) => b.partner_status === 'accepted' && b.status !== 'cancelled';

function Kpi({ label, value, sub, I, tone, onClick }: { label: string; value: ReactNode; sub?: string; I: typeof Inbox; tone: string; onClick?: () => void }) {
  const body = (
    <>
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><I className="h-5 w-5" /></span>
      <span className="mt-3 block text-sm font-semibold text-muted">{label}</span>
      <span className="mt-0.5 block text-2xl font-bold text-ink">{value}</span>
      {sub && <span className="mt-0.5 block text-xs text-muted">{sub}</span>}
    </>
  );
  const cls = 'block rounded-2xl bg-white p-5 text-left shadow-card ring-1 ring-line';
  return onClick ? <button type="button" onClick={onClick} className={`${cls} transition hover:ring-[#2A86D6]/50`}>{body}</button> : <div className={cls}>{body}</div>;
}

function useOccupancy(slug: string | undefined) {
  const [state, setState] = useState<{ pct: number | null; strip: { name: string; days: CalendarDay[] }[] }>({ pct: null, strip: [] });
  useEffect(() => {
    if (!slug) return;
    let alive = true;
    (async () => {
      const rooms = await listRooms(slug);
      const from = day(addDays(0)), to30 = day(addDays(29));
      const cal = await Promise.all(rooms.map((r) => roomCalendar(r.id, from, to30).then((d) => ({ name: r.name, days: d }))));
      let booked = 0, open = 0;
      for (const c of cal) for (const d of c.days) if (!d.closed) { booked += Math.min(d.booked, d.units); open += d.units; }
      if (alive) setState({ pct: open ? Math.round((booked / open) * 100) : null, strip: cal.map((c) => ({ name: c.name, days: c.days.slice(0, 14) })) });
    })().catch(() => alive && setState({ pct: null, strip: [] }));
    return () => { alive = false; };
  }, [slug]);
  return state;
}

function Overview({ partner, listing, bookings, onBookingDone, go }: { partner: Partner; listing: Listing | null; bookings: PartnerBooking[] | null; onBookingDone: () => void; go: (t: Tab) => void }) {
  const occ = useOccupancy(listing?.slug);
  if (!bookings) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  const today = day(addDays(0)), in7 = day(addDays(7));
  const monthKey = today.slice(0, 7);
  const pending = bookings.filter((b) => b.partner_status === 'pending');
  const upcoming = bookings.filter((b) => isConfirmed(b) && b.start_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const arrivals7 = upcoming.filter((b) => b.start_date <= in7);
  const month = bookings.filter((b) => isConfirmed(b) && b.start_date.slice(0, 7) === monthKey);
  const gross = month.reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const commission = month.reduce((s, b) => s + (b.commission_npr ?? 0), 0);
  const atProperty = month.filter((b) => b.pay_at_property).reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const health = listing ? [
    { ok: (listing.images?.length ?? 0) >= 5, text: `${listing.images?.length ?? 0} photos`, tip: 'Listings with 5+ photos get more bookings' },
    { ok: (listing.description?.length ?? 0) >= 150, text: 'Detailed description', tip: 'Write 150+ characters about the rooms, food and views' },
    { ok: (listing.amenities?.length ?? 0) >= 5, text: `${listing.amenities?.length ?? 0} amenities`, tip: 'Add at least 5 amenities' },
    { ok: !!listing.check_in_time && !!listing.check_out_time, text: 'Check-in / check-out times', tip: 'Set your check-in and check-out times' },
    { ok: !!listing.house_rules, text: 'House rules', tip: 'Add a few house rules' },
  ] : [];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Needs your reply" value={pending.length} sub={pending.length ? 'Reply within 2 hours' : 'All caught up'} I={CircleAlert} tone={pending.length ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'} onClick={() => go('bookings')} />
        <Kpi label="Arrivals, next 7 days" value={arrivals7.length} sub={`${upcoming.length} upcoming in total`} I={LogIn} tone="bg-[#EEF6FD] text-[#1A5FA8]" />
        <Kpi label="Booked this month" value={npr(gross)} sub={`${month.length} booking(s)`} I={TrendingUp} tone="bg-violet-50 text-violet-700" onClick={() => go('earnings')} />
        <Kpi label="Occupancy, next 30 days" value={occ.pct == null ? '–' : `${occ.pct}%`} sub="Rooms booked vs open" I={BedDouble} tone="bg-amber-50 text-amber-700" onClick={() => go('calendar')} />
      </div>

      <Box title="Action needed" sub={pending.length ? 'Accept or decline before the timer runs out. Late requests go to our team.' : undefined}>
        {pending.length === 0 ? <p className="flex items-center gap-2 text-ink-soft"><CircleCheck className="h-5 w-5 text-emerald-600" /> No booking requests waiting. New requests appear here.</p>
          : <ul className="space-y-3">{pending.map((b) => <BookingCard key={b.id} b={b} onDone={onBookingDone} />)}</ul>}
      </Box>

      <div className="grid gap-6 xl:grid-cols-2">
        <Box title="Upcoming arrivals" right={<button type="button" onClick={() => go('bookings')} className="text-sm font-semibold text-[#1A5FA8] hover:underline">All bookings</button>}>
          {upcoming.length === 0 ? <p className="text-muted">No confirmed arrivals yet.</p> : (
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-14 shrink-0 rounded-lg bg-[#EEF6FD] py-1 text-center text-[#1A5FA8]"><b className="block text-lg leading-tight">{b.start_date.slice(8)}</b><span className="text-[11px] font-semibold uppercase">{new Date(`${b.start_date}T00:00:00`).toLocaleDateString('en-GB', { month: 'short' })}</span></span>
                  <span className="min-w-0 flex-1"><b className="block truncate text-ink">{b.guest_name}</b><span className="text-sm text-muted">{b.nights ?? '–'} night(s) · {b.rooms_count} × {b.room_name || 'room'} · {b.guests} guest(s)</span></span>
                  <span className="text-right text-sm"><b className="block text-ink">{npr(b.total_npr)}</b><span className="text-muted">{b.pay_at_property ? 'Pay at property' : 'Paid online'}</span></span>
                </li>
              ))}
            </ul>
          )}
        </Box>

        <Box title="This month" sub={new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} right={<button type="button" onClick={() => go('earnings')} className="text-sm font-semibold text-[#1A5FA8] hover:underline">Earnings</button>}>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Booking value</dt><dd className="font-semibold text-ink">{npr(gross)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Mountain Planet commission ({partner.commission_pct}%)</dt><dd className="font-semibold text-ink">− {npr(commission)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2.5"><dt className="font-bold text-ink">Your earnings</dt><dd className="text-lg font-bold text-emerald-700">{npr(gross - commission)}</dd></div>
            <div className="flex justify-between text-xs"><dt className="text-muted">Of which guests pay at the property</dt><dd className="text-muted">{npr(atProperty)}</dd></div>
          </dl>
        </Box>
      </div>

      {occ.strip.length > 0 && (
        <Box title="Availability, next 14 days" right={<button type="button" onClick={() => go('calendar')} className="text-sm font-semibold text-[#1A5FA8] hover:underline">Open calendar</button>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-1 text-center text-xs">
              <thead><tr><th className="w-40 text-left font-semibold text-muted">Room</th>{occ.strip[0].days.map((d) => <th key={d.day} className="font-semibold text-muted">{new Date(`${d.day}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'narrow' })}<br />{Number(d.day.slice(8))}</th>)}</tr></thead>
              <tbody>
                {occ.strip.map((r) => (
                  <tr key={r.name}>
                    <td className="truncate pr-2 text-left text-sm font-semibold text-ink">{r.name}</td>
                    {r.days.map((d) => {
                      const free = d.units - d.booked;
                      const cls = d.closed ? 'bg-red-50 text-red-700' : free <= 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-800';
                      return <td key={d.day} className={`rounded-md py-1.5 font-semibold ${cls}`} title={d.closed ? 'Closed' : `${free} of ${d.units} free · NPR ${d.price_npr}`}>{d.closed ? '×' : free <= 0 ? 'Full' : free}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted">Numbers show rooms still free. × closed · Full = fully booked.</p>
        </Box>
      )}

      {health.length > 0 && (
        <Box title="Listing health" sub={`${health.filter((h) => h.ok).length} of ${health.length} done · complete listings get more bookings`} right={<button type="button" onClick={() => go('listing')} className="text-sm font-semibold text-[#1A5FA8] hover:underline">Edit listing</button>}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {health.map((h) => (
              <li key={h.text} className="flex items-start gap-2 text-sm">
                {h.ok ? <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
                <span><b className="text-ink">{h.text}</b>{!h.ok && <span className="block text-muted">{h.tip}</span>}</span>
              </li>
            ))}
          </ul>
        </Box>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- bookings */

type Filter = 'all' | 'pending' | 'upcoming' | 'past' | 'declined';
function Bookings({ rows, onDone, initialQuery = '' }: { rows: PartnerBooking[] | null; onDone: () => void; initialQuery?: string }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState(initialQuery);
  if (!rows) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  const today = day(addDays(0));
  const match = (b: PartnerBooking) => {
    if (filter === 'pending' && b.partner_status !== 'pending') return false;
    if (filter === 'upcoming' && !(isConfirmed(b) && b.end_date >= today)) return false;
    if (filter === 'past' && !(isConfirmed(b) && b.end_date < today)) return false;
    if (filter === 'declined' && !(b.partner_status === 'declined' || b.status === 'cancelled')) return false;
    const s = q.trim().toLowerCase();
    return !s || b.guest_name.toLowerCase().includes(s) || b.reference.toLowerCase().includes(s);
  };
  const count = (f: Filter) => rows.filter((b) => f === 'all' || (f === 'pending' ? b.partner_status === 'pending' : f === 'upcoming' ? isConfirmed(b) && b.end_date >= today : f === 'past' ? isConfirmed(b) && b.end_date < today : b.partner_status === 'declined' || b.status === 'cancelled')).length;
  const list = rows.filter(match);
  const FILTERS: { id: Filter; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'pending', label: 'Needs reply' }, { id: 'upcoming', label: 'Upcoming' }, { id: 'past', label: 'Completed' }, { id: 'declined', label: 'Declined / cancelled' }];
  return (
    <Box title="Bookings" sub="Accept or decline new requests within 2 hours. Guest phone and email show once you accept.">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${filter === f.id ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : 'bg-white text-ink ring-line'}`}>{f.label} <span className="opacity-70">{count(f.id)}</span></button>
        ))}
        <label className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Guest name or reference" className={`${inputCls} mt-0 h-10 pl-9`} />
        </label>
      </div>
      {list.length === 0 ? <p className="text-muted">No bookings here.</p> : <ul className="space-y-3">{list.map((b) => <BookingCard key={b.id} b={b} onDone={onDone} />)}</ul>}
    </Box>
  );
}

/* ---------------------------------------------------------------- earnings */

function Earnings({ partner, rows }: { partner: Partner; rows: PartnerBooking[] | null }) {
  const months = useMemo(() => {
    const m = new Map<string, { n: number; nights: number; gross: number; commission: number; property: number }>();
    for (const b of rows ?? []) {
      if (!isConfirmed(b)) continue;
      const k = b.start_date.slice(0, 7);
      const x = m.get(k) ?? { n: 0, nights: 0, gross: 0, commission: 0, property: 0 };
      x.n++; x.nights += b.nights ?? 0; x.gross += b.total_npr ?? 0; x.commission += b.commission_npr ?? 0; if (b.pay_at_property) x.property += b.total_npr ?? 0;
      m.set(k, x);
    }
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [rows]);
  if (!rows) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  const total = months.reduce((s, [, x]) => ({ gross: s.gross + x.gross, commission: s.commission + x.commission }), { gross: 0, commission: 0 });
  const label = (k: string) => new Date(`${k}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Total booking value" value={npr(total.gross)} I={TrendingUp} tone="bg-violet-50 text-violet-700" />
        <Kpi label={`Commission (${partner.commission_pct}%)`} value={npr(total.commission)} I={Percent} tone="bg-amber-50 text-amber-700" />
        <Kpi label="Your earnings" value={npr(total.gross - total.commission)} I={Wallet} tone="bg-emerald-50 text-emerald-700" />
      </div>
      <Box title="By month" sub="Confirmed bookings, by arrival month.">
        {months.length === 0 ? <p className="text-muted">No confirmed bookings yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-line text-left text-muted"><th className="py-2 font-semibold">Month</th><th className="py-2 text-right font-semibold">Bookings</th><th className="py-2 text-right font-semibold">Nights</th><th className="py-2 text-right font-semibold">Booking value</th><th className="py-2 text-right font-semibold">Commission</th><th className="py-2 text-right font-semibold">Your earnings</th></tr></thead>
              <tbody>
                {months.map(([k, x]) => (
                  <tr key={k} className="border-b border-line last:border-0">
                    <td className="py-2.5 font-semibold text-ink">{label(k)}</td>
                    <td className="py-2.5 text-right">{x.n}</td>
                    <td className="py-2.5 text-right">{x.nights}</td>
                    <td className="py-2.5 text-right">{npr(x.gross)}</td>
                    <td className="py-2.5 text-right text-muted">− {npr(x.commission)}</td>
                    <td className="py-2.5 text-right font-bold text-emerald-700">{npr(x.gross - x.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">When guests pay at the property you collect the full amount and settle the commission with Mountain Planet. Online payments are paid out to you minus commission.</p>
      </Box>
    </div>
  );
}

/* ---------------------------------------------------------------- booking card */

const fmtDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function BookingCard({ b, onDone }: { b: PartnerBooking; onDone: () => void }) {
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(t); }, []);
  const act = async (accept: boolean) => {
    if (!accept && note.trim().length < 3) { setError('Please tell the guest why (for example: fully booked on these dates).'); return; }
    setBusy(true); setError('');
    try { await respondToBooking(b.id, accept, accept ? undefined : note.trim()); onDone(); } catch (e) { setError(errorText(e)); setBusy(false); }
  };
  const left = b.partner_deadline ? Math.round((new Date(b.partner_deadline).getTime() - now) / 60000) : null;
  const badge = { pending: 'bg-amber-100 text-amber-800', accepted: 'bg-emerald-100 text-emerald-800', declined: 'bg-red-100 text-red-800' }[b.partner_status];
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <b className="text-ink">{b.guest_name}</b> <span className="text-sm text-muted">· {b.reference}</span>
          <p className="mt-0.5 text-sm text-ink-soft">{fmtDate(b.start_date)} → {fmtDate(b.end_date)} · {b.nights ?? '–'} night(s) · {b.rooms_count} × {b.room_name || 'room'} · {b.guests} guest(s)</p>
          <p className="mt-0.5 text-sm text-ink-soft">Total {npr(b.total_npr)} · our commission {npr(b.commission_npr)}{b.pay_at_property ? ' · guest pays at property' : ''}</p>
          {b.partner_status !== 'pending' && (b.guest_phone || b.guest_email) && <p className="mt-0.5 text-sm text-ink-soft">{[b.guest_phone, b.guest_email].filter(Boolean).join(' · ')}</p>}
          {b.notes && <p className="mt-1 text-sm italic text-ink-soft">“{b.notes}”</p>}
          {b.partner_note && <p className="mt-1 text-sm text-ink-soft">Your note: {b.partner_note}</p>}
        </div>
        <span className={`rounded-md px-2 py-0.5 text-xs font-bold capitalize ${badge}`}>{b.partner_status}</span>
      </div>
      {b.partner_status === 'pending' && (
        <div className="mt-3 border-t border-dashed border-line pt-3">
          {left != null && <p className={`mb-2 inline-flex items-center gap-1 text-sm font-semibold ${left < 30 ? 'text-red-700' : 'text-amber-700'}`}><Clock className="h-4 w-4" />{left > 0 ? `${Math.floor(left / 60)}h ${left % 60}m left to reply` : 'Reply time has passed'}</p>}
          {declining && <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Reason for the guest" className={`${inputCls} mb-2 h-20 py-2`} />}
          {error && <p role="alert" className="mb-2 text-sm font-semibold text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {!declining && <button type="button" disabled={busy} onClick={() => act(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"><Check className="h-4 w-4" /> Accept</button>}
            {!declining && <button type="button" disabled={busy} onClick={() => setDeclining(true)} className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold text-red-700 ring-1 ring-red-200 hover:bg-red-50"><X className="h-4 w-4" /> Decline</button>}
            {declining && <button type="button" disabled={busy} onClick={() => act(false)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Send decline</button>}
            {declining && <button type="button" onClick={() => setDeclining(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line">Back</button>}
          </div>
        </div>
      )}
    </li>
  );
}

/* ---------------------------------------------------------------- listing */

function CreateListing({ partner, onCreated }: { partner: Partner; onCreated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => { setBusy(true); setError(''); try { await createListing(partner); onCreated(); } catch (e) { setError(errorText(e)); setBusy(false); } };
  return (
    <Box title="Create your listing" sub="Your listing is the page travellers see on the website and in the app.">
      <p className="text-ink-soft">We will start it with your business details. Then add photos, a description and your rooms, and send it to us for a quick check.</p>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      <button type="button" onClick={go} disabled={busy} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1A5FA8] px-5 py-3 font-bold text-white disabled:opacity-60"><Plus className="h-4 w-4" />{busy ? 'Creating…' : 'Create listing'}</button>
    </Box>
  );
}

const AMENITIES = ['Wi-Fi', 'Hot water', 'Parking', 'Restaurant', 'Mountain view', 'Lake view', 'Garden', 'Airport pickup', 'Laundry', 'Room service', 'Heating', 'Air conditioning', 'Power backup', 'Family rooms', 'Yoga', 'Pool'];
const STATUS: Record<Listing['status'], { label: string; cls: string; text: string }> = {
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700', text: 'Not visible yet. Finish the details and send it for review.' },
  pending: { label: 'In review', cls: 'bg-amber-100 text-amber-800', text: 'Our team is checking your listing.' },
  live: { label: 'Live', cls: 'bg-emerald-100 text-emerald-800', text: 'Travellers can see and book your rooms.' },
  rejected: { label: 'Changes needed', cls: 'bg-red-100 text-red-800', text: 'Please fix the points below and send again.' },
  paused: { label: 'Paused', cls: 'bg-slate-200 text-slate-800', text: 'Hidden from travellers until you resume.' },
};

function ListingEditor({ listing, onChange }: { listing: Listing; onChange: () => void }) {
  const [f, setF] = useState<Listing>(listing);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const editable = listing.status === 'draft' || listing.status === 'rejected' || listing.status === 'live' || listing.status === 'paused';
  const st = STATUS[listing.status];
  const set = <K extends keyof Listing>(k: K, v: Listing[K]) => setF((x) => ({ ...x, [k]: v }));

  const run = async (label: string, fn: () => Promise<unknown>, after?: string) => {
    setBusy(label); setError(''); setMsg('');
    try { await fn(); if (after) setMsg(after); onChange(); } catch (e) { setError(errorText(e)); } finally { setBusy(''); }
  };
  const save = () => run('save', () => saveListing(listing.slug, f), 'Saved');
  const photos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []); e.target.value = '';
    if (!files.length) return;
    setBusy('photo'); setError('');
    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadListingPhoto(file));
      const images = [...f.images, ...urls].slice(0, 20);
      set('images', images); await saveListing(listing.slug, { images });
    } catch (x) { setError(errorText(x)); } finally { setBusy(''); }
  };
  const dropPhoto = async (i: number) => { const images = f.images.filter((_, k) => k !== i); set('images', images); await run('save', () => saveListing(listing.slug, { images })); };
  const cover = async (i: number) => { const images = [f.images[i], ...f.images.filter((_, k) => k !== i)]; set('images', images); await run('save', () => saveListing(listing.slug, { images })); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
        <div>
          <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${st.cls}`}>{st.label}</span>
          <p className="mt-1.5 text-ink-soft">{st.text}</p>
          {listing.review_note && (listing.status === 'rejected' || listing.status === 'draft') && <p className="mt-1 text-sm font-semibold text-red-700">Note from our team: {listing.review_note}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {listing.status === 'live' && <Link to={`/book/${listing.slug}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40"><ExternalLink className="h-4 w-4" /> View page</Link>}
          {(listing.status === 'draft' || listing.status === 'rejected') && <button type="button" disabled={!!busy} onClick={() => run('submit', async () => { await saveListing(listing.slug, f); await submitListing(listing.slug); }, 'Sent for review')} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"><Send className="h-4 w-4" />{busy === 'submit' ? 'Sending…' : 'Send for review'}</button>}
          {listing.status === 'live' && <button type="button" disabled={!!busy} onClick={() => run('pause', () => setListingPaused(listing.slug, true))} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line"><Pause className="h-4 w-4" /> Pause</button>}
          {listing.status === 'paused' && <button type="button" disabled={!!busy} onClick={() => run('pause', () => setListingPaused(listing.slug, false))} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white"><Play className="h-4 w-4" /> Resume</button>}
        </div>
      </div>
      {(listing.status === 'draft' || listing.status === 'rejected') && (
        <p className="flex items-start gap-2 text-sm text-ink-soft"><Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2A86D6]" />To send it for review you need at least 3 photos, a description of 40 characters or more, and at least one room.</p>
      )}
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{msg}</p>}

      <Box title="Photos" sub={`${f.images.length} of 20 · the first photo is the cover. JPG, PNG or WebP up to 5 MB.`}
        right={editable && <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40 hover:bg-[#EEF6FD]">{busy === 'photo' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={photos} disabled={!!busy} /></label>}>
        {f.images.length === 0 ? <p className="text-muted">No photos yet.</p> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {f.images.map((src, i) => (
              <li key={src} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-[#EEF6FD]">
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded bg-white/95 px-1.5 py-0.5 text-[11px] font-bold text-ink">Cover</span>}
                {editable && (
                  <span className="absolute bottom-2 right-2 flex gap-1">
                    {i > 0 && <button type="button" onClick={() => cover(i)} className="rounded bg-white/95 px-2 py-1 text-[11px] font-bold text-ink">Make cover</button>}
                    <button type="button" onClick={() => dropPhoto(i)} aria-label="Remove photo" className="rounded bg-white/95 p-1 text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Box>

      <Box title="Details">
        <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} /></Field>
          <Field label="City"><input className={inputCls} value={f.city} onChange={(e) => set('city', e.target.value)} maxLength={80} /></Field>
          <Field label="Address" wide><input className={inputCls} value={f.address} onChange={(e) => set('address', e.target.value)} maxLength={240} /></Field>
          <Field label="Description" wide><textarea className={`${inputCls} h-32 py-3`} value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={4000} /><span className="mt-1 block text-xs font-normal text-muted">{f.description.length} characters (at least 40)</span></Field>
          {listing.kind === 'hotel' && (
            <Field label="Star rating"><select className={inputCls} value={f.star_rating ?? ''} onChange={(e) => set('star_rating', e.target.value ? Number(e.target.value) : null)}><option value="">Not rated</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star</option>)}</select></Field>
          )}
          <Field label="Check-in time"><input type="time" className={inputCls} value={f.check_in_time?.slice(0, 5) ?? ''} onChange={(e) => set('check_in_time', e.target.value || null)} /></Field>
          <Field label="Check-out time"><input type="time" className={inputCls} value={f.check_out_time?.slice(0, 5) ?? ''} onChange={(e) => set('check_out_time', e.target.value || null)} /></Field>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[#1A5FA8]" checked={f.free_cancellation} onChange={(e) => set('free_cancellation', e.target.checked)} /> Free cancellation</label>
          <Field label="House rules (optional)" wide><textarea className={`${inputCls} h-24 py-3`} value={f.house_rules ?? ''} onChange={(e) => set('house_rules', e.target.value || null)} maxLength={2000} /></Field>
          <div className="sm:col-span-2">
            <p className="text-sm font-semibold text-ink">Amenities</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const on = f.amenities.includes(a);
                return <button type="button" key={a} aria-pressed={on} onClick={() => set('amenities', on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${on ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : 'bg-white text-ink ring-line'}`}>{a}</button>;
              })}
            </div>
          </div>
        </fieldset>
        {editable && <button type="button" onClick={save} disabled={!!busy} className="mt-5 rounded-xl bg-[#1A5FA8] px-5 py-2.5 font-bold text-white hover:bg-[#164f8d] disabled:opacity-60">{busy === 'save' ? 'Saving…' : 'Save changes'}</button>}
      </Box>
    </div>
  );
}

/* ---------------------------------------------------------------- rooms */

const EMPTY_ROOM: RoomInput = { name: '', description: '', max_guests: 2, beds: '1 double bed', units: 1, price_npr: 3000, breakfast_included: false, amenities: [], images: [] };

function Rooms({ slug }: { slug: string }) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [edit, setEdit] = useState<{ id?: string; r: RoomInput } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => listRooms(slug).then(setRooms).catch((e) => { setError(errorText(e)); setRooms([]); }), [slug]);
  useEffect(() => {
    let alive = true;
    listRooms(slug).then((r) => alive && setRooms(r)).catch((e) => { if (alive) { setError(errorText(e)); setRooms([]); } });
    return () => { alive = false; };
  }, [slug]);

  const save = async () => {
    if (!edit) return;
    const r = edit.r;
    if (r.name.trim().length < 2) { setError('Please give the room a name.'); return; }
    if (r.price_npr < 100) { setError('Price must be at least NPR 100.'); return; }
    setBusy(true); setError('');
    try {
      const row = { ...r, name: r.name.trim(), description: r.description?.trim() || null, beds: r.beds?.trim() || null };
      if (edit.id) await updateRoom(edit.id, row); else await addRoom(slug, row, rooms?.length ?? 0);
      setEdit(null); await load();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const del = async (id: string) => {
    if (!window.confirm('Delete this room type?')) return;
    try { await deleteRoom(id); await load(); } catch (e) { setError(errorText(e)); }
  };
  const setR = <K extends keyof RoomInput>(k: K, v: RoomInput[K]) => setEdit((e) => (e ? { ...e, r: { ...e.r, [k]: v } } : e));

  if (!rooms) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  return (
    <Box title="Rooms & prices" sub="Each room type has a normal price per night. Change prices for single dates in the Calendar."
      right={!edit && <button type="button" onClick={() => setEdit({ r: { ...EMPTY_ROOM } })} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A5FA8] px-3 py-2 text-sm font-bold text-white"><Plus className="h-4 w-4" /> Add room type</button>}>
      {error && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{error}</p>}
      {edit && (
        <div className="mb-5 rounded-xl border border-[#2A86D6]/40 bg-[#F5FAFF] p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Room name"><input className={inputCls} value={edit.r.name} onChange={(e) => setR('name', e.target.value)} maxLength={80} placeholder="e.g. Deluxe Mountain View" /></Field>
            <Field label="Beds"><input className={inputCls} value={edit.r.beds ?? ''} onChange={(e) => setR('beds', e.target.value)} maxLength={80} /></Field>
            <Field label="Price per night (NPR)"><input type="number" min={100} max={10000000} className={inputCls} value={edit.r.price_npr} onChange={(e) => setR('price_npr', Number(e.target.value))} /></Field>
            <Field label="How many rooms of this type"><input type="number" min={1} max={500} className={inputCls} value={edit.r.units} onChange={(e) => setR('units', Number(e.target.value))} /></Field>
            <Field label="Max guests per room"><input type="number" min={1} max={20} className={inputCls} value={edit.r.max_guests} onChange={(e) => setR('max_guests', Number(e.target.value))} /></Field>
            <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold text-ink"><input type="checkbox" className="h-4 w-4 accent-[#1A5FA8]" checked={edit.r.breakfast_included} onChange={(e) => setR('breakfast_included', e.target.checked)} /> Breakfast included</label>
            <Field label="Description (optional)" wide><textarea className={`${inputCls} h-20 py-2`} value={edit.r.description ?? ''} onChange={(e) => setR('description', e.target.value)} maxLength={1000} /></Field>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={save} disabled={busy} className="rounded-lg bg-[#1A5FA8] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save room'}</button>
            <button type="button" onClick={() => setEdit(null)} className="rounded-lg px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line">Cancel</button>
          </div>
        </div>
      )}
      {rooms.length === 0 ? !edit && <p className="text-muted">No rooms yet. Add your first room type.</p> : (
        <ul className="divide-y divide-line">
          {rooms.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <b className="text-ink">{r.name}</b>
                <p className="text-sm text-muted">{r.units} room(s) · up to {r.max_guests} guests{r.beds ? ` · ${r.beds}` : ''}{r.breakfast_included ? ' · breakfast' : ''}</p>
              </div>
              <b className="text-ink">{npr(r.price_npr)}<span className="text-sm font-normal text-muted"> / night</span></b>
              <button type="button" aria-label={`Edit ${r.name}`} onClick={() => setEdit({ id: r.id, r: { name: r.name, description: r.description, max_guests: r.max_guests, beds: r.beds, units: r.units, price_npr: r.price_npr, breakfast_included: r.breakfast_included, amenities: r.amenities, images: r.images } })} className="rounded-lg p-2 text-ink ring-1 ring-line hover:bg-[#EEF6FD]"><Pencil className="h-4 w-4" /></button>
              <button type="button" aria-label={`Delete ${r.name}`} onClick={() => del(r.id)} className="rounded-lg p-2 text-red-700 ring-1 ring-red-200 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

/* ---------------------------------------------------------------- calendar */

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Calendar({ slug }: { slug: string }) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [room, setRoom] = useState('');
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [days, setDays] = useState<CalendarDay[] | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    listRooms(slug).then((r) => { if (alive) { setRooms(r); setRoom((x) => x || r[0]?.id || ''); } }).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [slug]);

  const from = iso(month);
  const to = iso(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const load = useCallback(() => (room ? roomCalendar(room, from, to).then(setDays).catch((e) => setError(errorText(e))) : Promise.resolve()), [room, from, to]);
  useEffect(() => {
    if (!room) return;
    let alive = true;
    roomCalendar(room, from, to).then((d) => alive && setDays(d)).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [room, from, to]);

  const byDay = useMemo(() => new Map((days ?? []).map((d) => [d.day, d])), [days]);
  const today = iso(new Date());
  const lead = (month.getDay() + 6) % 7; // Monday first
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  const shift = (n: number) => { setSel([]); setDays(null); setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1)); };
  const toggle = (d: string) => setSel((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d]));

  const apply = async (change: Parameters<typeof setRoomDays>[2]) => {
    if (!sel.length) return;
    setBusy(true); setError('');
    try { await setRoomDays(room, sel, change); setSel([]); setPrice(''); await load(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  if (!rooms) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  if (!rooms.length) return <Box title="Calendar"><p className="text-muted">Add a room type first, then you can open, close and price single dates here.</p></Box>;
  const thisMonth = new Date(); thisMonth.setDate(1); thisMonth.setHours(0, 0, 0, 0);

  return (
    <Box title="Calendar" sub="Tap dates to select them, then close them, open them or set a special price."
      right={<select aria-label="Room type" className={`${inputCls} mt-0 w-auto`} value={room} onChange={(e) => { setRoom(e.target.value); setSel([]); setDays(null); }}>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={month <= thisMonth} onClick={() => shift(-1)} className="rounded-lg p-2 ring-1 ring-line disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
        <b className="text-ink">{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>
        <button type="button" aria-label="Next month" onClick={() => shift(1)} className="rounded-lg p-2 ring-1 ring-line"><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="py-1">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const info = byDay.get(d);
          const past = d < today;
          const on = sel.includes(d);
          const full = info && info.booked >= info.units;
          const cls = past ? 'bg-slate-50 text-slate-300' : on ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : info?.closed ? 'bg-red-50 text-red-800 ring-red-200' : full ? 'bg-amber-50 text-amber-800 ring-amber-200' : info?.special ? 'bg-violet-50 text-violet-800 ring-violet-200' : 'bg-white text-ink ring-line hover:ring-[#2A86D6]';
          return (
            <button key={d} type="button" disabled={past || !info} onClick={() => toggle(d)} aria-pressed={on}
              className={`flex min-h-[64px] flex-col items-start rounded-lg p-1.5 text-left ring-1 transition sm:min-h-[76px] sm:p-2 ${cls}`}>
              <b className="text-sm">{Number(d.slice(8))}</b>
              {info && !past && <span className="mt-auto text-[10px] leading-tight sm:text-[11px]">{info.closed ? 'Closed' : <>{Math.round(info.price_npr).toLocaleString()}<br />{info.units - info.booked}/{info.units} free</>}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded bg-red-100 ring-1 ring-red-200" /> Closed</span>
        <span className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded bg-violet-100 ring-1 ring-violet-200" /> Special price</span>
        <span className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded bg-amber-100 ring-1 ring-amber-200" /> Fully booked</span>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      {sel.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl bg-[#F5FAFF] p-4 ring-1 ring-[#2A86D6]/30">
          <span className="w-full text-sm font-semibold text-ink">{sel.length} date(s) selected</span>
          <button type="button" disabled={busy} onClick={() => apply({ closed: true })} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60">Close dates</button>
          <button type="button" disabled={busy} onClick={() => apply({ closed: false })} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60">Open dates</button>
          <label className="text-sm font-semibold text-ink">Special price (NPR)<input type="number" min={100} value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputCls} mt-1 h-10 w-36`} /></label>
          <button type="button" disabled={busy || Number(price) < 100} onClick={() => apply({ price: Number(price) })} className="rounded-lg bg-[#1A5FA8] px-3 py-2 text-sm font-bold text-white disabled:opacity-60">Set price</button>
          <button type="button" disabled={busy} onClick={() => apply({ resetPrice: true })} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line">Normal price</button>
          <button type="button" onClick={() => setSel([])} className="ml-auto text-sm font-semibold text-muted underline">Clear</button>
        </div>
      )}
    </Box>
  );
}

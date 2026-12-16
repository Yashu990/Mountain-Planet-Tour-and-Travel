import { useMemo, useState } from 'react';
import { CalendarDays, Building2, Users, CircleAlert, FileText, Search, Check, X, Phone, Mail, Clock } from 'lucide-react';
import { respondToBooking, type PartnerBooking } from '../../../lib/partner';
import { errorText } from '../../../lib/supabase';
import { useWs } from './data';
import { Btn, Card, Drawer, Empty, Kpi, KpiRow, PageHeader, Pager, Pill, Select, StatusPill, Tabs, Td, Th, confirmed, downloadCsv, fmt, fmtY, initials, inputCls, money, payout, shift, statusOf, today } from './kit';

type Tab = 'all' | 'upcoming' | 'inhouse' | 'departing' | 'pending' | 'cancelled';
const PER = 8;

export default function Reservations() {
  const { bookings, query } = useWs();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState(query);
  const [month, setMonth] = useState('all');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<PartnerBooking | null>(null);
  const t = today();

  const is: Record<Tab, (b: PartnerBooking) => boolean> = {
    all: () => true,
    upcoming: (b) => confirmed(b) && b.start_date > t,
    inhouse: (b) => statusOf(b) === 'checked-in',
    departing: (b) => confirmed(b) && (b.end_date === t || b.end_date === shift(t, 1)),
    pending: (b) => b.partner_status === 'pending',
    cancelled: (b) => b.status === 'cancelled' || b.partner_status === 'declined',
  };
  const months = useMemo(() => [...new Set(bookings.map((b) => b.start_date.slice(0, 7)))].sort().reverse(), [bookings]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...bookings]
      .filter(is[tab])
      .filter((b) => month === 'all' || b.start_date.startsWith(month))
      .filter((b) => !s || b.guest_name.toLowerCase().includes(s) || b.reference.toLowerCase().includes(s) || (b.room_name ?? '').toLowerCase().includes(s))
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, tab, q, month, t]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const cur = Math.min(page, pages);
  const rows = list.slice((cur - 1) * PER, cur * PER);

  const thisMonth = bookings.filter((b) => b.created_at.slice(0, 7) === t.slice(0, 7)).length;
  const arrivals48 = bookings.filter((b) => confirmed(b) && b.start_date >= t && b.start_date <= shift(t, 2));
  const inHouse = bookings.filter(is.inhouse);
  const pending = bookings.filter(is.pending);

  const exportCsv = () => downloadCsv(`reservations-${t}.csv`, ['Reference', 'Guest', 'Room', 'Rooms', 'Check-in', 'Check-out', 'Nights', 'Guests', 'Status', 'Total NPR', 'Commission NPR', 'Your payout NPR', 'Payment'],
    list.map((b) => [b.reference, b.guest_name, b.room_name, b.rooms_count, b.start_date, b.end_date, b.nights, b.guests, statusOf(b), b.total_npr, b.commission_npr, payout(b), b.pay_at_property ? 'At property' : 'Online']));

  return (
    <div>
      <PageHeader title="Reservations & Bookings" sub="View, filter and manage every guest reservation for your property." actions={<Btn icon={FileText} onClick={exportCsv}>Export CSV</Btn>} />
      <KpiRow>
        <Kpi I={CalendarDays} label="Total bookings" value={bookings.length.toLocaleString()} note={<span>{thisMonth} new this month</span>} />
        <Kpi I={Building2} label="Upcoming arrivals" value={arrivals48.length} note={`Next 48 hours · ${arrivals48.filter((b) => b.start_date === t).length} today`} />
        <Kpi I={Users} label="In-house guests" value={inHouse.reduce((s, b) => s + b.guests, 0)} note={`${inHouse.reduce((s, b) => s + b.rooms_count, 0)} room(s) occupied now`} />
        <Kpi I={CircleAlert} tone="text-amber-600" label="Pending requests" value={pending.length} note="Awaiting your confirmation" />
      </KpiRow>

      <Card pad={false}>
        <div className="space-y-4 px-5 pt-5 sm:px-6 sm:pt-6">
          <Tabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[
            { id: 'all', label: 'All bookings', count: bookings.length }, { id: 'upcoming', label: 'Upcoming', count: bookings.filter(is.upcoming).length },
            { id: 'inhouse', label: 'In-house', count: inHouse.length }, { id: 'departing', label: 'Departing', count: bookings.filter(is.departing).length },
            { id: 'pending', label: 'Pending', count: pending.length }, { id: 'cancelled', label: 'Cancelled / declined', count: bookings.filter(is.cancelled).length },
          ]} />
          <div className="flex flex-wrap items-center gap-3 pb-5">
            <label className="relative min-w-[240px] flex-1 sm:max-w-md"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search guest name, booking ID, or room…" className={`${inputCls} pl-9`} /></label>
            <div className="ml-auto"><Select label="Check-in" value={month} onChange={(v) => { setMonth(v); setPage(1); }} options={[{ value: 'all', label: 'All dates' }, ...months.map((m) => ({ value: m, label: new Date(`${m}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) }))]} /></div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Booking ID & guest</Th><Th>Room type</Th><Th>Check-in / out</Th><Th>Guests</Th><Th>Payment</Th><Th right>Your payout</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-line last:border-0 hover:bg-[#FAFBFD]">
                  <Td><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EEF2F7] text-xs font-bold text-ink-soft">{initials(b.guest_name)}</span><span><b className="block font-semibold text-ink">#{b.reference}</b><span className="text-muted">{b.guest_name}</span></span></div></Td>
                  <Td><b className="block font-semibold text-ink">{b.room_name || 'Room'}</b><span className="text-muted">{b.rooms_count} room{b.rooms_count === 1 ? '' : 's'}</span></Td>
                  <Td className="whitespace-nowrap text-ink">{fmt(b.start_date)} – {fmtY(b.end_date)} · {b.nights ?? '–'} night{b.nights === 1 ? '' : 's'}</Td>
                  <Td className="text-ink">{b.guests} guest{b.guests === 1 ? '' : 's'}</Td>
                  <Td>{b.pay_at_property ? <Pill tone="navy">At property</Pill> : <Pill tone="blue">Paid online</Pill>}</Td>
                  <Td right className="font-semibold text-ink">{money(payout(b))}</Td>
                  <Td><StatusPill b={b} /></Td>
                  <Td right><button type="button" onClick={() => setOpen(b)} className="whitespace-nowrap rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-[#2563EB] hover:bg-[#F5F8FF]">{b.partner_status === 'pending' ? 'Review request' : 'View details'}</button></Td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>No bookings match.</Empty>}
        </div>
        <Pager page={cur} pages={pages} onPage={setPage} total={list.length} from={(cur - 1) * PER + 1} to={Math.min(cur * PER, list.length)} noun="bookings" />
      </Card>
      <BookingDrawer b={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export function BookingDrawer({ b, onClose }: { b: PartnerBooking | null; onClose: () => void }) {
  const { reloadBookings } = useWs();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now] = useState(() => Date.now());
  if (!b) return null;
  const left = b.partner_deadline ? Math.round((new Date(b.partner_deadline).getTime() - now) / 60000) : null;
  const act = async (accept: boolean) => {
    if (!accept && note.trim().length < 3) return setError('Tell the guest why (for example: fully booked on these dates).');
    setBusy(true); setError('');
    try { await respondToBooking(b.id, accept, accept ? undefined : note.trim()); await reloadBookings(); onClose(); setDeclining(false); setNote(''); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const rows: [string, string][] = [
    ['Booking ID', `#${b.reference}`], ['Room', `${b.rooms_count} × ${b.room_name || 'Room'}`], ['Check-in', fmtY(b.start_date)], ['Check-out', fmtY(b.end_date)],
    ['Nights', String(b.nights ?? '–')], ['Guests', String(b.guests)], ['Payment', b.pay_at_property ? 'Guest pays at the property' : 'Paid online'],
    ['Booking value', money(b.total_npr ?? 0)], ['Commission', `− ${money(b.commission_npr ?? 0)}`], ['Your payout', money(payout(b))], ['Requested on', fmtY(b.created_at.slice(0, 10))],
  ];
  return (
    <Drawer open={!!b} title={b.partner_status === 'pending' ? 'Booking request' : 'Booking details'} onClose={() => { onClose(); setDeclining(false); setError(''); }}
      footer={b.partner_status === 'pending' ? (
        <div className="space-y-3">
          {declining && <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="Reason for the guest" className={`${inputCls} h-auto py-2`} />}
          {error && <p className="text-sm font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            {!declining ? <><Btn primary icon={Check} onClick={() => act(true)} disabled={busy}>Accept booking</Btn><Btn danger icon={X} onClick={() => setDeclining(true)} disabled={busy}>Decline</Btn></>
              : <><Btn danger onClick={() => act(false)} disabled={busy}>Send decline</Btn><Btn onClick={() => setDeclining(false)}>Back</Btn></>}
          </div>
        </div>
      ) : undefined}>
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-[#EEF2F7] font-bold text-ink-soft">{initials(b.guest_name)}</span>
        <div className="flex-1"><b className="block text-lg text-ink">{b.guest_name}</b><StatusPill b={b} /></div>
      </div>
      {b.partner_status === 'pending' && left != null && <p className={`mb-4 flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${left < 30 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}><Clock className="h-4 w-4" />{left > 0 ? `${Math.floor(left / 60)}h ${left % 60}m left to reply` : 'Reply time has passed — our team may handle it'}</p>}
      <dl className="divide-y divide-line rounded-xl border border-line">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold text-ink">{v}</dd></div>)}
      </dl>
      <h3 className="mb-2 mt-5 text-sm font-bold text-ink">Guest contact</h3>
      {b.guest_phone || b.guest_email ? (
        <div className="space-y-2 text-sm">
          {b.guest_phone && <a href={`tel:${b.guest_phone}`} className="flex items-center gap-2 text-[#2563EB]"><Phone className="h-4 w-4" />{b.guest_phone}</a>}
          {b.guest_email && <a href={`mailto:${b.guest_email}`} className="flex items-center gap-2 text-[#2563EB]"><Mail className="h-4 w-4" />{b.guest_email}</a>}
        </div>
      ) : <p className="text-sm text-muted">Shown after you accept the booking.</p>}
      {b.notes && <><h3 className="mb-1 mt-5 text-sm font-bold text-ink">Guest note</h3><p className="text-sm italic text-ink-soft">“{b.notes}”</p></>}
      {b.partner_note && <><h3 className="mb-1 mt-5 text-sm font-bold text-ink">Your note</h3><p className="text-sm text-ink-soft">{b.partner_note}</p></>}
    </Drawer>
  );
}

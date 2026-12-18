/* All Bookings: every hotel stay, tour, trek and ticket booking on the platform with phase tabs, channel and
   payment filters, CSV export and a side panel to send a price, confirm or cancel. */
import { useMemo, useState } from 'react';
import { CalendarCheck2, Wallet, TrendingUp, Clock3, Download, Search } from 'lucide-react';
import { useAdmin, daysAgo, live, isStay } from './data';
import { BookingPill, ChannelPill, PaymentDot, phaseOf, guestsLine, KIND, usdOf, type Phase } from './bits';
import { BookingDetail, EnquiriesPanel } from '../Bookings';
import { Btn, Card, Drawer, Empty, Kpi, KpiRow, PageHeader, Pager, Select, Spark, Tabs, Td, Th, downloadCsv, fmt, inputCls, money, pct, shift, today } from './kit';
import type { AdminBooking } from '../../../lib/admin';

type Tab = Phase | 'all' | 'requests';
const PER = 12;

export default function Bookings() {
  const { bookings, partnerOf, listings, reload, loaded, query } = useAdmin();
  const [tab, setTab] = useState<Tab>(query ? 'all' : bookings.some((b) => phaseOf(b) === 'pending') ? 'pending' : 'all');
  const [q, setQ] = useState(query);
  const [channel, setChannel] = useState('all');
  const [pay, setPay] = useState('all');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AdminBooking | null>(null);

  const stayName = useMemo(() => new Map(listings.map((l) => [l.slug, l.name])), [listings]);
  const what = (b: AdminBooking) => (b.stay_slug ? stayName.get(b.stay_slug) ?? b.stay_slug : b.destination || b.location || KIND[b.kind] || b.kind);
  const count = (t: Tab) => (t === 'all' ? bookings.length : bookings.filter((b) => phaseOf(b) === t).length);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/^#/, '');
    return bookings
      .filter((b) => tab === 'all' || phaseOf(b) === tab)
      .filter((b) => channel === 'all' || (channel === 'stay' ? !!b.partner_id : !b.partner_id && b.kind === channel))
      .filter((b) => pay === 'all' || (pay === 'paid' ? !!b.paid_at : pay === 'property' ? b.pay_at_property && !b.paid_at : !b.paid_at && !b.pay_at_property))
      .filter((b) => !s || [b.reference, b.name, b.email, b.phone, what(b), partnerOf(b.partner_id)?.business_name].some((x) => (x ?? '').toLowerCase().includes(s)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, tab, q, channel, pay, stayName]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const rows = list.slice((page - 1) * PER, page * PER);

  const b7 = bookings.filter((b) => b.created_at >= daysAgo(7));
  const bPrev7 = bookings.filter((b) => b.created_at >= daysAgo(14) && b.created_at < daysAgo(7));
  const t = today();
  const daily = Array.from({ length: 14 }, (_, i) => bookings.filter((b) => b.created_at.slice(0, 10) === shift(t, i - 13)).length);
  const stays30 = bookings.filter((b) => isStay(b) && live(b) && b.created_at >= daysAgo(30));
  const gmv = stays30.reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const comm = stays30.reduce((s, b) => s + (b.commission_npr ?? 0), 0);
  const tripsUsd = bookings.filter((b) => !isStay(b) && live(b) && b.created_at >= daysAgo(30)).reduce((s, b) => s + usdOf(b), 0);
  const answered = bookings.filter((b) => b.partner_id && b.partner_status && b.partner_status !== 'pending');
  const ok = answered.filter((b) => b.partner_status === 'accepted').length;

  const exportCsv = () => downloadCsv('mountain-planet-bookings.csv',
    ['Reference', 'Booked on', 'Type', 'Property / trip', 'Partner', 'Guest', 'Email', 'Phone', 'Check-in', 'Check-out', 'Guests', 'Status', 'Hotel reply', 'Total NPR', 'Commission NPR', 'Quote US$', 'Paid', 'Paid amount', 'Currency'],
    list.map((b) => [b.reference, b.created_at.slice(0, 10), b.partner_id ? 'Partner stay' : b.kind, what(b), partnerOf(b.partner_id)?.business_name, b.name, b.email, b.phone, b.start_date, b.end_date, b.guests, b.status, b.partner_status, b.total_npr, b.commission_npr, b.quote_usd, b.paid_at ? 'yes' : b.pay_at_property ? 'at property' : 'no', b.amount_paid, b.amount_currency]));

  return (
    <>
      <PageHeader title="All Bookings" sub="Every hotel stay, tour, trek and ticket booked on the website and app." actions={<Btn icon={Download} onClick={exportCsv}>Export CSV</Btn>} />
      <KpiRow>
        <Kpi I={CalendarCheck2} label="Bookings (7 days)" value={loaded ? b7.length : '…'} delta={pct(b7.length, bPrev7.length)} deltaLabel="vs previous 7 days" extra={<Spark values={daily} />} />
        <Kpi I={Wallet} label="Hotel GMV (30 days)" value={money(gmv)} valueSize="text-[24px]" note={tripsUsd ? `+ US$ ${Math.round(tripsUsd).toLocaleString('en-US')} tours & treks` : `${stays30.length} stay booking(s)`} />
        <Kpi I={TrendingUp} tone="text-emerald-600" label="Commission earned (30 days)" value={money(comm)} valueSize="text-[24px]" note={gmv ? `${((comm / gmv) * 100).toFixed(1)}% of hotel GMV` : 'From partner stays'} />
        <Kpi I={Clock3} tone="text-amber-600" label="Hotel fulfilment" value={answered.length ? `${((ok / answered.length) * 100).toFixed(0)}%` : '—'} note={`${count('pending')} waiting for a reply`} />
      </KpiRow>

      <Card pad={false}>
        <div className="px-5 pt-5 sm:px-6"><Tabs underline value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[
          { id: 'all', label: 'All', count: count('all') }, { id: 'pending', label: 'Needs action', count: count('pending') }, { id: 'upcoming', label: 'Upcoming', count: count('upcoming') },
          { id: 'inhouse', label: 'In house / on trip', count: count('inhouse') }, { id: 'completed', label: 'Completed', count: count('completed') }, { id: 'cancelled', label: 'Cancelled', count: count('cancelled') },
          { id: 'requests', label: 'Trip requests' },
        ]} /></div>
        {tab === 'requests' ? <div className="p-5 sm:p-6"><EnquiriesPanel onChange={() => void reload()} /></div> : (
          <>
            <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
              <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search reference, guest, email or property…" className={`${inputCls} pl-9`} /></label>
              <Select label="Channel" value={channel} onChange={(v) => { setChannel(v); setPage(1); }} options={[{ value: 'all', label: 'All' }, { value: 'stay', label: 'Partner stays' }, { value: 'tour', label: 'Tours' }, { value: 'trek', label: 'Treks' }, { value: 'yatra', label: 'Yatra' }, { value: 'ticket', label: 'Tickets' }]} />
              <Select label="Payment" value={pay} onChange={(v) => { setPay(v); setPage(1); }} options={[{ value: 'all', label: 'All' }, { value: 'paid', label: 'Paid online' }, { value: 'property', label: 'At property' }, { value: 'unpaid', label: 'Not paid' }]} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Booking</Th><Th>Guest</Th><Th>Property / trip</Th><Th>Dates</Th><Th>Channel</Th><Th right>Amount & payment</Th><Th>Status</Th></tr></thead>
                <tbody className="divide-y divide-line">
                  {rows.map((b) => (
                    <tr key={b.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(b)} title="Open booking">
                      <Td><b className="block whitespace-nowrap font-mono text-[13px] font-semibold text-ink">{b.reference}</b><span className="text-[12.5px] text-muted">{fmt(b.created_at.slice(0, 10))}</span></Td>
                      <Td><span className="block font-medium text-ink">{b.name}</span><span className="block max-w-[190px] truncate text-[13px] text-muted">{b.email}</span></Td>
                      <Td><span className="block max-w-[200px] truncate text-ink">{what(b)}</span>{b.partner_id && partnerOf(b.partner_id)?.business_name !== what(b) && <span className="text-[13px] text-muted">{partnerOf(b.partner_id)?.business_name}</span>}</Td>
                      <Td className="whitespace-nowrap"><span className="block text-ink">{fmt(b.start_date)}{b.end_date && b.end_date !== b.start_date ? ` – ${fmt(b.end_date)}` : ''}</span><span className="text-[13px] text-muted">{guestsLine(b)}</span></Td>
                      <Td><ChannelPill b={b} /></Td>
                      <Td right className="whitespace-nowrap"><b className="block font-semibold">{b.total_npr ? money(b.total_npr) : b.quote_usd ? `US$ ${Number(b.quote_usd).toLocaleString('en-US')}` : <span className="font-normal text-muted">No price yet</span>}</b><span className="mt-1 inline-block text-[13px]"><PaymentDot b={b} /></span></Td>
                      <Td><BookingPill b={b} /></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loaded && list.length === 0 && <Empty>No bookings here.</Empty>}
            </div>
            <Pager page={page} pages={pages} onPage={setPage} total={list.length} from={(page - 1) * PER + 1} to={Math.min(page * PER, list.length)} noun="bookings" />
          </>
        )}
      </Card>

      <Drawer open={!!open} title={open ? `Booking ${open.reference}` : ''} onClose={() => setOpen(null)}>
        {open && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2"><BookingPill b={open} /><ChannelPill b={open} /><PaymentDot b={open} /></div>
            {open.partner_id && (
              <p className="mb-4 rounded-lg bg-[#F6F8FB] px-4 py-3 text-sm text-ink-soft">
                Hotel: <b className="text-ink">{partnerOf(open.partner_id)?.business_name ?? '—'}</b>
                {open.total_npr != null && <> · Total {money(open.total_npr)} · Commission {money(open.commission_npr ?? 0)} · Hotel gets {money((open.total_npr ?? 0) - (open.commission_npr ?? 0))}</>}
                {open.partner_note && <span className="mt-1 block">Hotel note: “{open.partner_note}”</span>}
              </p>
            )}
            <BookingDetail b={open} onDone={async () => { await reload(); setOpen(null); }} />
          </>
        )}
      </Drawer>
    </>
  );
}

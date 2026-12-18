/* Financials & Payouts: platform revenue and what is owed between Mountain Planet and each hotel partner.
   Paid online → Mountain Planet holds the money and pays the hotel (total − commission).
   Pay at property → the hotel holds the money and owes Mountain Planet the commission. */
import { useMemo, useState } from 'react';
import { Wallet, TrendingUp, ArrowUpFromLine, ArrowDownToLine, Download } from 'lucide-react';
import { useAdmin, pid, live } from './data';
import { phaseOf, usdOf } from './bits';
import { Btn, Card, Empty, Kpi, KpiRow, PageHeader, Pill, Select, Tabs, Td, Th, downloadCsv, fmt, money, shift, today } from './kit';
import type { AdminBooking } from '../../../lib/admin';

type Tab = 'payouts' | 'ledger' | 'monthly';
const net = (b: AdminBooking) => (b.total_npr ?? 0) - (b.commission_npr ?? 0);

export default function Finance() {
  const { bookings, partners, loaded } = useAdmin();
  const [tab, setTab] = useState<Tab>('payouts');
  const [period, setPeriod] = useState('month');

  const t = today();
  const from = period === 'month' ? `${t.slice(0, 8)}01` : period === 'last' ? `${shift(`${t.slice(0, 8)}01`, -1).slice(0, 8)}01` : period === '90' ? shift(t, -90) : period === 'year' ? `${t.slice(0, 4)}-01-01` : '0000';
  const to = period === 'last' ? `${t.slice(0, 8)}01` : '9999';
  const inPeriod = (b: AdminBooking) => b.start_date >= from && b.start_date < to;

  // Stays the hotel accepted and that are not cancelled; "earned" once the guest has checked out.
  const stays = useMemo(() => bookings.filter((b) => b.partner_id && live(b) && b.partner_status === 'accepted'), [bookings]);
  const done = stays.filter((b) => phaseOf(b) === 'completed');
  const period$ = stays.filter(inPeriod);
  const gmv = period$.reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const comm = period$.reduce((s, b) => s + (b.commission_npr ?? 0), 0);
  const trips = bookings.filter((b) => !b.partner_id && live(b) && b.paid_at && inPeriod(b)).reduce((s, b) => s + usdOf(b), 0);

  const rows = useMemo(() => partners.filter((p) => p.status !== 'draft').map((p) => {
    const mine = done.filter((b) => b.partner_id === p.id);
    const online = mine.filter((b) => b.paid_at);
    const atHotel = mine.filter((b) => !b.paid_at);
    const owe = online.reduce((s, b) => s + net(b), 0);          // we owe the hotel
    const due = atHotel.reduce((s, b) => s + (b.commission_npr ?? 0), 0); // hotel owes us
    return { p, n: mine.length, gross: mine.reduce((s, b) => s + (b.total_npr ?? 0), 0), comm: mine.reduce((s, b) => s + (b.commission_npr ?? 0), 0), owe, due, bal: owe - due };
  }).filter((r) => r.n > 0).sort((a, b) => Math.abs(b.bal) - Math.abs(a.bal)), [partners, done]);
  const payable = rows.reduce((s, r) => s + Math.max(0, r.bal), 0);
  const receivable = rows.reduce((s, r) => s + Math.max(0, -r.bal), 0);

  const months = useMemo(() => {
    const m = new Map<string, { stays: number; gmv: number; comm: number; usd: number }>();
    for (const b of bookings.filter(live)) {
      const k = b.start_date.slice(0, 7);
      const x = m.get(k) ?? { stays: 0, gmv: 0, comm: 0, usd: 0 };
      if (b.partner_id) { if (b.partner_status === 'accepted') { x.stays++; x.gmv += b.total_npr ?? 0; x.comm += b.commission_npr ?? 0; } }
      else if (b.paid_at) x.usd += usdOf(b);
      m.set(k, x);
    }
    return [...m].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 18);
  }, [bookings]);

  const exportCsv = () => {
    if (tab === 'payouts') return downloadCsv('mountain-planet-payouts.csv', ['Partner ID', 'Business', 'Bank', 'Account name', 'Account no.', 'Stays', 'Gross NPR', 'Commission NPR', 'We owe hotel NPR', 'Hotel owes us NPR', 'Balance NPR'],
      rows.map((r) => [pid(r.p.id), r.p.business_name, r.p.bank_name, r.p.bank_account_name, r.p.bank_account_number, r.n, r.gross, r.comm, r.owe, r.due, r.bal]));
    if (tab === 'ledger') return downloadCsv('mountain-planet-commission-ledger.csv', ['Reference', 'Partner', 'Check-in', 'Check-out', 'Paid', 'Total NPR', 'Commission NPR', 'Hotel share NPR', 'Stage'],
      period$.map((b) => [b.reference, partners.find((p) => p.id === b.partner_id)?.business_name, b.start_date, b.end_date, b.paid_at ? 'online' : 'at property', b.total_npr, b.commission_npr, net(b), phaseOf(b)]));
    downloadCsv('mountain-planet-monthly.csv', ['Month', 'Stays', 'Hotel GMV NPR', 'Commission NPR', 'Tours & treks paid US$'], months.map(([k, x]) => [k, x.stays, x.gmv, x.comm, Math.round(x.usd)]));
  };
  const name = (id: string | null) => partners.find((p) => p.id === id)?.business_name ?? '—';

  return (
    <>
      <PageHeader title="Financials & Payouts" sub="Platform revenue, commission, and what is owed between Mountain Planet and each hotel partner." actions={<>
        <Select label="Period" value={period} onChange={setPeriod} options={[{ value: 'month', label: 'This month' }, { value: 'last', label: 'Last month' }, { value: '90', label: 'Last 90 days' }, { value: 'year', label: 'This year' }, { value: 'all', label: 'All time' }]} />
        <Btn icon={Download} onClick={exportCsv}>Export CSV</Btn>
      </>} />
      <KpiRow>
        <Kpi I={Wallet} label="Hotel GMV" value={loaded ? money(gmv) : '…'} valueSize="text-[24px]" note={`${period$.length} accepted stay(s) by check-in date`} />
        <Kpi I={TrendingUp} tone="text-emerald-600" label="Commission revenue" value={money(comm)} valueSize="text-[24px]" note={trips ? `+ US$ ${Math.round(trips).toLocaleString('en-US')} tours & treks paid` : gmv ? `${((comm / gmv) * 100).toFixed(1)}% of GMV` : 'From partner stays'} />
        <Kpi I={ArrowUpFromLine} tone="text-amber-600" label="Payouts due to hotels" value={money(payable)} valueSize="text-[24px]" note="Paid-online stays after check-out" />
        <Kpi I={ArrowDownToLine} label="Commission to collect" value={money(receivable)} valueSize="text-[24px]" note="Pay-at-property stays after check-out" />
      </KpiRow>
      <Card pad={false}>
        <div className="px-5 pt-5 sm:px-6"><Tabs underline value={tab} onChange={setTab} tabs={[{ id: 'payouts', label: 'Partner balances', count: rows.length }, { id: 'ledger', label: 'Commission ledger', count: period$.length }, { id: 'monthly', label: 'Monthly revenue' }]} /></div>
        <div className="overflow-x-auto pt-4">
          {tab === 'payouts' && (
            <table className="w-full min-w-[980px]">
              <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Partner</Th><Th>Bank account</Th><Th right>Stays</Th><Th right>Gross</Th><Th right>Commission</Th><Th right>Balance</Th><Th>Status</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.p.id} className="hover:bg-slate-50">
                    <Td><b className="block font-semibold text-ink">{r.p.business_name}</b><span className="font-mono text-[12px] text-muted">{pid(r.p.id)} · {Number(r.p.commission_pct)}%</span></Td>
                    <Td>{r.p.bank_name ? <><span className="block text-ink">{r.p.bank_name}</span><span className="text-[13px] text-muted">{r.p.bank_account_name} · ••••{(r.p.bank_account_number ?? '').slice(-4)}</span></> : <span className="text-muted">Not added</span>}</Td>
                    <Td right>{r.n}</Td>
                    <Td right className="whitespace-nowrap">{money(r.gross)}</Td>
                    <Td right className="whitespace-nowrap">{money(r.comm)}</Td>
                    <Td right className={`whitespace-nowrap font-semibold ${r.bal > 0 ? 'text-amber-700' : r.bal < 0 ? 'text-emerald-700' : 'text-ink'}`}>{money(Math.abs(r.bal))}</Td>
                    <Td>{r.bal > 0 ? <Pill tone="amber">Payout due</Pill> : r.bal < 0 ? <Pill tone="green">Collect commission</Pill> : <Pill>Settled</Pill>}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'payouts' && loaded && rows.length === 0 && <Empty>No completed partner stays yet. Balances appear after guests check out.</Empty>}
          {tab === 'ledger' && (
            <table className="w-full min-w-[980px]">
              <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Booking</Th><Th>Partner</Th><Th>Stay</Th><Th>Payment</Th><Th right>Total</Th><Th right>Commission</Th><Th right>Hotel share</Th><Th>Stage</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {period$.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <Td><b className="font-mono text-[13px] font-semibold text-ink">{b.reference}</b></Td>
                    <Td>{name(b.partner_id)}</Td>
                    <Td className="whitespace-nowrap">{fmt(b.start_date)}{b.end_date ? ` – ${fmt(b.end_date)}` : ''}</Td>
                    <Td>{b.paid_at ? 'Paid online' : 'At property'}</Td>
                    <Td right className="whitespace-nowrap">{money(b.total_npr ?? 0)}</Td>
                    <Td right className="whitespace-nowrap font-semibold text-emerald-700">{money(b.commission_npr ?? 0)}</Td>
                    <Td right className="whitespace-nowrap">{money(net(b))}</Td>
                    <Td>{phaseOf(b) === 'completed' ? <Pill tone="green">Earned</Pill> : <Pill tone="blue">Upcoming</Pill>}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'ledger' && loaded && period$.length === 0 && <Empty>No accepted partner stays in this period.</Empty>}
          {tab === 'monthly' && (
            <table className="w-full min-w-[720px]">
              <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Month (by check-in)</Th><Th right>Stays</Th><Th right>Hotel GMV</Th><Th right>Commission</Th><Th right>Tours & treks paid</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {months.map(([k, x]) => (
                  <tr key={k} className="hover:bg-slate-50">
                    <Td><b className="font-semibold text-ink">{new Date(`${k}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b></Td>
                    <Td right>{x.stays}</Td>
                    <Td right className="whitespace-nowrap">{money(x.gmv)}</Td>
                    <Td right className="whitespace-nowrap font-semibold text-emerald-700">{money(x.comm)}</Td>
                    <Td right className="whitespace-nowrap">{x.usd ? `US$ ${Math.round(x.usd).toLocaleString('en-US')}` : '—'}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'monthly' && loaded && months.length === 0 && <Empty>No revenue yet.</Empty>}
        </div>
        <p className="border-t border-line px-5 py-4 text-[13px] text-muted sm:px-6">Balances count stays after check-out. Paid online: Mountain Planet pays the hotel its share. Pay at property: the hotel pays Mountain Planet the commission.</p>
      </Card>
    </>
  );
}

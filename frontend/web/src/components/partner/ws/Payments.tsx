import { useMemo, useState } from 'react';
import { CalendarDays, CircleCheck, CircleAlert, TrendingUp, Download, Landmark, Search } from 'lucide-react';
import { useWs } from './data';
import { Btn, Card, Empty, Kpi, KpiRow, PageHeader, Pill, Select, Tabs, Td, Th, confirmed, downloadCsv, fmtY, inputCls, money, payout, today } from './kit';

type Row = { key: string; from: string; to: string; n: number; gross: number; commission: number; net: number; property: number; propertyCommission: number; online: number; onlineNet: number; closed: boolean };

export default function Payments() {
  const { bookings, partner, go } = useWs();
  const [tab, setTab] = useState<'all' | 'closed' | 'open'>('all');
  const [q, setQ] = useState('');
  const [period, setPeriod] = useState('12');
  const t = today();

  const months: Row[] = useMemo(() => {
    const m = new Map<string, Row>();
    for (const b of bookings.filter(confirmed)) {
      const k = b.end_date.slice(0, 7); // a stay is billed in the month the guest checks out
      const from = `${k}-01`;
      const last = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)), 0).getDate();
      const to = `${k}-${String(last).padStart(2, '0')}`;
      const x = m.get(k) ?? { key: k, from, to, n: 0, gross: 0, commission: 0, net: 0, property: 0, propertyCommission: 0, online: 0, onlineNet: 0, closed: to < t };
      x.n++; x.gross += b.total_npr ?? 0; x.commission += b.commission_npr ?? 0; x.net += payout(b);
      if (b.pay_at_property) { x.property += b.total_npr ?? 0; x.propertyCommission += b.commission_npr ?? 0; } else { x.online += b.total_npr ?? 0; x.onlineNet += payout(b); }
      m.set(k, x);
    }
    return [...m.values()].sort((a, b) => b.key.localeCompare(a.key));
  }, [bookings, t]);

  const cutoff = (() => { const d = new Date(); d.setMonth(d.getMonth() - Number(period) + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
  const shown = months.filter((r) => r.key >= cutoff).filter((r) => tab === 'all' || (tab === 'closed' ? r.closed : !r.closed))
    .filter((r) => !q.trim() || `MP-${partner.id.slice(0, 4).toUpperCase()}-${r.key}`.toLowerCase().includes(q.trim().toLowerCase()) || label(r.key).toLowerCase().includes(q.trim().toLowerCase()));
  const thisMonth = months.find((r) => r.key === t.slice(0, 7));
  const ytd = months.filter((r) => r.key.startsWith(t.slice(0, 4)));
  const commissionDue = months.filter((r) => r.closed).reduce((s, r) => s + r.propertyCommission, 0);
  const onlineDue = months.reduce((s, r) => s + r.onlineNet, 0);
  const id = (k: string) => `#MP-${partner.id.slice(0, 4).toUpperCase()}-${k.replace('-', '')}`;

  const statement = (r: Row) => {
    const list = bookings.filter(confirmed).filter((b) => b.end_date.startsWith(r.key));
    downloadCsv(`statement-${r.key}.csv`, ['Reference', 'Guest', 'Check-in', 'Check-out', 'Payment', 'Booking value NPR', `Commission ${partner.commission_pct}% NPR`, 'Your earnings NPR'],
      [...list.map((b) => [b.reference, b.guest_name, b.start_date, b.end_date, b.pay_at_property ? 'At property' : 'Online', b.total_npr, b.commission_npr, payout(b)]), ['', '', '', '', 'Total', r.gross, r.commission, r.net]]);
  };

  return (
    <div>
      <PageHeader title="Invoices & Payments" sub="Monthly statements, commission and payouts for your property."
        actions={<><Select label="Period" value={period} onChange={setPeriod} options={[{ value: '3', label: 'Last 3 months' }, { value: '6', label: 'Last 6 months' }, { value: '12', label: 'Last 12 months' }, { value: '36', label: 'Last 3 years' }]} /><Btn icon={Landmark} onClick={() => go('settings')}>Payout account</Btn><Btn primary icon={Download} onClick={() => downloadCsv(`financials-${t}.csv`, ['Statement', 'Month', 'Bookings', 'Gross NPR', 'Commission NPR', 'Net NPR', 'Paid at property NPR', 'Paid online NPR', 'Status'], shown.map((r) => [id(r.key), label(r.key), r.n, r.gross, r.commission, r.net, r.property, r.online, r.closed ? 'Closed' : 'Open']))}>Export financials</Btn></>} />
      <KpiRow>
        <Kpi I={TrendingUp} label="Net earnings (this month)" value={money(thisMonth?.net ?? 0)} valueSize="text-[24px]" note={`Gross ${money(thisMonth?.gross ?? 0)} · Commission ${money(thisMonth?.commission ?? 0)}`} />
        <Kpi I={CircleCheck} tone="text-emerald-600" label={`Total earned (${t.slice(0, 4)})`} value={money(ytd.reduce((s, r) => s + r.net, 0))} valueSize="text-[24px]" note={`${ytd.reduce((s, r) => s + r.n, 0)} completed or upcoming stays`} />
        <Kpi I={CircleAlert} tone="text-amber-600" label="Commission due" value={money(commissionDue)} valueSize="text-[24px]" note="From guests who paid you at the property" />
        <Kpi I={CalendarDays} label="Online payments to you" value={money(onlineDue)} valueSize="text-[24px]" note="Paid out weekly, after commission" />
      </KpiRow>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Statements" pad={false}>
          <div className="space-y-4 px-5 sm:px-6">
            <Tabs underline value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All statements', count: months.length }, { id: 'closed', label: 'Closed months', count: months.filter((r) => r.closed).length }, { id: 'open', label: 'Open (this month & upcoming)', count: months.filter((r) => !r.closed).length }]} />
            <label className="relative block pb-5"><Search className="pointer-events-none absolute left-3 top-[20px] h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search statement number or month…" className={`${inputCls} pl-9 sm:max-w-md`} /></label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Statement</Th><Th>Billing period</Th><Th>Description</Th><Th right>Gross bookings</Th><Th right>Commission</Th><Th right>Net earnings</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.key} className="border-b border-line last:border-0">
                    <Td className="font-semibold text-ink">{id(r.key)}</Td>
                    <Td className="whitespace-nowrap text-ink">{fmtY(r.from).replace(/ \d{4}$/, '')} – {fmtY(r.to)}</Td>
                    <Td><span className="text-ink">Monthly statement</span><span className="block text-sm text-muted">{r.n} stay(s) · {money(r.property)} at property</span></Td>
                    <Td right className="text-ink">{money(r.gross)}</Td>
                    <Td right className="text-ink">−{money(r.commission)}<span className="block text-xs text-muted">({partner.commission_pct}%)</span></Td>
                    <Td right className="font-semibold text-ink">{money(r.net)}</Td>
                    <Td>{r.closed ? <Pill tone="green">Closed</Pill> : <Pill tone="amber">Open</Pill>}</Td>
                    <Td right><button type="button" onClick={() => statement(r)} className="whitespace-nowrap rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-slate-50">Download</button></Td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && <Empty>No statements yet. A statement appears once guests have stayed with you.</Empty>}
          </div>
        </Card>
        <div className="space-y-6">
          <Card title="Payout account">
            <dl className="space-y-3 text-sm">
              {[['Bank', partner.bank_name], ['Account name', partner.bank_account_name], ['Account number', partner.bank_account_number ? `•••• ${partner.bank_account_number.slice(-4)}` : null], ['Branch', partner.bank_branch]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold text-ink">{v || '—'}</dd></div>)}
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd>{partner.status === 'approved' ? <Pill tone="green">Verified</Pill> : <Pill>Not verified</Pill>}</dd></div>
            </dl>
            <button type="button" onClick={() => go('support')} className="mt-5 w-full rounded-lg border border-line py-2.5 text-sm font-semibold text-ink hover:bg-slate-50">Change payout account</button>
          </Card>
          <Card title="Commission & fees">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Mountain Planet commission</dt><dd className="font-semibold text-ink">{partner.commission_pct}%</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Sign-up / monthly fee</dt><dd className="font-semibold text-ink">None</dd></div>
              <div className="flex justify-between border-t border-line pt-3"><dt className="font-semibold text-ink">Commission this year</dt><dd className="font-bold text-ink">{money(ytd.reduce((s, r) => s + r.commission, 0))}</dd></div>
            </dl>
          </Card>
          <Card title="Payout schedule">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Online payments</dt><dd className="text-right font-semibold text-ink">Paid weekly, minus commission</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Pay at property</dt><dd className="text-right font-semibold text-ink">You collect; commission settled monthly</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Statement month</dt><dd className="text-right font-semibold text-ink">Month the guest checks out</dd></div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

const label = (k: string) => new Date(`${k}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

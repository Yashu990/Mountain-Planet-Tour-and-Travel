import { useMemo, useState } from 'react';
import { Wallet, BarChart3, DollarSign, CalendarDays, Download, TrendingUp, Building2, Sun, CircleAlert } from 'lucide-react';
import type { PartnerBooking } from '../../../lib/partner';
import { useWs } from './data';
import { Btn, Card, Kpi, KpiRow, PageHeader, Select, Spark, Tabs, at, confirmed, diff, downloadCsv, fmt, fmtY, money, nightsOf, pct, shift, short, today } from './kit';

type Range = '30' | 'month' | 'last-month' | '90' | 'year';
function rangeOf(r: Range): [string, string] {
  const t = today(), d = new Date();
  if (r === 'month') return [`${t.slice(0, 7)}-01`, t];
  if (r === 'last-month') { const a = new Date(d.getFullYear(), d.getMonth() - 1, 1), b = new Date(d.getFullYear(), d.getMonth(), 0); return [`${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, '0')}-01`, `${b.getFullYear()}-${String(b.getMonth() + 1).padStart(2, '0')}-${String(b.getDate()).padStart(2, '0')}`]; }
  if (r === '90') return [shift(t, -89), t];
  if (r === 'year') return [`${t.slice(0, 4)}-01-01`, t];
  return [shift(t, -29), t];
}

/** Revenue, room-nights and available room-nights between two days (inclusive). */
function measure(bookings: PartnerBooking[], cal: Map<string, { day: string; units: number; closed: boolean }[]>, from: string, to: string, roomName?: string) {
  let revenue = 0, nights = 0, avail = 0;
  for (const b of bookings.filter(confirmed)) {
    if (roomName && (b.room_name ?? '') !== roomName) continue;
    for (const n of nightsOf(b)) if (n.day >= from && n.day <= to) { revenue += n.revenue; nights += n.rooms; }
  }
  for (const days of cal.values()) for (const d of days) if (d.day >= from && d.day <= to && !d.closed) avail += d.units;
  return { revenue, nights, avail, adr: nights ? revenue / nights : 0, revpar: avail ? revenue / avail : 0, occ: avail ? (nights / avail) * 100 : 0 };
}

export default function Revenue() {
  const { bookings, cal, rooms } = useWs();
  const [range, setRange] = useState<Range>('30');
  const [mode, setMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [from, to] = rangeOf(range);
  const len = diff(from, to) + 1;
  const prev: [string, string] = [shift(from, -len), shift(from, -1)];
  const cur = useMemo(() => measure(bookings, cal, from, to), [bookings, cal, from, to]);
  const old = useMemo(() => measure(bookings, cal, prev[0], prev[1]), [bookings, cal, prev]);
  const nights = useMemo(() => bookings.filter(confirmed).flatMap(nightsOf), [bookings]);
  const daily = useMemo(() => Array.from({ length: len }, (_, i) => { const d = shift(from, i); return nights.filter((n) => n.day === d).reduce((s, n) => s + n.revenue, 0); }), [nights, from, len]);

  // chart buckets
  const buckets = useMemo(() => {
    const unitsOn = (d: string) => { let u = 0; for (const days of cal.values()) for (const x of days) if (x.day === d && !x.closed) u += x.units; return u; };
    if (mode === 'monthly') {
      const n = new Date();
      return Array.from({ length: 6 }, (_, i) => { const m = new Date(n.getFullYear(), n.getMonth() - 5 + i, 1); const k = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`; const rev = nights.filter((x) => x.day.startsWith(k)).reduce((s, x) => s + x.revenue, 0); return { label: m.toLocaleDateString('en-GB', { month: 'short' }), rev, revpar: 0 }; });
    }
    const step = mode === 'weekly' ? 7 : 1;
    const count = Math.ceil(len / step);
    return Array.from({ length: count }, (_, i) => {
      const a = shift(from, i * step), b = shift(a, step - 1 > 0 ? step - 1 : 0);
      let rev = 0, units = 0;
      for (let k = 0; k < step; k++) { const d = shift(a, k); if (d > to) break; rev += nights.filter((x) => x.day === d).reduce((s, x) => s + x.revenue, 0); units += unitsOn(d); }
      return { label: step === 1 ? fmt(a) : `${fmt(a)}`, rev, revpar: units ? rev / units : 0, end: b };
    });
  }, [mode, nights, cal, from, to, len]);

  const atProperty = nights.filter((n) => n.day >= from && n.day <= to && n.b.pay_at_property).reduce((s, n) => s + n.revenue, 0);
  const online = cur.revenue - atProperty;
  const byRoom = (rooms ?? []).map((r) => {
    const units = (cal.get(r.id) ?? []).filter((d) => d.day >= from && d.day <= to && !d.closed).reduce((s, d) => s + d.units, 0);
    const c = measure(bookings, new Map(), from, to, r.name), p = measure(bookings, new Map(), prev[0], prev[1], r.name);
    return { r, nights: c.nights, adr: c.adr, revpar: units ? c.revenue / units : 0, revenue: c.revenue, change: p.revenue ? pct(c.revenue, p.revenue) : null };
  });

  // insights from real numbers
  const dow = Array.from({ length: 7 }, (_, i) => nights.filter((n) => n.day >= from && n.day <= to && at(n.day).getDay() === i).reduce((s, n) => s + n.revenue, 0));
  const best = dow.indexOf(Math.max(...dow));
  const top = [...byRoom].sort((a, b) => b.revenue - a.revenue)[0];
  const weekend = nights.filter((n) => n.day >= from && n.day <= to && [5, 6].includes(at(n.day).getDay()));
  const weekday = nights.filter((n) => n.day >= from && n.day <= to && ![5, 6].includes(at(n.day).getDay()));
  const adrOf = (xs: typeof nights) => { const r = xs.reduce((s, n) => s + n.revenue, 0), k = xs.reduce((s, n) => s + n.rooms, 0); return k ? r / k : 0; };
  const pendingValue = bookings.filter((b) => b.partner_status === 'pending').reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const exportReport = () => downloadCsv(`revenue-${from}-to-${to}.csv`, ['Room category', 'Room nights sold', 'ADR NPR', 'RevPAR NPR', 'Revenue NPR'], byRoom.map((x) => [x.r.name, x.nights, Math.round(x.adr), Math.round(x.revpar), Math.round(x.revenue)]));

  return (
    <div>
      <PageHeader title="Revenue & Analytics" sub="Track revenue, average daily rate (ADR), RevPAR and room nights sold."
        actions={<><Select label="Period" value={range} onChange={(v) => setRange(v as Range)} options={[{ value: '30', label: 'Last 30 days' }, { value: 'month', label: 'This month' }, { value: 'last-month', label: 'Last month' }, { value: '90', label: 'Last 90 days' }, { value: 'year', label: 'This year' }]} /><Btn icon={Download} onClick={exportReport}>Export report</Btn></>} />
      <p className="-mt-3 mb-5 text-sm text-muted">{fmtY(from)} – {fmtY(to)} · compared with {fmtY(prev[0])} – {fmtY(prev[1])}</p>
      <KpiRow>
        <Kpi I={Wallet} label="Total revenue" value={money(cur.revenue)} valueSize="text-[24px]" delta={pct(cur.revenue, old.revenue)} deltaLabel="vs previous period" extra={<Spark values={daily} />} />
        <Kpi I={BarChart3} label="RevPAR" value={money(cur.revpar)} valueSize="text-[24px]" delta={pct(cur.revpar, old.revpar)} note="Revenue per available room" />
        <Kpi I={DollarSign} label="Average daily rate (ADR)" value={money(cur.adr)} valueSize="text-[24px]" delta={pct(cur.adr, old.adr)} note="Average room rate" />
        <Kpi I={CalendarDays} label="Room nights sold" value={cur.nights.toLocaleString()} valueSize="text-[24px]" delta={pct(cur.nights, old.nights)} note={`${cur.occ.toFixed(1)}% occupancy rate`} />
      </KpiRow>

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card title="Revenue & RevPAR trends" right={<Tabs value={mode} onChange={setMode} tabs={[{ id: 'daily', label: 'Daily' }, { id: 'weekly', label: 'Weekly' }, { id: 'monthly', label: 'Monthly' }]} />}>
          <TrendChart data={buckets} showRevpar={mode !== 'monthly'} total={cur.revenue} revpar={cur.revpar} />
        </Card>
        <Card title="Revenue by payment type">
          <Donut parts={[{ label: 'Paid online', value: online, color: '#1E3A8A' }, { label: 'Paid at property', value: atProperty, color: '#2563EB' }]} total={cur.revenue} />
          <p className="mt-4 text-xs text-muted">All bookings come through Mountain Planet (website and app).</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card title="Revenue breakdown by room category" pad={false}>
          <div className="overflow-x-auto px-1 pb-2">
            <table className="w-full min-w-[640px] text-[14.5px]">
              <thead><tr className="border-y border-line bg-[#F9FAFC] text-ink-soft"><th className="px-5 py-3 text-left font-medium">Room category</th><th className="px-4 py-3 text-right font-medium">Room nights</th><th className="px-4 py-3 text-right font-medium">ADR</th><th className="px-4 py-3 text-right font-medium">RevPAR</th><th className="px-4 py-3 text-right font-medium">Total revenue</th><th className="px-5 py-3 text-right font-medium">vs previous</th></tr></thead>
              <tbody>
                {byRoom.map((x) => (
                  <tr key={x.r.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3.5 text-ink">{x.r.name}</td><td className="px-4 py-3.5 text-right">{x.nights}</td><td className="px-4 py-3.5 text-right">{money(x.adr)}</td><td className="px-4 py-3.5 text-right">{money(x.revpar)}</td><td className="px-4 py-3.5 text-right font-semibold text-ink">{money(x.revenue)}</td>
                    <td className="px-5 py-3.5 text-right">{x.change == null ? <span className="text-muted">–</span> : <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${x.change >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{x.change >= 0 ? '+' : ''}{x.change.toFixed(1)}%</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!byRoom.length && <p className="px-5 py-6 text-sm text-muted">No room types yet.</p>}
          </div>
        </Card>
        <Card title="Performance insights">
          <ul className="space-y-3">
            {cur.revenue > 0 ? <>
              <Insight I={TrendingUp} title={`Best day: ${days[best]}`} text={`${days[best]}s brought ${money(dow[best])} in this period.`} />
              {top && top.revenue > 0 && <Insight I={Building2} title={`Top room: ${top.r.name}`} text={`${money(top.revenue)} from ${top.nights} room night(s) · ADR ${money(top.adr)}.`} />}
              {weekend.length > 0 && weekday.length > 0 && <Insight I={Sun} title={`Weekend ADR ${adrOf(weekend) >= adrOf(weekday) ? 'higher' : 'lower'} (${pct(adrOf(weekend), adrOf(weekday)) >= 0 ? '+' : ''}${pct(adrOf(weekend), adrOf(weekday)).toFixed(1)}%)`} text={`Fri–Sat ${money(adrOf(weekend))} vs weekdays ${money(adrOf(weekday))}.`} />}
            </> : <Insight I={TrendingUp} title="No confirmed stays in this period" text="Insights appear once guests stay with you." />}
            {pendingValue > 0 && <Insight I={CircleAlert} title={`${money(pendingValue)} waiting for your reply`} text="Accept pending requests to turn them into revenue." />}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Insight({ I, title, text }: { I: typeof TrendingUp; title: string; text: string }) {
  return <li className="flex gap-3 rounded-lg border border-line p-3.5"><I className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" /><span><b className="block text-[14.5px] text-ink">{title}</b><span className="text-[13.5px] text-muted">{text}</span></span></li>;
}

function TrendChart({ data, showRevpar, total, revpar }: { data: { label: string; rev: number; revpar: number }[]; showRevpar: boolean; total: number; revpar: number }) {
  const W = 760, H = 300, pl = 56, pr = showRevpar ? 56 : 16, pt = 14, pb = 30;
  const maxRev = Math.max(1000, ...data.map((d) => d.rev)), maxRp = Math.max(100, ...data.map((d) => d.revpar));
  const step = (W - pl - pr) / Math.max(1, data.length);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / maxRev);
  const y2 = (v: number) => pt + (H - pt - pb) * (1 - v / maxRp);
  const every = Math.ceil(data.length / 12);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-5 text-sm text-ink-soft">
        <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#2563EB]" /> Room revenue ({money(total)})</span>
        {showRevpar && <span className="inline-flex items-center gap-2"><i className="h-0.5 w-5 bg-[#3B2E9E]" /> RevPAR ({money(revpar)})</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue trend">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line x1={pl} x2={W - pr} y1={y(maxRev * t)} y2={y(maxRev * t)} stroke="#E8EEF6" strokeDasharray="3 4" /><text x={pl - 8} y={y(maxRev * t) + 4} textAnchor="end" fontSize="11" fill="#8A94A6">{short(maxRev * t)}</text>{showRevpar && <text x={W - pr + 8} y={y2(maxRp * t) + 4} fontSize="11" fill="#8A94A6">{short(maxRp * t)}</text>}</g>)}
        {data.map((d, i) => <rect key={i} x={pl + step * i + step * 0.22} y={y(d.rev)} width={step * 0.56} height={Math.max(0, H - pb - y(d.rev))} rx="3" fill="#2563EB"><title>{`${d.label}: ${money(d.rev)}`}</title></rect>)}
        {showRevpar && <polyline points={data.map((d, i) => `${pl + step * i + step / 2},${y2(d.revpar)}`).join(' ')} fill="none" stroke="#3B2E9E" strokeWidth="2" strokeLinejoin="round" />}
        {data.map((d, i) => (i % every === 0 ? <text key={i} x={pl + step * i + step / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#5B6577">{d.label}</text> : null))}
      </svg>
    </div>
  );
}

function Donut({ parts, total }: { parts: { label: string; value: number; color: string }[]; total: number }) {
  const r = 70, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 180 180" className="h-44 w-44 shrink-0" aria-hidden>
        <circle cx="90" cy="90" r={r} fill="none" stroke="#E8EEF6" strokeWidth="26" />
        {total > 0 && parts.map((p) => { const len = (p.value / total) * c; const el = <circle key={p.label} cx="90" cy="90" r={r} fill="none" stroke={p.color} strokeWidth="26" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 90 90)" />; offset += len; return el; })}
        <text x="90" y="86" textAnchor="middle" fontSize="15" fontWeight="700" fill="#13263A">{short(total)}</text>
        <text x="90" y="106" textAnchor="middle" fontSize="11" fill="#8A94A6">NPR total</text>
      </svg>
      <ul className="min-w-[160px] flex-1 space-y-3">
        {parts.map((p) => <li key={p.label} className="flex items-start justify-between gap-3 text-sm"><span className="flex items-start gap-2"><i className="mt-1 h-3 w-3 rounded-sm" style={{ background: p.color }} /><span><b className="block font-semibold text-ink">{p.label}</b><span className="text-muted">{money(p.value)}</span></span></span><b className="text-ink">{total ? ((p.value / total) * 100).toFixed(1) : '0.0'}%</b></li>)}
      </ul>
    </div>
  );
}

/* Sales & Analytics: booking sales over time, gross vs net (commission), sales by channel, sales by city,
   top properties and the booking funnel. Every number is computed from the live bookings table.
   Hotel stays are priced in NPR; tours / treks are in US$, so money charts use NPR hotel sales and the
   channel split uses booking counts (no currency mixing). */
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { Wallet, TrendingUp, Repeat2, Users, Download, Table2, BarChart3 } from 'lucide-react';
import { useAdmin, live, isStay } from './data';
import { phaseOf, usdOf } from './bits';
import { Btn, Card, Empty, Kpi, KpiRow, PageHeader, Select, Spark, Tabs, Td, Th, downloadCsv, fmt, money, pct, short, shift, today } from './kit';
import type { AdminBooking } from '../../../lib/admin';

/* Validated categorical order (dataviz reference palette, light): blue, orange, aqua, yellow. */
const S1 = '#257de0';
const S2 = '#f47230';
const CH = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const FUNNEL = ['#0e3d7e', '#0f4a96', '#1757ac', '#2370cd', '#519ced', '#84b9f3'];

interface VisitStats {
  views: number; visits: number; browsed: number; property: number; tour: number; web: number; app: number;
  daily: { day: string; visits: number; views: number }[];
  pages: { path: string; kind: string; views: number; visits: number }[];
  referrers: { referrer: string; visits: number }[];
}

type Gran = 'day' | 'week' | 'month';
/** Visit tracking started this day; visit-based ratios only use bookings made since then. */
const TRACK_FROM = '2026-12-18';
const PERIODS = [
  { value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
];
const dayOf = (b: AdminBooking) => b.created_at.slice(0, 10);
/** A booking that turned into a sale (not cancelled, declined or expired). */
const sold = (b: AdminBooking) => live(b) && phaseOf(b) !== 'cancelled';
const confirmedish = (b: AdminBooking) => ['accepted', 'paid', 'confirmed', 'completed'].includes(b.status) || b.partner_status === 'accepted';
const channelOf = (b: AdminBooking) => (b.partner_id || b.kind === 'hotel' || b.kind === 'homestay' || b.kind === 'stay' ? 0 : ['tour', 'trek', 'yatra'].includes(b.kind) ? 1 : ['cab', 'flight', 'bike'].includes(b.kind) ? 2 : 3);
const CH_NAMES = ['Hotel & homestay stays', 'Tours, treks & yatra', 'Cabs & flights', 'Tickets & other'];

export default function Analytics() {
  const { bookings, listings, loaded } = useAdmin();
  const [days, setDays] = useState('30');
  const [gran, setGran] = useState<Gran>('day');
  const [asTable, setAsTable] = useState(false);
  const [vs, setVs] = useState<VisitStats | null>(null);
  const [vsPrev, setVsPrev] = useState<VisitStats | null>(null);
  const n = Number(days);
  const t = today();
  const from = shift(t, -(n - 1));
  const prevFrom = shift(from, -n);
  const inP = (b: AdminBooking) => dayOf(b) >= from && dayOf(b) <= t;
  const inPrev = (b: AdminBooking) => dayOf(b) >= prevFrom && dayOf(b) < from;
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const get = (a: string, b: string) => supabase!.rpc('admin_visit_stats', { from_day: a, to_day: b }).then(({ data }) => data as VisitStats | null);
    void Promise.all([get(from, t), get(prevFrom, shift(from, -1))]).then(([a, b]) => { if (alive) { setVs(a); setVsPrev(b); } });
    return () => { alive = false; };
  }, [from, t, prevFrom]);
  const g = n <= 31 ? gran : gran === 'day' ? 'week' : gran;

  const cur = useMemo(() => bookings.filter(inP), [bookings, from]); // eslint-disable-line react-hooks/exhaustive-deps
  const prev = useMemo(() => bookings.filter(inPrev), [bookings, from]); // eslint-disable-line react-hooks/exhaustive-deps
  const stays = (xs: AdminBooking[]) => xs.filter((b) => isStay(b) && sold(b));
  const gross = (xs: AdminBooking[]) => stays(xs).reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const net = (xs: AdminBooking[]) => stays(xs).reduce((s, b) => s + (b.commission_npr ?? 0), 0);
  const conv = (xs: AdminBooking[]) => (xs.length ? (xs.filter(confirmedish).length / xs.length) * 100 : 0);
  const aov = (xs: AdminBooking[]) => (stays(xs).length ? gross(xs) / stays(xs).length : 0);
  const usd = cur.filter((b) => !isStay(b) && sold(b)).reduce((s, b) => s + usdOf(b), 0);

  /* time buckets */
  const buckets = useMemo(() => {
    const out: { key: string; label: string; from: string; to: string }[] = [];
    if (g === 'day') for (let i = 0; i < n; i++) { const d = shift(from, i); out.push({ key: d, label: fmt(d, n <= 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' }), from: d, to: d }); }
    else if (g === 'week') for (let d = from; d <= t; d = shift(d, 7)) { const e = shift(d, 6) > t ? t : shift(d, 6); out.push({ key: d, label: fmt(d), from: d, to: e }); }
    else {
      let m = from.slice(0, 7);
      while (m <= t.slice(0, 7)) {
        const s = `${m}-01` < from ? from : `${m}-01`;
        const [y, mo] = m.split('-').map(Number);
        const nextM = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
        const e = shift(`${nextM}-01`, -1) > t ? t : shift(`${nextM}-01`, -1);
        out.push({ key: m, label: new Date(`${m}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), from: s, to: e });
        m = nextM;
      }
    }
    return out.map((k) => {
      const xs = cur.filter((b) => dayOf(b) >= k.from && dayOf(b) <= k.to);
      return { ...k, gross: gross(xs), net: net(xs), orders: stays(xs).length, all: xs.length };
    });
  }, [cur, from, t, g, n]); // eslint-disable-line react-hooks/exhaustive-deps

  const channels = CH_NAMES.map((name, i) => {
    const xs = cur.filter((b) => sold(b) && channelOf(b) === i);
    return { name, count: xs.length, npr: xs.reduce((s, b) => s + (b.total_npr ?? 0), 0), usd: xs.reduce((s, b) => s + (isStay(b) ? 0 : usdOf(b)), 0) };
  });
  const chTotal = channels.reduce((s, c) => s + c.count, 0);

  const cityOf = (b: AdminBooking) => listings.find((l) => l.slug === b.stay_slug)?.city || b.location || 'Other';
  const regions = useMemo(() => {
    const m = new Map<string, { orders: number; gross: number; prev: number }>();
    for (const b of stays(cur)) { const c = cityOf(b); const x = m.get(c) ?? { orders: 0, gross: 0, prev: 0 }; x.orders++; x.gross += b.total_npr ?? 0; m.set(c, x); }
    for (const b of stays(prev)) { const c = cityOf(b); const x = m.get(c); if (x) x.prev += b.total_npr ?? 0; }
    return [...m].map(([city, x]) => ({ city, ...x, props: listings.filter((l) => l.status === 'live' && l.city === city).length })).sort((a, b) => b.gross - a.gross);
  }, [cur, prev, listings]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = useMemo(() => {
    const m = new Map<string, { name: string; orders: number; gross: number; net: number }>();
    for (const b of stays(cur)) {
      const k = b.stay_slug ?? 'other';
      const x = m.get(k) ?? { name: listings.find((l) => l.slug === k)?.name ?? (b.details?.stay as string) ?? k, orders: 0, gross: 0, net: 0 };
      x.orders++; x.gross += b.total_npr ?? 0; x.net += b.commission_npr ?? 0; m.set(k, x);
    }
    return [...m.values()].sort((a, b) => b.gross - a.gross).slice(0, 6);
  }, [cur, listings]);  

  const tracked = cur.filter((b) => dayOf(b) >= TRACK_FROM);
  const funnel = [
    { label: 'Visits (website + app)', n: vs?.visits ?? 0 },
    { label: 'Browsed hotels, tours or places', n: vs?.browsed ?? 0 },
    { label: 'Opened a property or tour page', n: (vs?.property ?? 0) + (vs?.tour ?? 0) },
    { label: 'Booking requests', n: tracked.length },
    { label: 'Confirmed or paid', n: tracked.filter(confirmedish).filter((b) => b.status !== 'cancelled').length },
    { label: 'Stayed / trip completed', n: tracked.filter((b) => phaseOf(b) === 'completed').length },
  ];

  const g0 = gross(cur), g1 = gross(prev);
  const exportCsv = () => downloadCsv(`mountain-planet-sales-${from}-to-${t}.csv`, ['Period start', 'Period end', 'Hotel bookings', 'All bookings', 'Gross sales NPR', 'Net (commission) NPR'],
    buckets.map((k) => [k.from, k.to, k.orders, k.all, k.gross, k.net]));

  return (
    <>
      <PageHeader title="Sales & Analytics" sub={`Booking sales, commission, channels, cities and the booking funnel · ${fmt(from, { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmt(t, { day: 'numeric', month: 'short', year: 'numeric' })}, compared with the ${n} days before.`}
        actions={<><Select label="Period" value={days} onChange={(v) => { setDays(v); if (Number(v) > 31 && gran === 'day') setGran('week'); if (Number(v) <= 7) setGran('day'); }} options={PERIODS} /><Btn icon={Download} onClick={exportCsv}>Export report</Btn></>} />

      <KpiRow>
        <Kpi I={Wallet} label="Hotel gross sales" value={loaded ? money(g0) : '…'} valueSize="text-[24px]" delta={pct(g0, g1)} deltaLabel="vs previous period" />
        <Kpi I={TrendingUp} tone="text-emerald-600" label="Platform net sales" value={money(net(cur))} valueSize="text-[24px]" note={<>{g0 ? `${((net(cur) / g0) * 100).toFixed(1)}% take rate` : 'Commission on hotel stays'}{usd ? ` · + US$ ${Math.round(usd).toLocaleString('en-US')} tours & treks` : ''}</>} />
        <Kpi I={Users} label="Visits" value={vs ? vs.visits.toLocaleString('en-IN') : '…'} delta={vs && vsPrev?.visits ? pct(vs.visits, vsPrev.visits) : null} deltaLabel="vs previous" note={vs ? `${vs.views.toLocaleString('en-IN')} page views · ${vs.web} website · ${vs.app} app` : 'Loading…'} extra={vs && vs.daily.length > 1 ? <Spark values={vs.daily.map((d) => d.visits)} color={S1} /> : undefined} />
        <Kpi I={Repeat2} label="Visit → booking request" value={vs?.visits ? `${((tracked.length / vs.visits) * 100).toFixed(2)}%` : '—'} note={`${cur.length} request(s) · ${cur.length ? conv(cur).toFixed(0) : 0}% confirmed · avg hotel booking ${money(aov(cur))}`} />
      </KpiRow>

      <div className="grid gap-6 2xl:grid-cols-[1fr_440px]">
        <Card title="Sales over time" right={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs value={g} onChange={setGran} tabs={[...(n <= 31 ? [{ id: 'day' as Gran, label: 'Daily' }] : []), { id: 'week', label: 'Weekly' }, { id: 'month', label: 'Monthly' }]} />
            <button type="button" onClick={() => setAsTable((x) => !x)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-ink hover:bg-slate-50" aria-pressed={asTable}>{asTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}{asTable ? 'Chart' : 'Table'}</button>
          </div>}>
          {asTable ? (
            <div className="max-h-[360px] overflow-auto">
              <table className="w-full"><thead className="sticky top-0 bg-[#F9FAFC]"><tr><Th>Period</Th><Th right>Hotel bookings</Th><Th right>Gross sales</Th><Th right>Net (commission)</Th></tr></thead>
                <tbody className="divide-y divide-line">{buckets.map((k) => <tr key={k.key}><Td>{k.from === k.to ? fmt(k.from) : `${fmt(k.from)} – ${fmt(k.to)}`}</Td><Td right>{k.orders}</Td><Td right>{money(k.gross)}</Td><Td right>{money(k.net)}</Td></tr>)}</tbody></table>
            </div>
          ) : <SalesChart data={buckets} />}
        </Card>

        <Card title="Bookings by channel">
          {chTotal === 0 ? <p className="text-sm text-muted">No bookings in this period.</p> : (
            <div className="flex flex-col items-center gap-6 sm:flex-row 2xl:flex-col">
              <Donut values={channels.map((c) => c.count)} total={chTotal} />
              <ul className="w-full space-y-3">
                {channels.map((c, i) => (
                  <li key={c.name} className="flex items-start gap-3">
                    <i className="mt-1.5 h-3 w-3 shrink-0 rounded-sm" style={{ background: CH[i] }} />
                    <span className="min-w-0 flex-1"><b className="block text-[15px] font-semibold text-ink">{c.name}</b><span className="text-[13px] text-muted">{c.count} booking(s){c.npr ? ` · ${money(c.npr)}` : ''}{c.usd ? ` · US$ ${Math.round(c.usd).toLocaleString('en-US')}` : ''}</span></span>
                    <b className="text-[15px] text-ink">{((c.count / chTotal) * 100).toFixed(0)}%</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 2xl:grid-cols-[1fr_440px]">
        <div className="space-y-6">
          <Card title="Sales by city" pad={false}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>City</Th><Th right>Live properties</Th><Th right>Bookings</Th><Th right>Gross sales</Th><Th right>vs previous</Th><Th right>Share</Th></tr></thead>
                <tbody className="divide-y divide-line">
                  {regions.map((r) => (
                    <tr key={r.city} className="hover:bg-slate-50">
                      <Td><b className="font-semibold text-ink">{r.city}</b></Td><Td right>{r.props}</Td><Td right>{r.orders}</Td><Td right className="whitespace-nowrap">{money(r.gross)}</Td>
                      <Td right>{r.prev ? <Growth v={pct(r.gross, r.prev)} /> : <span className="text-[13px] text-muted">New</span>}</Td>
                      <Td right>{g0 ? `${((r.gross / g0) * 100).toFixed(1)}%` : '—'}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loaded && regions.length === 0 && <Empty>No hotel sales in this period.</Empty>}
            </div>
          </Card>
          <Card title="Top properties" pad={false}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Property</Th><Th right>Bookings</Th><Th right>Gross sales</Th><Th right>Commission</Th><Th right>Share</Th></tr></thead>
                <tbody className="divide-y divide-line">
                  {top.map((x) => (
                    <tr key={x.name} className="hover:bg-slate-50"><Td><b className="font-semibold text-ink">{x.name}</b></Td><Td right>{x.orders}</Td><Td right className="whitespace-nowrap">{money(x.gross)}</Td><Td right className="whitespace-nowrap">{money(x.net)}</Td><Td right>{g0 ? `${((x.gross / g0) * 100).toFixed(1)}%` : '—'}</Td></tr>
                  ))}
                </tbody>
              </table>
              {loaded && top.length === 0 && <Empty>No hotel sales in this period.</Empty>}
            </div>
          </Card>
          <div className="grid gap-6 2xl:grid-cols-[1fr_300px]">
            <Card title="Most visited pages" pad={false}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px]">
                  <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Page</Th><Th right>Visits</Th><Th right>Page views</Th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {(vs?.pages ?? []).map((p) => (
                      <tr key={p.path} className="hover:bg-slate-50"><Td><a href={p.path} target="_blank" rel="noreferrer" className="font-medium text-ink hover:underline">{pageName(p.path, listings)}</a><span className="block text-[12.5px] text-muted">{p.path}</span></Td><Td right>{p.visits}</Td><Td right>{p.views}</Td></tr>
                    ))}
                  </tbody>
                </table>
                {vs && vs.pages.length === 0 && <Empty>No visits recorded in this period yet.</Empty>}
              </div>
            </Card>
            <Card title="Where visitors come from">
              {!vs?.referrers.length ? <p className="text-sm text-muted">No referring websites yet. Visits typed in directly or from the app aren’t listed here.</p> : (
                <ul className="space-y-3 text-[15px]">{vs.referrers.map((r) => <li key={r.referrer} className="flex justify-between gap-3"><span className="truncate text-ink">{r.referrer}</span><b className="text-ink">{r.visits}</b></li>)}</ul>
              )}
            </Card>
          </div>
        </div>

        <Card title="Booking funnel">
          <ul className="space-y-4">
            {funnel.map((f, i) => {
              const base = funnel[0].n;
              const w = base ? Math.min(100, (f.n / base) * 100) : 0;
              return (
                <li key={f.label}>
                  <div className="mb-1.5 flex justify-between gap-3 text-[14.5px]"><span className="text-ink">{f.label}</span><b className="text-ink">{f.n} <span className="font-normal text-muted">({w.toFixed(0)}%)</span></b></div>
                  <div className="h-8 rounded bg-[#F1F4F8]"><div className="h-full rounded" style={{ width: `${Math.max(w, f.n ? 2 : 0)}%`, background: FUNNEL[i] }} /></div>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-[13px] text-muted">Visits are counted anonymously (one visit = one browser tab session or one app launch). Visit tracking started on 18 Dec 2026, so the booking steps here only count bookings made since then.</p>
        </Card>
      </div>
    </>
  );
}

function Growth({ v }: { v: number }) {
  const up = v >= 0;
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-[13px] font-semibold ${up ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{up ? '▲ +' : '▼ '}{v.toFixed(1)}%</span>;
}

/* Bars = gross hotel sales, line = net (commission). Same unit (NPR) → one shared y-axis. */
function SalesChart({ data }: { data: { key: string; label: string; from: string; to: string; gross: number; net: number; orders: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 280, L = 52, R = 12, T = 14, B = 34;
  const max = Math.max(1, ...data.map((d) => d.gross));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const cw = (W - L - R) / Math.max(1, data.length);
  const bw = Math.max(3, Math.min(42, cw * 0.56));
  const x = (i: number) => L + cw * i + cw / 2;
  const every = Math.ceil(data.length / 9);
  const h = hover != null ? data[hover] : null;
  if (data.every((d) => d.gross === 0)) return <p className="py-16 text-center text-sm text-muted">No hotel sales in this period yet.</p>;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Gross and net hotel sales over time" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#E8EDF3" strokeDasharray={v ? '3 4' : undefined} /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#6B7787">{short(v)}</text></g>
        ))}
        {data.map((d, i) => {
          const bh = y(0) - y(d.gross);
          return (
            <g key={d.key}>
              {d.gross > 0 && <path d={roundTop(x(i) - bw / 2, y(d.gross), bw, bh, Math.min(4, bh))} fill={S1} opacity={hover == null || hover === i ? 1 : 0.45} />}
              {i % every === 0 && <text x={x(i)} y={H - 12} textAnchor="middle" fontSize="13" fill="#6B7787">{d.label}</text>}
            </g>
          );
        })}
        <polyline points={data.map((d, i) => `${x(i)},${y(d.net)}`).join(' ')} fill="none" stroke={S2} strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) => (d.net > 0 || hover === i) && <circle key={d.key} cx={x(i)} cy={y(d.net)} r="4" fill={S2} stroke="#fff" strokeWidth="2" />)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={y(0)} stroke="#9AA6B5" strokeDasharray="3 3" />}
        {data.map((d, i) => <rect key={d.key} x={L + cw * i} y={T} width={cw} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} />)}
      </svg>
      {h && hover != null && (
        <div className="pointer-events-none absolute top-2 z-10 w-max rounded-lg border border-line bg-white px-3.5 py-2.5 text-[13.5px] shadow-lg" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 90px), calc(100% - 200px))` }}>
          <b className="mb-1 block text-ink">{h.from === h.to ? fmt(h.from, { weekday: 'short', day: 'numeric', month: 'short' }) : `${fmt(h.from)} – ${fmt(h.to)}`}</b>
          <span className="flex items-center gap-2 text-ink"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: S1 }} />{money(h.gross)} gross</span>
          <span className="flex items-center gap-2 text-ink"><i className="h-0.5 w-3" style={{ background: S2 }} />{money(h.net)} net</span>
          <span className="text-muted">{h.orders} hotel booking(s)</span>
        </div>
      )}
      <div className="mt-2 flex justify-center gap-6 text-[14px] text-ink">
        <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm" style={{ background: S1 }} />Gross sales</span>
        <span className="inline-flex items-center gap-2"><i className="h-0.5 w-4" style={{ background: S2 }} />Net sales (commission)</span>
      </div>
    </div>
  );
}

function Donut({ values, total }: { values: number[]; total: number }) {
  const r = 70, sw = 26, c = 2 * Math.PI * r;
  const lens = values.map((v) => (v / total) * c);
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  const gap = values.filter(Boolean).length > 1 ? 2 : 0;
  return (
    <svg viewBox="0 0 200 200" className="h-48 w-48 shrink-0" role="img" aria-label="Bookings by channel">
      {values.map((v, i) => {
        if (!v) return null;
        return <circle key={i} cx="100" cy="100" r={r} fill="none" stroke={CH[i]} strokeWidth={sw} strokeDasharray={`${Math.max(0, lens[i] - gap)} ${c}`} strokeDashoffset={-starts[i]} transform="rotate(-90 100 100)"><title>{`${CH_NAMES[i]}: ${v}`}</title></circle>;
      })}
      <text x="100" y="98" textAnchor="middle" fontSize="28" fontWeight="700" fill="#1F2533">{total}</text>
      <text x="100" y="120" textAnchor="middle" fontSize="13" fill="#6B7787">bookings</text>
    </svg>
  );
}

const pageName = (path: string, listings: { slug: string; name: string }[]) => {
  if (path === '/') return 'Home page';
  const m = path.match(/^\/(?:book|stays)\/([^/]+)$/);
  const l = m && listings.find((x) => x.slug === m[1]);
  if (l) return l.name;
  return path.split('/').filter(Boolean).map((w) => w.replace(/-/g, ' ')).join(' › ').replace(/^./, (c) => c.toUpperCase());
};
const niceStep = (raw: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1))); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
const roundTop = (x: number, y: number, w: number, h: number, r: number) => `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;

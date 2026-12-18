// Admin: Sales & Analytics — hotel sales, commission, visits, channels, cities, top properties and the booking funnel.
// Same figures as the website's Sales & Analytics page.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { badgesOf, confirmedish, fmtDay, live, money, pct, phaseOf, shift, today, usd, usdOf, useAdminData, type AdminBooking } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Bar, Chips, Kpi, KpiGrid, MiniBars, Panel, Row, k } from '@/components/partnerKit';
import { ChartLineUpIcon, CurrencyCircleDollarIcon, TrendUpIcon, UsersIcon } from '@/components/icons';

interface VisitStats {
  views: number; visits: number; browsed: number; property: number; tour: number; web: number; app: number;
  daily: { day: string; visits: number; views: number }[];
  pages: { path: string; kind: string; views: number; visits: number }[];
  referrers: { referrer: string; visits: number }[];
}
/** Visit tracking started this day; visit-based ratios only use bookings made since then. */
const TRACK_FROM = '2026-12-18';
type Days = '7' | '30' | '90' | '365';
type View_ = 'chart' | 'table';

const dayOfB = (b: AdminBooking) => b.created_at.slice(0, 10);
const isStay = (b: AdminBooking) => !!b.partner_id || b.total_npr != null;
const sold = (b: AdminBooking) => live(b) && phaseOf(b) !== 'cancelled';
const channelIdx = (b: AdminBooking) => (b.partner_id || ['hotel', 'homestay', 'stay'].includes(b.kind) ? 0 : ['tour', 'trek', 'yatra'].includes(b.kind) ? 1 : ['cab', 'flight', 'bike'].includes(b.kind) ? 2 : 3);
const CH_NAMES = ['Hotel & homestay stays', 'Tours, treks & yatra', 'Cabs & flights', 'Tickets & other'];
// validated categorical order (same as the website chart)
const CH_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const FUNNEL = ['#0e3d7e', '#0f4a96', '#1757ac', '#2370cd', '#519ced', '#84b9f3'];

export default function AdminAnalytics() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const [days, setDays] = useState<Days>('30');
  const [view, setView] = useState<View_>('chart');
  const [vs, setVs] = useState<VisitStats | null>(null);
  const [vsPrev, setVsPrev] = useState<VisitStats | null>(null);
  const n = Number(days);
  const t = today();
  const from = shift(t, -(n - 1));
  const prevFrom = shift(from, -n);

  useEffect(() => {
    if (!supabase || !isAdmin) return;
    let alive = true;
    const get = (a: string, b: string) => supabase!.rpc('admin_visit_stats', { from_day: a, to_day: b }).then(({ data }) => data as VisitStats | null);
    Promise.all([get(from, t), get(prevFrom, shift(from, -1))]).then(([a, b]) => { if (alive) { setVs(a); setVsPrev(b); } }).catch(() => {});
    return () => { alive = false; };
  }, [from, prevFrom, t, isAdmin]);

  const s = useMemo(() => {
    const cur = d.bookings.filter((b) => dayOfB(b) >= from && dayOfB(b) <= t);
    const prev = d.bookings.filter((b) => dayOfB(b) >= prevFrom && dayOfB(b) < from);
    const stays = (xs: AdminBooking[]) => xs.filter((b) => isStay(b) && sold(b));
    const gross = (xs: AdminBooking[]) => stays(xs).reduce((x, b) => x + (b.total_npr ?? 0), 0);
    const net = (xs: AdminBooking[]) => stays(xs).reduce((x, b) => x + (b.commission_npr ?? 0), 0);
    // buckets: days up to a month, weeks up to 90 days, months beyond
    const g = n <= 31 ? 'day' : n <= 90 ? 'week' : 'month';
    const buckets: { label: string; from: string; to: string }[] = [];
    if (g === 'day') for (let i = 0; i < n; i++) { const x = shift(from, i); buckets.push({ label: n <= 7 ? new Date(`${x}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short' }) : String(Number(x.slice(8))), from: x, to: x }); }
    else if (g === 'week') for (let x = from; x <= t; x = shift(x, 7)) buckets.push({ label: fmtDay(x), from: x, to: shift(x, 6) > t ? t : shift(x, 6) });
    else for (let i = 11; i >= 0; i--) {
      const m = new Date(`${t.slice(0, 7)}-01T00:00:00`); m.setMonth(m.getMonth() - i);
      const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      const next = new Date(m); next.setMonth(next.getMonth() + 1);
      const end = shift(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`, -1);
      buckets.push({ label: m.toLocaleDateString('en-GB', { month: 'short' }), from: key < from.slice(0, 7) ? from : `${key}-01`, to: end > t ? t : end });
    }
    const series = buckets.map((x) => { const xs = cur.filter((b) => dayOfB(b) >= x.from && dayOfB(b) <= x.to); return { label: x.label, from: x.from, to: x.to, rev: gross(xs), net: net(xs), orders: stays(xs).length }; });
    const channels = CH_NAMES.map((name, i) => {
      const xs = cur.filter((b) => sold(b) && channelIdx(b) === i);
      return { name, count: xs.length, npr: xs.reduce((x, b) => x + (b.total_npr ?? 0), 0), usd: xs.reduce((x, b) => x + (isStay(b) ? 0 : usdOf(b)), 0) };
    });
    const cityOf = (b: AdminBooking) => d.listings.find((l) => l.slug === b.stay_slug)?.city || b.location || 'Other';
    const cities = new Map<string, { orders: number; gross: number }>();
    for (const b of stays(cur)) { const c = cityOf(b); const x = cities.get(c) ?? { orders: 0, gross: 0 }; x.orders++; x.gross += b.total_npr ?? 0; cities.set(c, x); }
    const props = new Map<string, { name: string; orders: number; gross: number; net: number }>();
    for (const b of stays(cur)) {
      const key = b.stay_slug ?? 'other';
      const x = props.get(key) ?? { name: d.listings.find((l) => l.slug === key)?.name ?? key, orders: 0, gross: 0, net: 0 };
      x.orders++; x.gross += b.total_npr ?? 0; x.net += b.commission_npr ?? 0; props.set(key, x);
    }
    const tracked = cur.filter((b) => dayOfB(b) >= TRACK_FROM);
    return {
      cur, g0: gross(cur), g1: gross(prev), n0: net(cur), n1: net(prev), orders: stays(cur).length,
      usdSales: cur.filter((b) => !isStay(b) && sold(b)).reduce((x, b) => x + usdOf(b), 0),
      confirmedPct: cur.length ? (cur.filter(confirmedish).length / cur.length) * 100 : 0,
      series, gran: g, channels, chTotal: channels.reduce((x, c) => x + c.count, 0),
      cities: [...cities].sort((a, b) => b[1].gross - a[1].gross),
      props: [...props.values()].sort((a, b) => b.gross - a.gross).slice(0, 8),
      tracked,
    };
  }, [d.bookings, d.listings, from, prevFrom, t, n]);

  const funnel = [
    { label: 'Visits (website + app)', n: vs?.visits ?? 0 },
    { label: 'Browsed hotels, tours or places', n: vs?.browsed ?? 0 },
    { label: 'Opened a property or tour page', n: (vs?.property ?? 0) + (vs?.tour ?? 0) },
    { label: 'Booking requests', n: s.tracked.length },
    { label: 'Confirmed or paid', n: s.tracked.filter(confirmedish).filter((b) => b.status !== 'cancelled').length },
    { label: 'Stayed / trip completed', n: s.tracked.filter((b) => phaseOf(b) === 'completed').length },
  ];
  const base = funnel[0].n;
  const pageName = (path: string) => {
    if (path === '/') return 'Home page';
    const m = path.match(/^\/(?:book|stays)\/([^/]+)$/);
    const l = m && d.listings.find((x) => x.slug === m[1]);
    if (l) return l.name;
    return path.split('/').filter(Boolean).map((w) => w.replace(/-/g, ' ')).join(' › ').replace(/^./, (c) => c.toUpperCase());
  };

  return (
    <AdminScreen title="Sales & analytics" sub={`${fmtDay(from)} – ${fmtDay(t)}, compared with the ${n} days before.`} tab="sales" badges={badgesOf(d)} refreshing={d.refreshing} onRefresh={d.refresh}>
      <Chips value={days} onChange={setDays} items={[{ id: '7', label: 'Last 7 days' }, { id: '30', label: 'Last 30 days' }, { id: '90', label: 'Last 90 days' }, { id: '365', label: 'Last 12 months' }]} />
      <View style={{ height: 12 }} />
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <>
          {d.error ? <Text style={[k.meta, { color: colors.destructive, marginBottom: 10 }]}>{d.error}</Text> : null}
          <KpiGrid>
            <Kpi icon={CurrencyCircleDollarIcon} label="Hotel gross sales" value={money(s.g0)} delta={pct(s.g0, s.g1)} note="vs previous" />
            <Kpi icon={TrendUpIcon} label="Platform net sales" value={money(s.n0)} note={`${s.g0 ? ((s.n0 / s.g0) * 100).toFixed(1) : '0'}% take${s.usdSales ? ` · + ${usd(s.usdSales)} tours` : ''}`} tint="#15803D" />
            <Kpi icon={UsersIcon} label="Visits" value={vs ? String(vs.visits) : '…'} delta={vs && vsPrev ? pct(vs.visits, vsPrev.visits) : null} note={vs ? `${vs.views} views` : undefined} />
            <Kpi icon={ChartLineUpIcon} label="Visit → booking" value={vs?.visits ? `${((s.tracked.length / vs.visits) * 100).toFixed(1)}%` : '—'} note={`${s.cur.length} request(s) · ${s.confirmedPct.toFixed(0)}% confirmed`} />
          </KpiGrid>

          <Panel title={`Hotel gross sales by ${s.gran}`}>
            <View style={{ marginBottom: 10 }}><Chips value={view} onChange={setView} items={[{ id: 'chart', label: 'Chart' }, { id: 'table', label: 'Table' }]} /></View>
            {view === 'chart' ? (
              <>
                <MiniBars data={s.series} height={140} />
                <Text style={[k.meta, { marginTop: 8 }]}>{s.orders} stay booking(s) · total {money(s.g0)} · commission {money(s.n0)}{vs ? ` · visits: website ${vs.web}, app ${vs.app}` : ''}</Text>
              </>
            ) : s.series.filter((x) => x.orders).length === 0 ? <Text style={k.meta}>No hotel sales in this period.</Text> : s.series.filter((x) => x.orders).map((x, i) => (
              <Row key={x.from} first={i === 0}>
                <Text style={[k.rowTitle, { flex: 1 }]}>{x.from === x.to ? fmtDay(x.from) : `${fmtDay(x.from)} – ${fmtDay(x.to)}`}</Text>
                <View style={{ alignItems: 'flex-end' }}><Text style={k.rowTitle}>{money(x.rev)}</Text><Text style={k.meta}>{x.orders} stay(s) · net {money(x.net)}</Text></View>
              </Row>
            ))}
          </Panel>

          <Panel title="Bookings by channel">
            {s.channels.map((c, i) => (
              <View key={c.name} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: CH_COLORS[i] }} />
                  <Text style={[k.rowTitle, { flex: 1, fontSize: 13.5 }]}>{c.name}</Text>
                  <Text style={k.meta}>{c.count} · {s.chTotal ? Math.round((c.count / s.chTotal) * 100) : 0}%</Text>
                </View>
                <Bar value={s.chTotal ? (c.count / s.chTotal) * 100 : 0} color={CH_COLORS[i]} />
                {c.npr || c.usd ? <Text style={[k.meta, { marginTop: 4 }]}>{c.npr ? money(c.npr) : ''}{c.npr && c.usd ? ' + ' : ''}{c.usd ? usd(c.usd) : ''}</Text> : null}
              </View>
            ))}
          </Panel>

          <Panel title="Sales by city">
            {s.cities.length === 0 ? <Text style={k.meta}>No hotel sales in this period.</Text> : s.cities.map(([city, x], i) => (
              <Row key={city} first={i === 0}>
                <View style={{ flex: 1 }}><Text style={k.rowTitle}>{city}</Text><Text style={k.meta}>{x.orders} booking(s) · {d.listings.filter((l) => l.status === 'live' && l.city === city).length} live propert{d.listings.filter((l) => l.status === 'live' && l.city === city).length === 1 ? 'y' : 'ies'}</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text style={k.rowTitle}>{money(x.gross)}</Text><Text style={k.meta}>{s.g0 ? ((x.gross / s.g0) * 100).toFixed(1) : 0}%</Text></View>
              </Row>
            ))}
          </Panel>

          <Panel title="Top properties">
            {s.props.length === 0 ? <Text style={k.meta}>No hotel sales in this period.</Text> : s.props.map((x, i) => (
              <Row key={x.name} first={i === 0}>
                <View style={{ flex: 1, minWidth: 0 }}><Text style={k.rowTitle} numberOfLines={1}>{x.name}</Text><Text style={k.meta}>{x.orders} booking(s) · commission {money(x.net)}</Text></View>
                <Text style={k.rowTitle}>{money(x.gross)}</Text>
              </Row>
            ))}
          </Panel>

          <Panel title="Booking funnel">
            {funnel.map((f, i) => (
              <View key={f.label} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5, gap: 8 }}>
                  <Text style={[k.meta, { color: colors.onSurface, flex: 1 }]}>{f.label}</Text>
                  <Text style={k.meta}><Text style={{ fontWeight: '700', color: colors.onSurface }}>{f.n}</Text> ({base ? Math.round((f.n / base) * 100) : 0}%)</Text>
                </View>
                <Bar value={base ? (f.n / base) * 100 : 0} color={FUNNEL[i]} />
              </View>
            ))}
            <Text style={k.meta}>Visits are counted anonymously (one visit = one browser tab session or one app launch). Tracking started on 18 Dec 2026, so the booking steps only count bookings made since then.</Text>
          </Panel>

          <Panel title="Most visited pages">
            {!vs ? <ActivityIndicator color={colors.primary} /> : vs.pages.length === 0 ? <Text style={k.meta}>No visits recorded in this period yet.</Text> : vs.pages.map((p, i) => (
              <Row key={p.path} first={i === 0}>
                <View style={{ flex: 1, minWidth: 0 }}><Text style={k.rowTitle} numberOfLines={1}>{pageName(p.path)}</Text><Text style={k.meta} numberOfLines={1}>{p.path}</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text style={k.rowTitle}>{p.visits}</Text><Text style={k.meta}>{p.views} view(s)</Text></View>
              </Row>
            ))}
          </Panel>

          <Panel title="Where visitors come from">
            {!vs?.referrers.length ? <Text style={k.meta}>No referring websites yet. Visits typed in directly or from the app aren’t listed here.</Text> : vs.referrers.map((r, i) => (
              <Row key={r.referrer} first={i === 0}><Text style={[k.rowTitle, { flex: 1 }]} numberOfLines={1}>{r.referrer}</Text><Text style={k.rowTitle}>{r.visits}</Text></Row>
            ))}
          </Panel>
        </>
      )}
    </AdminScreen>
  );
}

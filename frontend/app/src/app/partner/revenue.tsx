// Partner: Revenue & analytics — revenue, RevPAR, ADR, room nights vs previous period, trend chart,
// payment mix, breakdown by room category and insights. All from confirmed bookings.
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { usePartnerWs, at, confirmed, diff, fmt, nightsOf, npr, pct, shift, stats, today } from '@/lib/partnerWs';
import { Gutter, Screen } from '@/components/ui';
import { BackHeader } from '@/components/BackHeader';
import { Bar, Kpi, KpiGrid, MiniBars, PageTitle, Panel, Row, Tabs, k } from '@/components/partnerKit';
import { CalendarBlankIcon, ChartBarIcon, CurrencyCircleDollarIcon, TrendUpIcon, WalletIcon } from '@/components/icons';

type Range = '30' | 'month' | '90' | 'year';
const rangeOf = (r: Range): [string, string] => { const t = today(); return r === 'month' ? [`${t.slice(0, 7)}-01`, t] : r === '90' ? [shift(t, -89), t] : r === 'year' ? [`${t.slice(0, 4)}-01-01`, t] : [shift(t, -29), t]; };

export default function PartnerRevenue() {
  const { bookings, cal, rooms } = usePartnerWs();
  const [range, setRange] = useState<Range>('30');
  const [from, to] = rangeOf(range);
  const len = diff(from, to) + 1;
  const cur = useMemo(() => stats(bookings, cal, from, to), [bookings, cal, from, to]);
  const old = useMemo(() => stats(bookings, cal, shift(from, -len), shift(from, -1)), [bookings, cal, from, len]);
  const nights = useMemo(() => bookings.filter(confirmed).flatMap(nightsOf).filter((n) => n.day >= from && n.day <= to), [bookings, from, to]);
  const step = len > 45 ? 7 : 1;
  const chart = Array.from({ length: Math.ceil(len / step) }, (_, i) => { const a = shift(from, i * step); let rev = 0; for (let j = 0; j < step; j++) { const d = shift(a, j); rev += nights.filter((n) => n.day === d).reduce((s, n) => s + n.revenue, 0); } return { label: fmt(a), rev }; });
  const atProperty = nights.filter((n) => n.b.pay_at_property).reduce((s, n) => s + n.revenue, 0);
  const byRoom = rooms.map((r) => {
    const ns = nights.filter((n) => (n.b.room_name ?? '') === r.name);
    const rev = ns.reduce((s, n) => s + n.revenue, 0), sold = ns.reduce((s, n) => s + n.rooms, 0);
    const units = (cal.get(r.id) ?? []).filter((d) => d.day >= from && d.day <= to && !d.closed).reduce((s, d) => s + d.units, 0);
    return { name: r.name, rev, sold, adr: sold ? rev / sold : 0, revpar: units ? rev / units : 0 };
  });
  const dow = Array.from({ length: 7 }, (_, i) => nights.filter((n) => at(n.day).getDay() === i).reduce((s, n) => s + n.revenue, 0));
  const best = dow.indexOf(Math.max(...dow));
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const top = [...byRoom].sort((a, b) => b.rev - a.rev)[0];

  return (
    <Screen>
      <BackHeader />
      <Gutter>
        <PageTitle title="Revenue & Analytics" sub={`${fmt(from)} – ${fmt(to, { day: 'numeric', month: 'short', year: 'numeric' })}, compared with the period before.`} />
        <View style={{ marginBottom: 12 }}><Tabs value={range} onChange={setRange} tabs={[{ id: '30', label: 'Last 30 days' }, { id: 'month', label: 'This month' }, { id: '90', label: 'Last 90 days' }, { id: 'year', label: 'This year' }]} /></View>
        <KpiGrid>
          <Kpi icon={WalletIcon} label="Total revenue" value={npr(cur.revenue)} delta={pct(cur.revenue, old.revenue)} note="vs prev." />
          <Kpi icon={ChartBarIcon} label="RevPAR" value={npr(cur.revpar)} delta={pct(cur.revpar, old.revpar)} note="per room" />
          <Kpi icon={CurrencyCircleDollarIcon} label="Avg. daily rate" value={npr(cur.adr)} delta={pct(cur.adr, old.adr)} note="vs prev." />
          <Kpi icon={CalendarBlankIcon} label="Room nights sold" value={String(cur.roomNights)} note={`${cur.occ.toFixed(1)}% occupancy`} />
        </KpiGrid>
        <Panel title={`Revenue trend (${step === 1 ? 'daily' : 'weekly'})`}><MiniBars data={chart} /></Panel>
        <Panel title="Revenue by payment type">
          {[['Paid online', cur.revenue - atProperty, '#1E3A8A'], ['Paid at property', atProperty, '#2563EB']].map(([l, v, c]) => (
            <View key={l as string} style={{ marginBottom: 10, gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={k.rowTitle}>{l}</Text><Text style={k.meta}>{npr(v as number)} · {cur.revenue ? (((v as number) / cur.revenue) * 100).toFixed(1) : '0.0'}%</Text></View>
              <Bar value={cur.revenue ? ((v as number) / cur.revenue) * 100 : 0} color={c as string} />
            </View>
          ))}
        </Panel>
        <Panel title="By room category">
          {byRoom.length === 0 ? <Text style={k.meta}>No room types yet.</Text> : byRoom.map((x, i) => (
            <Row key={x.name} first={i === 0}>
              <View style={{ flex: 1 }}><Text style={k.rowTitle} numberOfLines={1}>{x.name}</Text><Text style={k.meta}>{x.sold} room nights · ADR {npr(x.adr)} · RevPAR {npr(x.revpar)}</Text></View>
              <Text style={k.rowTitle}>{npr(x.rev)}</Text>
            </Row>
          ))}
        </Panel>
        <Panel title="Performance insights">
          {cur.revenue > 0 ? (
            <>
              <Row first><TrendUpIcon size={18} color="#16A34A" /><Text style={[k.meta, { flex: 1 }]}><Text style={k.rowTitle}>Best day: {days[best]}</Text> — {npr(dow[best])} in this period.</Text></Row>
              {top && top.rev > 0 ? <Row><ChartBarIcon size={18} color="#2563EB" /><Text style={[k.meta, { flex: 1 }]}><Text style={k.rowTitle}>Top room: {top.name}</Text> — {npr(top.rev)} from {top.sold} room night(s).</Text></Row> : null}
            </>
          ) : <Text style={k.meta}>No confirmed stays in this period yet.</Text>}
        </Panel>
      </Gutter>
    </Screen>
  );
}

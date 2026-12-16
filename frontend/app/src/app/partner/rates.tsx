// Partner: Rates & availability — week grid of room types × days (free rooms, price, closed), tap cells then
// close / open / set a price. Bulk update applies a change to a whole date range and chosen weekdays.
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { setRoomDays } from '@/lib/partnerBookings';
import { usePartnerWs, at, fmt, npr, pct, shift, today } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { Gutter, Screen } from '@/components/ui';
import { BackHeader } from '@/components/BackHeader';
import { BLUE, Btn, Kpi, KpiGrid, PageTitle, Panel, Tabs, k } from '@/components/partnerKit';
import { CaretLeftIcon, CaretRightIcon, CurrencyCircleDollarIcon, LockIcon, RecordIcon, TagIcon } from '@/components/icons';

const monday = (s: string) => shift(s, -((at(s).getDay() + 6) % 7));
const W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function PartnerRates() {
  const { rooms, cal, refreshCal, refreshListing } = usePartnerWs();
  const { toast } = useStore();
  const t = today();
  const [start, setStart] = useState(() => monday(t));
  const [sel, setSel] = useState<{ room: string; day: string }[]>([]);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'grid' | 'bulk'>('grid');
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i));
  const byRoom = useMemo(() => new Map([...cal.entries()].map(([id, d]) => [id, new Map(d.map((x) => [x.day, x]))])), [cal]);
  const totalUnits = rooms.reduce((s, r) => s + r.units, 0);
  const free = rooms.reduce((s, r) => { const d = byRoom.get(r.id)?.get(t); return s + (d ? (d.closed ? 0 : Math.max(0, d.units - d.booked)) : r.units); }, 0);
  const avg = (from: string) => { let sum = 0, n = 0; for (const r of rooms) for (let i = 0; i < 7; i++) { const d = byRoom.get(r.id)?.get(shift(from, i)); if (d && !d.closed) { sum += d.price_npr; n++; } } return n ? sum / n : 0; };
  const cells = rooms.flatMap((r) => days.map((d) => byRoom.get(r.id)?.get(d))).filter(Boolean);
  const isSel = (room: string, day: string) => sel.some((x) => x.room === room && x.day === day);
  const toggle = (room: string, day: string) => { if (day < t) return; setSel((s) => (isSel(room, day) ? s.filter((x) => !(x.room === room && x.day === day)) : [...s, { room, day }])); };

  const apply = async (change: { closed?: boolean; price?: number; resetPrice?: boolean }, list = sel) => {
    if (!list.length) return;
    setBusy(true);
    try {
      const groups = new Map<string, string[]>();
      for (const c of list) groups.set(c.room, [...(groups.get(c.room) ?? []), c.day]);
      for (const [room, ds] of groups) await setRoomDays(room, ds, change);
      setSel([]); setPrice(''); await Promise.all([refreshCal(), refreshListing()]);
      toast('Updated — live on the website and app');
    } catch (e) { toast(e instanceof Error ? e.message : 'Could not update'); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <BackHeader />
      <Gutter>
        <PageTitle title="Rates & Availability" sub="Daily prices and rooms for every room type." />
        <KpiGrid>
          <Kpi icon={TagIcon} label="Base rate from" value={rooms.length ? npr(Math.min(...rooms.map((r) => r.price_npr))) : '–'} note={`${rooms.length} room categories`} />
          <Kpi icon={RecordIcon} tint="#16A34A" label="Available today" value={`${free} rooms`} note={`of ${totalUnits} rooms`} />
          <Kpi icon={CurrencyCircleDollarIcon} label="Avg. rate next 7 days" value={npr(avg(t))} delta={avg(shift(t, -7)) ? pct(avg(t), avg(shift(t, -7))) : null} note="vs prev. week" />
          <Kpi icon={LockIcon} tint="#D97706" label="This week" value={`${cells.filter((d) => d!.closed).length} closed`} note={`${cells.filter((d) => d!.special && !d!.closed).length} special price(s)`} />
        </KpiGrid>
        <View style={{ marginBottom: 12 }}><Tabs value={mode} onChange={setMode} tabs={[{ id: 'grid', label: 'Calendar grid' }, { id: 'bulk', label: 'Bulk update' }]} /></View>

        {mode === 'grid' ? (
          <Panel flush>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 8 }}>
              <Pressable onPress={() => { setStart(shift(start, -7)); setSel([]); }} disabled={shift(start, 7) <= t} hitSlop={10} style={{ opacity: shift(start, 7) <= t ? 0.3 : 1 }} accessibilityLabel="Previous week"><CaretLeftIcon size={20} color={colors.onSurface} /></Pressable>
              <Text style={k.rowTitle}>{fmt(days[0])} – {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
              <Pressable onPress={() => { setStart(shift(start, 7)); setSel([]); }} hitSlop={10} accessibilityLabel="Next week"><CaretRightIcon size={20} color={colors.onSurface} /></Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: '#F9FAFC' }}>
                  <Text style={[k.meta, { width: 120, padding: 8 }]}>Room type</Text>
                  {days.map((d) => { const we = [5, 6].includes(at(d).getDay()); return <View key={d} style={{ width: 86, padding: 6, alignItems: 'center', backgroundColor: we ? '#FFF7E6' : undefined, borderLeftWidth: 1, borderLeftColor: colors.border }}><Text style={[k.rowTitle, { fontSize: 12.5 }]}>{W[at(d).getDay()]}</Text><Text style={k.meta}>{fmt(d)}</Text></View>; })}
                </View>
                {rooms.map((r) => (
                  <View key={r.id} style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border }}>
                    <View style={{ width: 120, padding: 8, gap: 2 }}><Text style={[k.rowTitle, { fontSize: 13 }]} numberOfLines={2}>{r.name}</Text><Text style={k.meta}>{r.units} room(s)</Text></View>
                    {days.map((d) => {
                      const x = byRoom.get(r.id)?.get(d);
                      const past = d < t;
                      if (!x) return <View key={d} style={{ width: 86, borderLeftWidth: 1, borderLeftColor: colors.border, backgroundColor: '#F8FAFC' }} />;
                      const freeN = Math.max(0, x.units - x.booked);
                      const on = isSel(r.id, d);
                      const bg = past ? '#F8FAFC' : on ? BLUE : x.closed || freeN === 0 ? '#FEF2F2' : freeN <= 2 && x.units > 2 ? '#FFF7E6' : '#ECFDF3';
                      const fg = past ? '#94A3B8' : on ? '#fff' : x.closed || freeN === 0 ? '#B91C1C' : freeN <= 2 && x.units > 2 ? '#B45309' : '#15803D';
                      return (
                        <Pressable key={d} onPress={() => toggle(r.id, d)} disabled={past} style={{ width: 86, minHeight: 70, padding: 4, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: bg, borderLeftWidth: 1, borderLeftColor: colors.border }} accessibilityRole="button" accessibilityState={{ selected: on }}>
                          <Text style={{ fontFamily: fonts.sansBold, fontSize: 11.5, color: fg }}>{x.closed ? 'Closed' : freeN === 0 ? 'Sold out' : `${freeN} free`}</Text>
                          <Text style={{ fontFamily: x.special ? fonts.sansBold : fonts.sans, fontSize: 11, color: on ? '#fff' : x.special ? '#6D28D9' : fg }}>{npr(x.price_npr).replace('NPR ', 'Rs ')}</Text>
                          <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: fg }}>{x.booked} booked</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
            {rooms.length === 0 ? <Text style={[k.meta, { padding: 14 }]}>Add a room type first.</Text> : null}
            {sel.length ? (
              <View style={{ padding: 14, gap: 10, backgroundColor: '#F5F8FF' }}>
                <Text style={k.rowTitle}>{sel.length} day(s) selected</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}><Btn label="Close" danger onPress={() => apply({ closed: true })} disabled={busy} style={{ flex: 1 }} /><Btn label="Open" onPress={() => apply({ closed: false })} disabled={busy} style={{ flex: 1 }} /><Btn label="Base rate" onPress={() => apply({ resetPrice: true })} disabled={busy} style={{ flex: 1 }} /></View>
                <View style={{ flexDirection: 'row', gap: 8 }}><TextInput value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="Price NPR" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { flex: 1 }]} /><Btn label="Set price" primary onPress={() => apply({ price: Number(price) })} disabled={busy || Number(price) < 100} /></View>
                <Pressable onPress={() => setSel([])}><Text style={[k.meta, { textDecorationLine: 'underline' }]}>Clear selection</Text></Pressable>
              </View>
            ) : <Text style={[k.meta, { padding: 14 }]}>Tap days to select them. Green = available · amber = low · red = sold out / closed · purple price = special price.</Text>}
          </Panel>
        ) : <Bulk rooms={rooms.map((r) => ({ id: r.id, name: r.name }))} busy={busy} apply={apply} />}
      </Gutter>
    </Screen>
  );
}

function Bulk({ rooms, busy, apply }: { rooms: { id: string; name: string }[]; busy: boolean; apply: (c: { closed?: boolean; price?: number; resetPrice?: boolean }, list: { room: string; day: string }[]) => Promise<void> }) {
  const { toast } = useStore();
  const [picked, setPicked] = useState<string[]>([]);
  const [daysN, setDaysN] = useState(7);
  const [startIn, setStartIn] = useState(0);
  const [wd, setWd] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [action, setAction] = useState<'price' | 'reset' | 'close' | 'open'>('price');
  const [price, setPrice] = useState('');
  const t = today();
  const from = shift(t, startIn);
  const run = async () => {
    if (action === 'price' && Number(price) < 100) return toast('Price must be at least NPR 100.');
    const ids = picked.length ? picked : rooms.map((r) => r.id);
    const ds = Array.from({ length: daysN }, (_, i) => shift(from, i)).filter((d) => wd.includes(at(d).getDay()));
    await apply(action === 'price' ? { price: Number(price) } : action === 'close' ? { closed: true } : action === 'open' ? { closed: false } : { resetPrice: true }, ids.flatMap((room) => ds.map((day) => ({ room, day }))));
  };
  const chip = (on: boolean) => [k.tab, on && k.tabOn];
  return (
    <Panel title="Bulk update rates & availability">
      <Text style={k.meta}>Room types (none = all)</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>{rooms.map((r) => { const on = picked.includes(r.id); return <Pressable key={r.id} onPress={() => setPicked((p) => (on ? p.filter((x) => x !== r.id) : [...p, r.id]))} style={chip(on)}><Text style={[k.tabText, on && { color: '#fff' }]}>{r.name}</Text></Pressable>; })}</View>
      <Text style={k.meta}>Starting</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>{[[0, 'Today'], [1, 'Tomorrow'], [7, 'In 1 week'], [30, 'In 1 month']].map(([v, l]) => <Pressable key={l} onPress={() => setStartIn(v as number)} style={chip(startIn === v)}><Text style={[k.tabText, startIn === v && { color: '#fff' }]}>{l}</Text></Pressable>)}</View>
      <Text style={k.meta}>For ({fmt(from)} – {fmt(shift(from, daysN - 1))})</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>{[7, 14, 30, 60, 90].map((n) => <Pressable key={n} onPress={() => setDaysN(n)} style={chip(daysN === n)}><Text style={[k.tabText, daysN === n && { color: '#fff' }]}>{n} days</Text></Pressable>)}</View>
      <Text style={k.meta}>Days of the week</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>{W.map((w, i) => { const on = wd.includes(i); return <Pressable key={w} onPress={() => setWd((x) => (on ? x.filter((y) => y !== i) : [...x, i]))} style={[chip(on), { paddingHorizontal: 10 }]}><Text style={[k.tabText, on && { color: '#fff' }]}>{w}</Text></Pressable>; })}</View>
      <Text style={k.meta}>Change</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>{([['price', 'Set price'], ['reset', 'Base rate'], ['close', 'Close'], ['open', 'Open']] as const).map(([v, l]) => <Pressable key={v} onPress={() => setAction(v)} style={chip(action === v)}><Text style={[k.tabText, action === v && { color: '#fff' }]}>{l}</Text></Pressable>)}</View>
      {action === 'price' ? <TextInput value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="Price per night (NPR)" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginBottom: 10 }]} /> : null}
      <Btn label={busy ? 'Updating…' : 'Apply update'} primary onPress={run} disabled={busy} />
    </Panel>
  );
}

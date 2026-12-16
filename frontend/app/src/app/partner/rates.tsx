// Partner app: Rates & availability — week day strip, per-room rate & allotment cards for the chosen day
// (tap to change price / close), and Bulk update for whole date ranges and chosen weekdays.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { setRoomDays } from '@/lib/partnerBookings';
import { usePartnerWs, at, fmt, npr, shift, today } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Btn, Panel, k } from '@/components/partnerKit';
import { CaretLeftIcon, CaretRightIcon, PencilSimpleIcon } from '@/components/icons';

const monday = (s: string) => shift(s, -((at(s).getDay() + 6) % 7));
const W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
type Change = { closed?: boolean; price?: number; resetPrice?: boolean };

export default function PartnerRates() {
  const { rooms, cal, refreshCal, refreshListing } = usePartnerWs();
  const { toast } = useStore();
  const t = today();
  const [start, setStart] = useState(() => monday(t));
  const [day, setDay] = useState(t);
  const [edit, setEdit] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i));
  const byRoom = useMemo(() => new Map([...cal.entries()].map(([id, d]) => [id, new Map(d.map((x) => [x.day, x]))])), [cal]);

  const apply = async (change: Change, list: { room: string; day: string }[]) => {
    if (!list.length) return;
    setBusy(true);
    try {
      const groups = new Map<string, string[]>();
      for (const c of list) groups.set(c.room, [...(groups.get(c.room) ?? []), c.day]);
      for (const [room, ds] of groups) await setRoomDays(room, ds, change);
      setEdit(null); setPrice(''); await Promise.all([refreshCal(), refreshListing()]);
      toast('Updated — live on the website and app');
    } catch (e) { toast(e instanceof Error ? e.message : 'Could not update'); } finally { setBusy(false); }
  };
  const goWeek = (n: number) => { const ns = shift(start, n * 7); setStart(ns); setDay(ns < t ? t : ns); setEdit(null); };

  if (bulk) {
    return (
      <PartnerScreen title="Bulk update" tab="rates" right={<Pressable onPress={() => setBulk(false)} hitSlop={8}><Text style={st.link}>Done</Text></Pressable>}>
        <Bulk rooms={rooms.map((r) => ({ id: r.id, name: r.name }))} busy={busy} apply={async (c, l) => { await apply(c, l); setBulk(false); }} />
      </PartnerScreen>
    );
  }

  return (
    <PartnerScreen
      title="Rates & Availability"
      tab="rates"
      refreshing={refreshing}
      onRefresh={async () => { setRefreshing(true); await refreshCal(); setRefreshing(false); }}
      right={<Pressable onPress={() => setBulk(true)} hitSlop={8} accessibilityRole="button"><Text style={st.link}>Bulk update</Text></Pressable>}
      sub={
        <View style={{ gap: 10, paddingBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable onPress={() => goWeek(-1)} disabled={shift(start, 7) <= t} hitSlop={10} style={{ opacity: shift(start, 7) <= t ? 0.3 : 1 }} accessibilityLabel="Previous week"><CaretLeftIcon size={20} color={colors.onSurface} /></Pressable>
            <Text style={st.month}>{fmt(days[0])} – {fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
            <Pressable onPress={() => goWeek(1)} hitSlop={10} accessibilityLabel="Next week"><CaretRightIcon size={20} color={colors.onSurface} /></Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {days.map((d) => {
              const on = d === day; const past = d < t; const we = [5, 6].includes(at(d).getDay());
              return (
                <Pressable key={d} onPress={() => { setDay(d); setEdit(null); }} disabled={past} style={[st.day, we && !on && { backgroundColor: '#FFF5F6' }, on && { backgroundColor: colors.primary, borderColor: colors.primary }, past && { opacity: 0.35 }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <Text style={[st.dayW, on && { color: '#fff' }]}>{W[at(d).getDay()]}</Text>
                  <Text style={[st.dayN, on && { color: '#fff' }]}>{at(d).getDate()}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      }
      footer={rooms.length ? <View style={st.footer}><Btn label="Update daily rates" primary onPress={() => setBulk(true)} /></View> : null}
    >
      <Text style={st.section}>Rates & allotment · {fmt(day, { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
      {rooms.length === 0 ? <Text style={k.meta}>Add a room type first (Menu → Room inventory).</Text> : null}
      <View style={{ gap: 10 }}>
        {rooms.map((r) => {
          const x = byRoom.get(r.id)?.get(day);
          const units = x?.units ?? r.units;
          const freeN = x ? (x.closed ? 0 : Math.max(0, x.units - x.booked)) : r.units;
          const p = x?.price_npr ?? r.price_npr;
          const tone = x?.closed ? '#B91C1C' : freeN === 0 ? '#B91C1C' : freeN <= 2 && units > 2 ? '#B45309' : '#15803D';
          const open = edit === r.id;
          return (
            <View key={r.id} style={st.card}>
              <Pressable onPress={() => { setEdit(open ? null : r.id); setPrice(''); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="button" accessibilityLabel={`Edit ${r.name}`}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={st.room} numberOfLines={1}>{r.name}</Text>
                  <Text style={k.meta}>{units} room{units === 1 ? '' : 's'}{x ? ` · ${x.booked} booked` : ''}</Text>
                  <Text style={[st.avail, { color: tone }]}>{x?.closed ? 'Closed for sale' : freeN === 0 ? 'Sold out' : `Available: ${freeN} room${freeN === 1 ? '' : 's'} left`}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text style={[st.price, x?.special && { color: '#6D28D9' }]}>{npr(p)}</Text>
                  <Text style={k.meta}>{x?.special ? 'special / night' : 'per night'}</Text>
                </View>
                <PencilSimpleIcon size={18} color={colors.onSurfaceVariant} />
              </Pressable>
              {open ? (
                <View style={{ gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder={`New price (now ${p})`} placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { flex: 1 }]} />
                    <Btn label="Set price" primary onPress={() => apply({ price: Number(price) }, [{ room: r.id, day }])} disabled={busy || Number(price) < 100} />
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {x?.closed ? <Btn label="Open for sale" onPress={() => apply({ closed: false }, [{ room: r.id, day }])} disabled={busy} style={{ flex: 1 }} />
                      : <Btn label="Close this day" danger onPress={() => apply({ closed: true }, [{ room: r.id, day }])} disabled={busy} style={{ flex: 1 }} />}
                    {x?.special ? <Btn label="Base rate" onPress={() => apply({ resetPrice: true }, [{ room: r.id, day }])} disabled={busy} style={{ flex: 1 }} /> : null}
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      {rooms.length ? <Text style={[k.meta, { marginTop: 12 }]}>Tap a room to change its price or close it for this day. Use Bulk update for many days at once.</Text> : null}
    </PartnerScreen>
  );
}

const st = StyleSheet.create({
  link: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.primary },
  month: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.onSurface },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', gap: 2 },
  dayW: { fontFamily: fonts.sansMedium, fontSize: 11.5, color: colors.onSurfaceVariant },
  dayN: { fontFamily: fonts.sansBold, fontSize: 16, color: colors.onSurface },
  section: { fontFamily: fonts.sansBold, fontSize: 16, color: colors.onSurface, marginBottom: 10 },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14 },
  room: { fontFamily: fonts.sansBold, fontSize: 15.5, color: colors.onSurface },
  avail: { fontFamily: fonts.sansSemi, fontSize: 13 },
  price: { fontFamily: fonts.sansBold, fontSize: 16, color: colors.onSurface },
  footer: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
});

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

// Partner app · Dashboard tab (live hotels / homestays). Same numbers as the website partner portal.
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme';
import { brand } from '@/lib/images';
import { usePartnerWs, confirmed, diff, fmt, nightsOf, npr, pct, shift, stats, today } from '@/lib/partnerWs';
import { PartnerScreen, HeaderIcon } from '@/components/PartnerScreen';
import { Bar, Chips, MiniBars, Panel, StatusPill, k } from '@/components/partnerKit';
import { ArrowDownRightIcon, ArrowUpRightIcon, BellIcon, CheckCircleIcon, StarIcon, WarningCircleIcon } from '@/components/icons';

type Range = 'week' | 'last7' | 'month' | 'next30';
function rangeOf(r: Range): [string, string] {
  const t = today();
  if (r === 'last7') return [shift(t, -6), t];
  if (r === 'next30') return [t, shift(t, 29)];
  if (r === 'month') { const d = new Date(); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return [`${t.slice(0, 7)}-01`, `${t.slice(0, 7)}-${String(last).padStart(2, '0')}`]; }
  const mon = shift(t, -((new Date().getDay() + 6) % 7));
  return [mon, shift(mon, 6)];
}

function Delta({ v, label }: { v: number; label: string }) {
  const up = v >= 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 }}>
      {up ? <ArrowUpRightIcon size={14} color="#16A34A" weight="bold" /> : <ArrowDownRightIcon size={14} color="#DC2626" weight="bold" />}
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: 13, color: up ? '#16A34A' : '#DC2626' }}>{up ? '+' : ''}{v.toFixed(1)}%</Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: '#16A34A' }}> {label}</Text>
    </View>
  );
}

export default function PartnerDashboard() {
  const { user, partner, listing, rooms, bookings, bookingsLoaded, cal, reviews, refreshAll } = usePartnerWs();
  const [range, setRange] = useState<Range>('week');
  const [refreshing, setRefreshing] = useState(false);
  const [from, to] = rangeOf(range);
  const len = diff(from, to) + 1;
  const cur = useMemo(() => stats(bookings, cal, from, to), [bookings, cal, from, to]);
  const old = useMemo(() => stats(bookings, cal, shift(from, -len), shift(from, -1)), [bookings, cal, from, len]);
  const nights = useMemo(() => bookings.filter(confirmed).flatMap(nightsOf), [bookings]);
  const chart = Array.from({ length: Math.min(len, 31) }, (_, i) => { const d = shift(from, i); return { label: len <= 7 ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'narrow' }) : String(Number(d.slice(8))), rev: nights.filter((x) => x.day === d).reduce((s, x) => s + x.revenue, 0) }; });
  if (!partner || !listing) return null;
  const t = today();
  const pending = bookings.filter((b) => b.partner_status === 'pending');
  const arrivals = bookings.filter((b) => confirmed(b) && b.end_date >= t).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const checkIns = bookings.filter((b) => confirmed(b) && b.start_date === t).length;
  const checkOuts = bookings.filter((b) => confirmed(b) && b.end_date === t).length;
  const rating = reviews && reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const unreplied = (reviews ?? []).filter((r) => !r.partner_reply).length;
  const owner = (partner.owner_name || user?.email?.split('@')[0] || 'Partner').split(' ')[0];

  return (
    <PartnerScreen
      tab="dashboard"
      title="Dashboard"
      badges={{ bookings: pending.length, reviews: unreplied }}
      refreshing={refreshing}
      onRefresh={async () => { setRefreshing(true); await refreshAll(); setRefreshing(false); }}
      head={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={brand.mark} style={{ width: 38, height: 38 }} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 17, color: colors.onSurface }} numberOfLines={1}>Mountain Planet Partner</Text>
            <Text style={k.meta} numberOfLines={1}>{listing.name}{rating != null ? ` · ${rating.toFixed(1)} ★` : ''}</Text>
          </View>
          <HeaderIcon icon={BellIcon} label="Booking requests" count={pending.length} onPress={() => router.replace('/partner/bookings')} />
          <Pressable onPress={() => router.replace('/partner/menu')} accessibilityRole="button" accessibilityLabel="Profile and settings" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontFamily: fonts.sansBold, fontSize: 15 }}>{owner.slice(0, 1).toUpperCase()}</Text>
          </Pressable>
        </View>
      }
    >
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 19, color: colors.onSurface, marginBottom: 12 }} numberOfLines={1}>Hello {owner} · {listing.name}</Text>
      {listing.status === 'paused' ? (
        <Pressable onPress={() => router.push('/partner/settings')} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FFF7E6', borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <WarningCircleIcon size={18} color="#B45309" weight="fill" /><Text style={{ flex: 1, fontFamily: fonts.sansSemi, fontSize: 13, color: '#B45309' }}>Bookings are paused — your property is hidden from travellers.</Text>
        </Pressable>
      ) : null}
      <View style={{ marginBottom: 12 }}>
        <Chips value={range} onChange={setRange} items={[{ id: 'week', label: 'This week' }, { id: 'last7', label: 'Last 7 days' }, { id: 'month', label: 'This month' }, { id: 'next30', label: 'Next 30 days' }]} />
      </View>

      <Panel>
        <Text style={k.meta}>Total revenue</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 30, color: colors.onSurface }}>{npr(cur.revenue)}</Text>
        </View>
        <Delta v={pct(cur.revenue, old.revenue)} label={`vs previous ${len} days`} />
        <View style={{ marginTop: 12 }}><MiniBars data={chart} height={70} /></View>
      </Panel>
      <Panel>
        <Text style={k.meta}>Occupancy</Text>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 30, color: colors.onSurface, marginBottom: 10 }}>{cur.occ.toFixed(1)}%</Text>
        <Bar value={cur.occ} />
        <Text style={[k.meta, { marginTop: 8 }]}>{cur.booked} of {cur.open} room-nights booked</Text>
      </Panel>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Panel style={{ flex: 1 }}>
          <Text style={k.meta}>New bookings</Text>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 26, color: colors.onSurface }}>{cur.created}</Text>
          <Text style={[k.meta, { marginTop: 4 }]}>{checkIns} in · {checkOuts} out today</Text>
        </Panel>
        <Panel style={{ flex: 1 }}>
          <Text style={k.meta}>Avg. daily rate (ADR)</Text>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 22, color: colors.onSurface }} numberOfLines={1} adjustsFontSizeToFit>{npr(cur.adr)}</Text>
          <Delta v={pct(cur.adr, old.adr)} label="vs prev." />
        </Panel>
      </View>

      {pending.length ? (
        <Pressable onPress={() => router.replace('/partner/bookings')} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: '#FEF2F2', borderRadius: 12, padding: 14, marginBottom: 12 }}>
          <WarningCircleIcon size={22} color="#DC2626" weight="fill" />
          <View style={{ flex: 1 }}><Text style={[k.rowTitle, { color: '#B91C1C' }]}>{pending.length} booking request{pending.length === 1 ? '' : 's'} waiting</Text><Text style={k.meta}>Accept or decline within 2 hours</Text></View>
          <Text style={k.link}>Reply</Text>
        </Pressable>
      ) : null}
      {unreplied ? (
        <Pressable onPress={() => router.replace('/partner/reviews')} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, marginBottom: 12 }}>
          <StarIcon size={22} color="#F59E0B" weight="fill" />
          <Text style={[k.rowTitle, { flex: 1 }]}>{unreplied} review{unreplied === 1 ? '' : 's'} waiting for your reply</Text>
          <Text style={k.link}>Reply</Text>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: 10 }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 17, color: colors.onSurface }}>Recent arrivals</Text>
        <Pressable onPress={() => router.replace('/partner/bookings')} hitSlop={8}><Text style={k.link}>See all</Text></Pressable>
      </View>
      {!bookingsLoaded ? <Text style={k.meta}>Loading…</Text> : arrivals.length === 0 ? (
        <Panel><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><CheckCircleIcon size={18} color="#16A34A" weight="fill" /><Text style={k.meta}>No upcoming arrivals yet.</Text></View></Panel>
      ) : arrivals.slice(0, 4).map((b) => (
        <Pressable key={b.id} onPress={() => router.push({ pathname: '/partner/bookings', params: { q: b.reference } })} style={[k.panel, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[k.rowTitle, { fontSize: 15.5 }]} numberOfLines={1}>{b.guest_name}</Text>
            <Text style={k.meta} numberOfLines={1}>{b.room_name || 'Room'} · {fmt(b.start_date)} – {fmt(b.end_date)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}><StatusPill b={b} /><Text style={k.rowTitle}>{npr(b.total_npr ?? 0)}</Text></View>
        </Pressable>
      ))}

      {rooms.length ? (
        <Panel title="Room occupancy" action="Inventory" onAction={() => router.push('/partner/inventory')} style={{ marginTop: 6 }}>
          {rooms.map((r) => {
            let b = 0, u = 0;
            for (const d of cal.get(r.id) ?? []) if (d.day >= from && d.day <= to && !d.closed) { b += Math.min(d.booked, d.units); u += d.units; }
            const p = u ? Math.round((b / u) * 100) : 0;
            return <View key={r.id} style={{ marginBottom: 12, gap: 6 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={k.rowTitle} numberOfLines={1}>{r.name}</Text><Text style={k.meta}>{b}/{u} · {p}%</Text></View><Bar value={p} /></View>;
          })}
        </Panel>
      ) : null}
    </PartnerScreen>
  );
}

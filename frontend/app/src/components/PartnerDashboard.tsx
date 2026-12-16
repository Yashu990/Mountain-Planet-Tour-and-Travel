// Partner dashboard (app) for live hotels / homestays — same numbers as the website partner portal.
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { colors, fonts, radius } from '@/theme';
import { setListingPaused } from '@/lib/listings';
import { usePartnerWs, confirmed, diff, fmt, nightsOf, npr, pct, shift, stats, today } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { BLUE, Bar, Btn, Kpi, KpiGrid, MiniBars, Panel, Pill, Row, StatusPill, Tabs, k } from '@/components/partnerKit';
import {
  BedIcon, CalendarBlankIcon, ChartLineUpIcon, CheckCircleIcon, CurrencyCircleDollarIcon, GearIcon, HeadsetIcon, PauseIcon, PercentIcon,
  PlayIcon, ReceiptIcon, StarIcon, UserCircleIcon, UsersIcon, WalletIcon, WarningCircleIcon, type Icon,
} from '@/components/icons';

type Range = 'week' | 'last7' | 'month' | 'next30';
function rangeOf(r: Range): [string, string] {
  const t = today();
  if (r === 'last7') return [shift(t, -6), t];
  if (r === 'next30') return [t, shift(t, 29)];
  if (r === 'month') { const d = new Date(); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return [`${t.slice(0, 7)}-01`, `${t.slice(0, 7)}-${String(last).padStart(2, '0')}`]; }
  const mon = shift(t, -((new Date().getDay() + 6) % 7));
  return [mon, shift(mon, 6)];
}

const MENU: { icon: Icon; label: string; route: string; color: string }[] = [
  { icon: ReceiptIcon, label: 'Reservations', route: '/partner/bookings', color: '#2563EB' },
  { icon: BedIcon, label: 'Room inventory', route: '/partner/inventory', color: '#0C8599' },
  { icon: PercentIcon, label: 'Rates & availability', route: '/partner/rates', color: '#7048E8' },
  { icon: ChartLineUpIcon, label: 'Revenue & analytics', route: '/partner/revenue', color: '#2F9E44' },
  { icon: StarIcon, label: 'Guest reviews', route: '/partner/reviews', color: '#F08C00' },
  { icon: WalletIcon, label: 'Invoices & payments', route: '/partner/payments', color: '#1C7ED6' },
  { icon: GearIcon, label: 'Property settings', route: '/partner/settings', color: '#495057' },
  { icon: UserCircleIcon, label: 'Profile & logo', route: '/partner/profile', color: '#D6336C' },
  { icon: HeadsetIcon, label: 'Partner support', route: '/partner/support', color: '#E8590C' },
];

export default function PartnerDashboard() {
  const { partner, listing, rooms, bookings, bookingsLoaded, cal, reviews, refreshListing } = usePartnerWs();
  const { toast } = useStore();
  const [range, setRange] = useState<Range>('week');
  const [busy, setBusy] = useState(false);
  const [from, to] = rangeOf(range);
  const len = diff(from, to) + 1;
  const cur = useMemo(() => stats(bookings, cal, from, to), [bookings, cal, from, to]);
  const old = useMemo(() => stats(bookings, cal, shift(from, -len), shift(from, -1)), [bookings, cal, from, len]);
  const nights = useMemo(() => bookings.filter(confirmed).flatMap(nightsOf), [bookings]);
  const chart = Array.from({ length: Math.min(len, 31) }, (_, i) => { const d = shift(from, i); return { label: len <= 7 ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'narrow' }) : String(Number(d.slice(8))), rev: nights.filter((x) => x.day === d).reduce((s, x) => s + x.revenue, 0) }; });
  if (!partner || !listing) return null;
  const t = today();
  const pending = bookings.filter((b) => b.partner_status === 'pending');
  const checkIns = bookings.filter((b) => confirmed(b) && b.start_date === t).length;
  const checkOuts = bookings.filter((b) => confirmed(b) && b.end_date === t).length;
  const rating = reviews && reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const unreplied = (reviews ?? []).filter((r) => !r.partner_reply).length;
  const togglePause = async () => {
    setBusy(true);
    try { await setListingPaused(listing.slug, listing.status === 'live'); await refreshListing(); toast(listing.status === 'live' ? 'Bookings paused' : 'Bookings resumed'); } catch (e) { toast(e instanceof Error ? e.message : 'Could not update'); } finally { setBusy(false); }
  };

  return (
    <View>
      {/* property header */}
      <Panel>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          {listing.images[0] ? <Image source={{ uri: listing.images[0] }} style={{ width: 60, height: 60, borderRadius: 12 }} contentFit="cover" /> : <View style={{ width: 60, height: 60, borderRadius: 12, backgroundColor: '#EEF2F7' }} />}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 17, color: colors.onSurface }} numberOfLines={2}>{listing.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Pill label={listing.status === 'live' ? '● Active partner' : 'Paused'} tone={listing.status === 'live' ? 'green' : 'slate'} />
              {rating != null ? <Text style={k.meta}>{rating.toFixed(1)} ★</Text> : null}
              <Text style={k.meta}>#MP-{partner.id.slice(0, 6).toUpperCase()}</Text>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Btn label="Update rates" primary icon={PercentIcon} onPress={() => router.push('/partner/rates')} style={{ flex: 1 }} />
          <Btn label={busy ? '…' : listing.status === 'live' ? 'Pause' : 'Resume'} icon={listing.status === 'live' ? PauseIcon : PlayIcon} onPress={togglePause} disabled={busy} />
        </View>
      </Panel>

      <View style={{ marginBottom: 12 }}>
        <Tabs value={range} onChange={setRange} tabs={[{ id: 'week', label: 'This week' }, { id: 'last7', label: 'Last 7 days' }, { id: 'month', label: 'This month' }, { id: 'next30', label: 'Next 30 days' }]} />
        <Text style={[k.meta, { marginTop: 8 }]}>Overview for {fmt(from)} – {fmt(to, { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
      </View>

      <KpiGrid>
        <Kpi icon={CurrencyCircleDollarIcon} label="Total revenue" value={npr(cur.revenue)} delta={pct(cur.revenue, old.revenue)} note="vs prev." />
        <Kpi icon={UsersIcon} label="Occupancy rate" value={`${cur.occ.toFixed(1)}%`} note={`${cur.booked} of ${cur.open} room-nights`} />
        <Kpi icon={CalendarBlankIcon} label="New bookings" value={String(cur.created)} note={`${checkIns} check-in · ${checkOuts} check-out today`} />
        <Kpi icon={PercentIcon} label="Avg. daily rate" value={npr(cur.adr)} delta={pct(cur.adr, old.adr)} note="vs prev." />
      </KpiGrid>

      <Panel title="Revenue & booking trends" action="Analytics" onAction={() => router.push('/partner/revenue')}>
        <MiniBars data={chart} />
      </Panel>

      <Panel title="Quick actions & alerts">
        {pending.length ? (
          <Row first onPress={() => router.push('/partner/bookings')}>
            <WarningCircleIcon size={20} color="#DC2626" weight="fill" />
            <View style={{ flex: 1 }}><Text style={k.rowTitle}>{pending.length} booking request{pending.length === 1 ? '' : 's'} waiting</Text><Text style={k.meta}>Reply within 2 hours</Text></View>
            <Text style={k.link}>Reply</Text>
          </Row>
        ) : (
          <Row first><CheckCircleIcon size={20} color="#16A34A" weight="fill" /><Text style={[k.rowTitle, { flex: 1 }]}>No booking requests waiting</Text></Row>
        )}
        {unreplied ? <Row onPress={() => router.push('/partner/reviews')}><StarIcon size={20} color="#F59E0B" weight="fill" /><Text style={[k.rowTitle, { flex: 1 }]}>{unreplied} review{unreplied === 1 ? '' : 's'} to reply to</Text><Text style={k.link}>View</Text></Row> : null}
        {listing.images.length < 5 ? <Row onPress={() => router.push('/partner/listing')}><BedIcon size={20} color="#D97706" /><View style={{ flex: 1 }}><Text style={k.rowTitle}>Add more photos</Text><Text style={k.meta}>{listing.images.length} photos · 5+ get more bookings</Text></View><Text style={k.link}>Add</Text></Row> : null}
      </Panel>

      <Panel title="Recent bookings & arrivals" action="View all" onAction={() => router.push('/partner/bookings')}>
        {!bookingsLoaded ? <Text style={k.meta}>Loading…</Text> : bookings.length === 0 ? <Text style={k.meta}>No bookings yet. New requests will appear here.</Text> : [...bookings].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5).map((b, i) => (
          <Row key={b.id} first={i === 0} onPress={() => router.push({ pathname: '/partner/bookings', params: { q: b.reference } })}>
            <View style={{ flex: 1 }}><Text style={k.rowTitle} numberOfLines={1}>{b.guest_name}</Text><Text style={k.meta} numberOfLines={1}>{b.room_name || 'Room'} · {fmt(b.start_date)} – {fmt(b.end_date)}</Text></View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}><Text style={k.rowTitle}>{npr(b.total_npr ?? 0)}</Text><StatusPill b={b} /></View>
          </Row>
        ))}
      </Panel>

      <Panel title="Room inventory & occupancy" action="Manage" onAction={() => router.push('/partner/inventory')}>
        {rooms.length === 0 ? <Text style={k.meta}>No room types yet.</Text> : rooms.map((r) => {
          let b = 0, u = 0;
          for (const d of cal.get(r.id) ?? []) if (d.day >= from && d.day <= to && !d.closed) { b += Math.min(d.booked, d.units); u += d.units; }
          const p = u ? Math.round((b / u) * 100) : 0;
          return <View key={r.id} style={{ marginBottom: 12, gap: 6 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={k.rowTitle} numberOfLines={1}>{r.name}</Text><Text style={k.meta}>{b}/{u} booked · {p}%</Text></View><Bar value={p} /></View>;
        })}
      </Panel>

      <Text style={[k.panelTitle, { marginBottom: 10 }]}>Manage your property</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14 }}>
        {MENU.map((m) => {
          const badge = m.route === '/partner/bookings' ? pending.length : m.route === '/partner/reviews' ? unreplied : 0;
          return (
            <Pressable key={m.route} onPress={() => router.push(m.route as never)} style={{ width: '31.5%', backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center', gap: 8 }} accessibilityRole="button" accessibilityLabel={m.label}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: m.color + '1A', alignItems: 'center', justifyContent: 'center' }}><m.icon size={22} color={m.color} weight="duotone" /></View>
              <Text style={{ fontFamily: fonts.sansSemi, fontSize: 12, color: colors.onSurface, textAlign: 'center' }} numberOfLines={2}>{m.label}</Text>
              {badge ? <View style={{ position: 'absolute', top: 6, right: 6, backgroundColor: BLUE, borderRadius: 9, minWidth: 18, paddingHorizontal: 4 }}><Text style={{ color: '#fff', fontFamily: fonts.sansBold, fontSize: 11, textAlign: 'center' }}>{badge}</Text></View> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

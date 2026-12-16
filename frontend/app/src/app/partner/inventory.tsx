// Partner: Room inventory — totals for tonight, room cards with photo, base rate, 30-day availability and status.
// Tap a room to edit it (name, beds, price, units, photos, amenities); "Add room type" creates a new one.
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { usePartnerWs, npr, shift, today } from '@/lib/partnerWs';
import { img } from '@/lib/images';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Bar, Btn, Kpi, KpiGrid, Panel, Pill, k } from '@/components/partnerKit';
import { BedIcon, BuildingsIcon, CheckCircleIcon, PlusIcon, ProhibitIcon } from '@/components/icons';

export default function PartnerInventory() {
  const { listing, rooms, cal } = usePartnerWs();
  const t = today();
  const info = useMemo(() => rooms.map((r) => {
    const days = cal.get(r.id) ?? [];
    const tonight = days.find((d) => d.day === t);
    let b = 0, u = 0;
    for (const d of days) if (d.day >= t && d.day <= shift(t, 29) && !d.closed) { b += Math.min(d.booked, d.units); u += d.units; }
    const free = tonight ? (tonight.closed ? 0 : Math.max(0, tonight.units - tonight.booked)) : r.units;
    const state = tonight?.closed ? 'closed' : free === 0 ? 'sold' : free <= 1 && r.units > 1 ? 'low' : 'active';
    return { r, b, u, pct: u ? Math.round((b / u) * 100) : 0, free, occ: tonight ? Math.min(tonight.booked, tonight.units) : 0, closed: !!tonight?.closed, state };
  }), [rooms, cal, t]);
  if (!listing) return <PartnerScreen title="Room Inventory" tab="menu" back>{null}</PartnerScreen>;
  const total = info.reduce((s, x) => s + x.r.units, 0);
  const occ = info.reduce((s, x) => s + x.occ, 0);
  return (
    <PartnerScreen title="Room Inventory" tab="menu" back right={<Btn label="Add" primary icon={PlusIcon} onPress={() => router.push({ pathname: '/partner/room', params: { stay: listing.slug } })} />}>
        <Text style={[k.meta, { marginBottom: 12 }]}>Room categories, availability and status.</Text>
        <KpiGrid>
          <Kpi icon={BuildingsIcon} label="Total rooms" value={String(total)} note={`${info.length} room categor${info.length === 1 ? 'y' : 'ies'}`} />
          <Kpi icon={CheckCircleIcon} tint="#16A34A" label="Available tonight" value={String(info.reduce((s, x) => s + x.free, 0))} note="Ready for check-in" />
          <Kpi icon={BedIcon} label="Occupied tonight" value={String(occ)} note={`${total ? ((occ / total) * 100).toFixed(1) : '0.0'}% occupancy`} />
          <Kpi icon={ProhibitIcon} tint="#D97706" label="Closed tonight" value={String(info.filter((x) => x.closed).reduce((s, x) => s + x.r.units, 0))} note="Stop-sell / repairs" />
        </KpiGrid>
        {info.length === 0 ? <Panel><Text style={k.meta}>No room types yet. Tap Add to create your first room type.</Text></Panel> : info.map(({ r, b, u, pct, free, state }) => (
          <Pressable key={r.id} onPress={() => router.push({ pathname: '/partner/room', params: { id: r.id } })} accessibilityRole="button" accessibilityLabel={`Edit ${r.name}`}>
            <Panel>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Image source={r.images?.[0] ? { uri: r.images[0] } : listing.images[0] ? { uri: listing.images[0] } : img('/img/pokhara.jpg')} style={{ width: 92, height: 72, borderRadius: 10 }} contentFit="cover" />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
                    <Text style={[k.rowTitle, { flex: 1 }]} numberOfLines={1}>{r.name}</Text>
                    {state === 'active' ? <Pill label="Active" tone="green" /> : state === 'low' ? <Pill label="Low stock" tone="amber" /> : state === 'sold' ? <Pill label="Sold out" tone="red" /> : <Pill label="Closed" />}
                  </View>
                  <Text style={k.meta} numberOfLines={1}>{r.beds || 'Beds not set'} · Max {r.max_guests} guests{r.breakfast_included ? ' · Breakfast' : ''}</Text>
                  <Text style={k.rowTitle}>{npr(r.price_npr)} <Text style={k.meta}>/ night · {r.units} room(s) · {r.images?.length ?? 0} photo(s)</Text></Text>
                </View>
              </View>
              <View style={{ marginTop: 12, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={k.meta}>{b}/{u} booked (next 30 days) · {free} free tonight</Text><Text style={[k.meta, { fontWeight: '700' }]}>{pct}%</Text></View>
                <Bar value={pct} color={state === 'low' ? '#F59E0B' : state === 'sold' ? '#EF4444' : undefined} />
              </View>
            </Panel>
          </Pressable>
        ))}
        <Text style={[k.meta, { marginBottom: 20 }]}>Tap a room to edit its name, beds, price, number of rooms, photos and amenities.</Text>
    </PartnerScreen>
  );
}

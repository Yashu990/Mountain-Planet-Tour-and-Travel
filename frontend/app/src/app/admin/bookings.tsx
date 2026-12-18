// Admin: every booking (partner stays, tours, treks, yatras…) with search and status filters.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { badgesOf, bookingLabel, channelOf, fmtDay, money, phaseOf, usd, usdOf, useAdminData, type Phase } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Chips, Panel, Pill, Row, k } from '@/components/partnerKit';

type F = 'all' | Phase;
const FILTERS: { id: F; label: string }[] = [
  { id: 'pending', label: 'Waiting' }, { id: 'upcoming', label: 'Upcoming' }, { id: 'inhouse', label: 'In house / on trip' },
  { id: 'completed', label: 'Completed' }, { id: 'cancelled', label: 'Cancelled' }, { id: 'all', label: 'All' },
];

export default function AdminBookings() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const [f, setF] = useState<F>('all');
  const [q, setQ] = useState('');
  const partnerName = useMemo(() => new Map(d.partners.map((p) => [p.id, p.business_name])), [d.partners]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return d.bookings.filter((b) => (f === 'all' || phaseOf(b) === f)
      && (!s || [b.reference, b.name, b.email, b.phone, b.location, b.destination, b.partner_id ? partnerName.get(b.partner_id) : ''].some((x) => x?.toLowerCase().includes(s))));
  }, [d.bookings, f, q, partnerName]);
  const count = (id: F) => (id === 'all' ? d.bookings.length : d.bookings.filter((b) => phaseOf(b) === id).length);

  return (
    <AdminScreen title="All bookings" sub="Hotel stays, tours, treks and yatras from the website and app." tab="bookings" badges={badgesOf(d)} refreshing={d.refreshing} onRefresh={d.refresh}>
      <TextInput value={q} onChangeText={setQ} placeholder="Search name, reference, email, hotel…" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginBottom: 10 }]} autoCapitalize="none" />
      <Chips value={f} onChange={setF} items={FILTERS.map((x) => ({ id: x.id, label: `${x.label} (${count(x.id)})` }))} />
      <View style={{ height: 12 }} />
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <Panel flush title={`${rows.length} booking${rows.length === 1 ? '' : 's'}`}>
          {d.error ? <Text style={[k.meta, { color: colors.destructive, paddingHorizontal: 14 }]}>{d.error}</Text> : null}
          {rows.length === 0 ? <Text style={[k.meta, { paddingHorizontal: 14, paddingBottom: 14 }]}>No bookings match.</Text> : rows.map((b, i) => {
            const [label, tone] = bookingLabel(b);
            const amount = b.total_npr ? money(b.total_npr) : usdOf(b) ? usd(usdOf(b)) : '';
            return (
              <View key={b.id} style={{ paddingHorizontal: 14 }}>
                <Row first={i === 0} onPress={() => router.push({ pathname: '/admin/booking/[id]', params: { id: b.id } })}>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text style={k.meta} numberOfLines={1}>{channelOf(b)} · {b.reference}</Text>
                    <Text style={k.rowTitle} numberOfLines={1}>{b.name}</Text>
                    <Text style={k.meta} numberOfLines={1}>
                      {b.partner_id ? partnerName.get(b.partner_id) ?? 'Partner' : b.location || b.destination || ''} · {fmtDay(b.start_date)}{b.end_date ? ` – ${fmtDay(b.end_date)}` : ''} · {b.guests} guest{b.guests === 1 ? '' : 's'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Pill label={label} tone={tone} />
                    {amount ? <Text style={[k.meta, { color: colors.onSurface, fontWeight: '600' }]}>{amount}</Text> : null}
                    <Text style={[k.meta, { fontSize: 11 }]}>{b.paid_at ? 'Paid online' : b.pay_at_property ? 'At property' : 'Not paid'}</Text>
                  </View>
                </Row>
              </View>
            );
          })}
        </Panel>
      )}
    </AdminScreen>
  );
}

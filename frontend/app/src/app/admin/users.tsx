// Admin: everyone with an account — travellers, partners and staff — with bookings and spend.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Text, TextInput, View } from 'react-native';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { ago, dayOf, fmtDay, money, today, usd, useAdminData, type AdminUser } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Avatar, Chips, Kpi, KpiGrid, Panel, Pill, Row, k } from '@/components/partnerKit';
import { CalendarBlankIcon, StorefrontIcon, UserCircleIcon, UsersIcon } from '@/components/icons';

type F = 'travellers' | 'partners' | 'staff' | 'all';
const groupOf = (u: AdminUser): Exclude<F, 'all'> => (u.role === 'admin' ? 'staff' : u.is_partner || u.role === 'partner' ? 'partners' : 'travellers');

export default function AdminUsers() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const [f, setF] = useState<F>('travellers');
  const [q, setQ] = useState('');
  const month = today().slice(0, 7);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return d.users.filter((u) => (f === 'all' || groupOf(u) === f) && (!s || [u.full_name, u.email, u.phone, u.country].some((x) => x?.toLowerCase().includes(s))))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [d.users, f, q]);
  const n = (x: F) => (x === 'all' ? d.users.length : d.users.filter((u) => groupOf(u) === x).length);
  const withBookings = d.users.filter((u) => groupOf(u) === 'travellers' && u.bookings > 0).length;

  return (
    <AdminScreen title="Users & guests" sub="Every account on the website and app." tab="more" back refreshing={d.refreshing} onRefresh={d.refresh}>
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <>
          <KpiGrid>
            <Kpi icon={UsersIcon} label="Travellers" value={String(n('travellers'))} note={`${d.users.filter((u) => dayOf(u.created_at).startsWith(month)).length} new this month`} />
            <Kpi icon={CalendarBlankIcon} label="Have booked" value={String(withBookings)} note="Travellers with a booking" />
            <Kpi icon={StorefrontIcon} label="Partners" value={String(n('partners'))} note="Hotel and homestay accounts" />
            <Kpi icon={UserCircleIcon} label="Staff" value={String(n('staff'))} note="Admin accounts" />
          </KpiGrid>
          <TextInput value={q} onChangeText={setQ} placeholder="Search name, email, phone, country…" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginBottom: 10 }]} autoCapitalize="none" />
          <Chips value={f} onChange={setF} items={[
            { id: 'travellers', label: `Travellers (${n('travellers')})` }, { id: 'partners', label: `Partners (${n('partners')})` },
            { id: 'staff', label: `Staff (${n('staff')})` }, { id: 'all', label: `All (${n('all')})` },
          ]} />
          <View style={{ height: 12 }} />
          <Panel flush title={`${rows.length} account${rows.length === 1 ? '' : 's'}`}>
            {d.error ? <Text style={[k.meta, { color: colors.destructive, paddingHorizontal: 14 }]}>{d.error}</Text> : null}
            {rows.length === 0 ? <Text style={[k.meta, { paddingHorizontal: 14, paddingBottom: 14 }]}>No accounts match.</Text> : rows.map((u, i) => {
              const g = groupOf(u);
              const spent = [u.spent_npr ? money(u.spent_npr) : '', u.spent_usd ? usd(u.spent_usd) : ''].filter(Boolean).join(' + ');
              return (
                <View key={u.id} style={{ paddingHorizontal: 14 }}>
                  <Row first={i === 0} onPress={() => Linking.openURL(`mailto:${u.email}`)}>
                    <Avatar text={(u.full_name || u.email).slice(0, 2).toUpperCase()} />
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text style={k.rowTitle} numberOfLines={1}>{u.full_name || u.email.split('@')[0]}</Text>
                      <Text style={k.meta} numberOfLines={1}>{u.email}</Text>
                      <Text style={k.meta} numberOfLines={1}>
                        Joined {fmtDay(dayOf(u.created_at))}{u.last_sign_in_at ? ` · seen ${ago(u.last_sign_in_at)}` : ''}{u.country ? ` · ${u.country}` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Pill label={g === 'staff' ? 'Staff' : g === 'partners' ? 'Partner' : 'Traveller'} tone={g === 'staff' ? 'navy' : g === 'partners' ? 'blue' : 'slate'} />
                      {u.bookings ? <Text style={[k.meta, { fontSize: 11 }]}>{u.bookings} booking{u.bookings === 1 ? '' : 's'}</Text> : null}
                      {spent ? <Text style={[k.meta, { fontSize: 11, color: colors.onSurface }]}>{spent}</Text> : null}
                    </View>
                  </Row>
                </View>
              );
            })}
          </Panel>
          <Text style={[k.meta, { marginTop: 4 }]}>Tap an account to email them.</Text>
        </>
      )}
    </AdminScreen>
  );
}

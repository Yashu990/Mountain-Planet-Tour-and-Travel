// Admin overview: what needs attention today, this month's sales and the latest bookings and partners.
import { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { badgesOf, bookingLabel, channelOf, confirmedish, dayOf, fmtDay, live, money, pct, phaseOf, shift, today, useAdminData } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Avatar, Kpi, KpiGrid, MiniBars, Panel, Pill, Row, k } from '@/components/partnerKit';
import { BedIcon, CalendarBlankIcon, CaretRightIcon, CurrencyCircleDollarIcon, StarIcon, StorefrontIcon, TrendUpIcon, UsersIcon, WarningCircleIcon } from '@/components/icons';

export default function AdminOverview() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const t = today();
  const month = t.slice(0, 7);
  const lastMonth = shift(`${month}-01`, -1).slice(0, 7);

  const s = useMemo(() => {
    const stays = d.bookings.filter((b) => b.partner_id && live(b) && b.partner_status === 'accepted');
    const sum = (m: string, f: 'total_npr' | 'commission_npr') => stays.filter((b) => dayOf(b.created_at).startsWith(m)).reduce((x, b) => x + (b[f] ?? 0), 0);
    const days = Array.from({ length: 14 }, (_, i) => shift(t, i - 13));
    return {
      apps: d.partners.filter((p) => p.status === 'submitted').length,
      listings: d.listings.filter((l) => l.status === 'pending').length,
      pending: d.bookings.filter((b) => phaseOf(b) === 'pending').length,
      reviews: d.reviews.filter((r) => !r.approved).length + d.stories.filter((x) => !x.approved).length,
      gross: sum(month, 'total_npr'), grossOld: sum(lastMonth, 'total_npr'), comm: sum(month, 'commission_npr'),
      liveProps: d.listings.filter((l) => l.status === 'live').length,
      users: d.users.filter((u) => u.role === 'customer' && !u.is_partner).length,
      newUsers: d.users.filter((u) => dayOf(u.created_at).startsWith(month)).length,
      confirmed: d.bookings.filter((b) => dayOf(b.created_at).startsWith(month) && confirmedish(b) && live(b)).length,
      trend: days.map((day) => ({ label: String(Number(day.slice(8))), rev: d.bookings.filter((b) => dayOf(b.created_at) === day).length })),
    };
  }, [d.bookings, d.partners, d.listings, d.reviews, d.stories, d.users, t, month, lastMonth]);

  const todo = [
    s.apps && { n: s.apps, label: `Partner application${s.apps === 1 ? '' : 's'} to review`, go: () => router.push('/admin/partners') },
    s.listings && { n: s.listings, label: `Listing${s.listings === 1 ? '' : 's'} waiting for approval`, go: () => router.push('/admin/listings') },
    s.pending && { n: s.pending, label: `Booking request${s.pending === 1 ? '' : 's'} waiting`, go: () => router.push('/admin/bookings') },
    s.reviews && { n: s.reviews, label: `Review${s.reviews === 1 ? '' : 's'} or stor${s.reviews === 1 ? 'y' : 'ies'} to moderate`, go: () => router.push('/admin/moderation') },
  ].filter(Boolean) as { n: number; label: string; go: () => void }[];

  const monthName = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long' });
  return (
    <AdminScreen title="Overview" sub={`Today, ${fmtDay(t)} · figures for ${monthName}`} tab="overview" badges={badgesOf(d)} refreshing={d.refreshing} onRefresh={d.refresh}>
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (
        <>
          {d.error ? <Text style={[k.meta, { color: colors.destructive, marginBottom: 12 }]}>{d.error}</Text> : null}
          <KpiGrid>
            <Kpi icon={StorefrontIcon} label="Applications" value={String(s.apps)} note="Waiting for review" onPress={() => router.push('/admin/partners')} />
            <Kpi icon={BedIcon} label="Listings" value={String(s.listings)} note={`To approve · ${s.liveProps} live`} onPress={() => router.push('/admin/listings')} />
            <Kpi icon={CalendarBlankIcon} label="Booking requests" value={String(s.pending)} note={`${s.confirmed} confirmed this month`} onPress={() => router.push('/admin/bookings')} />
            <Kpi icon={CurrencyCircleDollarIcon} label="Hotel sales" value={money(s.gross)} delta={pct(s.gross, s.grossOld)} note="vs last month" onPress={() => router.push('/admin/analytics')} />
            <Kpi icon={TrendUpIcon} label="Commission" value={money(s.comm)} note="Platform revenue this month" onPress={() => router.push('/admin/finance')} />
            <Kpi icon={UsersIcon} label="Travellers" value={String(s.users)} note={`${s.newUsers} new this month`} onPress={() => router.push('/admin/users')} />
          </KpiGrid>

          <Panel title="Needs your attention">
            {todo.length === 0 ? <Text style={k.meta}>All clear. Nothing is waiting for you.</Text> : todo.map((x, i) => (
              <Row key={x.label} first={i === 0} onPress={x.go}>
                <WarningCircleIcon size={20} color={colors.primary} weight="fill" />
                <Text style={[k.rowTitle, { flex: 1 }]}>{x.n} {x.label}</Text>
                <CaretRightIcon size={16} color={colors.onSurfaceVariant} />
              </Row>
            ))}
          </Panel>

          <Panel title="New bookings, last 14 days" action="All bookings" onAction={() => router.push('/admin/bookings')}>
            <MiniBars data={s.trend} height={110} />
            <Text style={[k.meta, { marginTop: 8 }]}>{s.trend.reduce((x, y) => x + y.rev, 0)} booking(s) made in the last 14 days, by day.</Text>
          </Panel>

          <Panel title="Recent bookings" action="View all" onAction={() => router.push('/admin/bookings')}>
            {d.bookings.slice(0, 5).map((b, i) => {
              const [label, tone] = bookingLabel(b);
              return (
                <Row key={b.id} first={i === 0} onPress={() => router.push({ pathname: '/admin/booking/[id]', params: { id: b.id } })}>
                  <Avatar text={b.name.slice(0, 2).toUpperCase()} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={k.rowTitle} numberOfLines={1}>{b.name}</Text>
                    <Text style={k.meta} numberOfLines={1}>{channelOf(b)} · {fmtDay(b.start_date)}{b.total_npr ? ` · ${money(b.total_npr)}` : ''}</Text>
                  </View>
                  <Pill label={label} tone={tone} />
                </Row>
              );
            })}
            {d.bookings.length === 0 ? <Text style={k.meta}>No bookings yet.</Text> : null}
          </Panel>

          <Panel title="Latest partners" action="View all" onAction={() => router.push('/admin/partners')}>
            {d.partners.slice(0, 5).map((p, i) => (
              <Row key={p.id} first={i === 0} onPress={() => router.push({ pathname: '/admin/partner/[id]', params: { id: p.id } })}>
                <Avatar text={p.business_name.slice(0, 2).toUpperCase()} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={k.rowTitle} numberOfLines={1}>{p.business_name}</Text>
                  <Text style={k.meta} numberOfLines={1}>{p.city || 'City not added'} · started {fmtDay(dayOf(p.created_at))}</Text>
                </View>
                <Pill label={p.status === 'submitted' ? 'To review' : p.status === 'draft' ? 'Draft' : p.status === 'approved' ? 'Approved' : p.status === 'rejected' ? 'Changes' : 'Paused'} tone={p.status === 'submitted' ? 'amber' : p.status === 'approved' ? 'green' : p.status === 'draft' ? 'slate' : 'red'} />
              </Row>
            ))}
          </Panel>

          <Panel title="Reviews">
            <Row first onPress={() => router.push('/admin/moderation')}>
              <StarIcon size={20} color={colors.primary} weight="fill" />
              <Text style={[k.rowTitle, { flex: 1 }]}>{s.reviews ? `${s.reviews} waiting for approval` : 'Nothing waiting'}</Text>
              <CaretRightIcon size={16} color={colors.onSurfaceVariant} />
            </Row>
          </Panel>
        </>
      )}
    </AdminScreen>
  );
}

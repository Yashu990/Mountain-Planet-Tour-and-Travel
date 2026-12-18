// Frame for every staff (admin) screen in the app: compact header, scrolling body and the admin bottom tab bar
// (Overview · Partners · Bookings · Sales · More). Same look as the partner screens. Non-staff accounts see a notice.
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { useAuth } from '@/lib/auth';
import { ArrowLeftIcon, CalendarBlankIcon, ChartLineUpIcon, GaugeIcon, ListIcon, ShieldCheckIcon, StorefrontIcon, type Icon } from '@/components/icons';
import { Btn } from '@/components/partnerKit';

export type AdminTab = 'overview' | 'partners' | 'bookings' | 'sales' | 'more';
const TABS: { id: AdminTab; label: string; icon: Icon; route: string }[] = [
  { id: 'overview', label: 'Overview', icon: GaugeIcon, route: '/admin' },
  { id: 'partners', label: 'Partners', icon: StorefrontIcon, route: '/admin/partners' },
  { id: 'bookings', label: 'Bookings', icon: CalendarBlankIcon, route: '/admin/bookings' },
  { id: 'sales', label: 'Sales', icon: ChartLineUpIcon, route: '/admin/analytics' },
  { id: 'more', label: 'More', icon: ListIcon, route: '/admin/more' },
];

function AdminTabBar({ active, badges = {} }: { active: AdminTab; badges?: Partial<Record<AdminTab, number>> }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((t) => {
        const on = t.id === active;
        const n = badges[t.id] ?? 0;
        return (
          <Pressable key={t.id} onPress={() => router.replace(t.route as never)} style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
            {on ? <View style={s.indicator} /> : null}
            <View>
              <t.icon size={24} color={on ? colors.primary : colors.onSurfaceVariant} weight={on ? 'fill' : 'regular'} />
              {n > 0 ? <View style={s.badge}><Text style={s.badgeText}>{n > 9 ? '9+' : n}</Text></View> : null}
            </View>
            <Text style={[s.tabLabel, on && { color: colors.primary, fontFamily: fonts.sansBold }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AdminScreen({ title, sub, right, tab, back, children, refreshing, onRefresh, badges }: {
  title: string; sub?: string; right?: ReactNode; tab: AdminTab; back?: boolean; children: ReactNode;
  refreshing?: boolean; onRefresh?: () => void; badges?: Partial<Record<AdminTab, number>>;
}) {
  const insets = useSafeAreaInsets();
  const { user, isAdmin } = useAuth();
  const staff = !!user && isAdmin;
  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceAlt }}>
      <StatusBar style="dark" />
      <View style={[s.header, { paddingTop: insets.top + 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {back ? <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/more'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back"><ArrowLeftIcon size={22} color={colors.onSurface} weight="bold" /></Pressable> : null}
          <View style={{ flex: 1 }}>
            <Text style={s.kicker}>Mountain Planet admin</Text>
            <Text style={s.title} numberOfLines={1}>{title}</Text>
          </View>
          {right}
        </View>
        {sub ? <Text style={s.sub}>{sub}</Text> : null}
      </View>
      {staff ? (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', padding: 32, gap: 12 }}>
          <ShieldCheckIcon size={48} color={colors.onSurfaceVariant} weight="duotone" />
          <Text style={[s.title, { textAlign: 'center' }]}>Staff only</Text>
          <Text style={[s.sub, { textAlign: 'center' }]}>Sign in with a Mountain Planet staff account to open the admin dashboard.</Text>
          <Btn primary label="Staff login" onPress={() => router.replace('/admin/login')} />
        </View>
      )}
      {staff ? <AdminTabBar active={tab} badges={badges} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1, textTransform: 'uppercase', color: colors.primary },
  title: { fontFamily: fonts.sansBold, fontSize: 21, color: colors.onSurface, flexShrink: 1 },
  sub: { fontFamily: fonts.sans, fontSize: 13, color: colors.onSurfaceVariant, marginTop: 6, lineHeight: 18 },
  bar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingTop: 4 },
  indicator: { position: 'absolute', top: -7, height: 3, width: 44, borderRadius: 2, backgroundColor: colors.primary },
  tabLabel: { fontFamily: fonts.sansMedium, fontSize: 11.5, color: colors.onSurfaceVariant },
  badge: { position: 'absolute', top: -4, right: -9, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#fff', fontFamily: fonts.sansBold, fontSize: 10 },
});

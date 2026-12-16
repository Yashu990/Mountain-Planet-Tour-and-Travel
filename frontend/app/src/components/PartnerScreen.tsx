// Frame for every partner-app screen: compact header (title, badge, actions), scrolling body and the
// partner bottom tab bar (Dashboard · Bookings · Rates · Reviews · Menu). Uses the app's design tokens.
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { ArrowLeftIcon, CalendarBlankIcon, HouseIcon, ListIcon, PercentIcon, StarIcon, type Icon } from '@/components/icons';

export type PartnerTab = 'dashboard' | 'bookings' | 'rates' | 'reviews' | 'menu';
const TABS: { id: PartnerTab; label: string; icon: Icon; route: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: HouseIcon, route: '/partner' },
  { id: 'bookings', label: 'Bookings', icon: CalendarBlankIcon, route: '/partner/bookings' },
  { id: 'rates', label: 'Rates', icon: PercentIcon, route: '/partner/rates' },
  { id: 'reviews', label: 'Reviews', icon: StarIcon, route: '/partner/reviews' },
  { id: 'menu', label: 'Menu', icon: ListIcon, route: '/partner/menu' },
];

export function PartnerTabBar({ active, badges = {} }: { active: PartnerTab; badges?: Partial<Record<PartnerTab, number>> }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((t) => {
        const on = t.id === active;
        const n = badges[t.id] ?? 0;
        return (
          <Pressable key={t.id} onPress={() => !on && router.replace(t.route as never)} style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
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

export function PartnerScreen({ title, badge, right, sub, tab, back, children, refreshing, onRefresh, badges, footer, head }: {
  /** Replaces the title row (used by the dashboard header). */ head?: ReactNode;
  title: string; badge?: string; right?: ReactNode; sub?: ReactNode; tab: PartnerTab; back?: boolean; children: ReactNode;
  refreshing?: boolean; onRefresh?: () => void; badges?: Partial<Record<PartnerTab, number>>; footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceAlt }}>
      <StatusBar style="dark" />
      <View style={[s.header, { paddingTop: insets.top + 10 }, sub ? { paddingBottom: 0, borderBottomWidth: 0 } : null]}>
        {head ?? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {back ? <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/partner/menu'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back"><ArrowLeftIcon size={22} color={colors.onSurface} weight="bold" /></Pressable> : null}
          <Text style={s.title} numberOfLines={1}>{title}</Text>
          {badge ? <View style={s.titleBadge}><Text style={s.titleBadgeText}>{badge}</Text></View> : null}
          <View style={{ flex: 1 }} />
          {right}
        </View>}
        {sub ? <View style={{ marginTop: 10 }}>{sub}</View> : null}
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer}
      <PartnerTabBar active={tab} badges={badges} />
    </View>
  );
}

/** Small round icon button for the header (search, notifications…). */
export function HeaderIcon({ icon: I, onPress, label, count }: { icon: Icon; onPress: () => void; label: string; count?: number }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={{ padding: 4 }}>
      <I size={24} color={colors.onSurface} />
      {count ? <View style={[s.badge, { right: -2, top: -2 }]}><Text style={s.badgeText}>{count > 9 ? '9+' : count}</Text></View> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontFamily: fonts.sansBold, fontSize: 21, color: colors.onSurface, flexShrink: 1 },
  titleBadge: { backgroundColor: colors.surfaceAlt, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  titleBadgeText: { fontFamily: fonts.sansSemi, fontSize: 12.5, color: colors.onSurface },
  bar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingTop: 4 },
  indicator: { position: 'absolute', top: -7, height: 3, width: 44, borderRadius: 2, backgroundColor: colors.primary },
  tabLabel: { fontFamily: fonts.sansMedium, fontSize: 11.5, color: colors.onSurfaceVariant },
  badge: { position: 'absolute', top: -4, right: -9, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#fff', fontFamily: fonts.sansBold, fontSize: 10 },
});

// Building blocks for the app's partner extranet screens (same look on every screen).
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius } from '@/theme';
import type { Icon } from '@/components/icons';
import { ArrowDownRightIcon, ArrowUpRightIcon } from '@/components/icons';
import type { PartnerBooking } from '@/lib/partnerBookings';
import { statusOf, type StatusKey } from '@/lib/partnerWs';

export const BLUE = colors.primary; // app accent (newdegine.md red)
export const PAGE_BG = '#F6F8FB';

export function PageTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <View style={k.titleRow}>
      <View style={{ flex: 1 }}>
        <Text style={k.title}>{title}</Text>
        {sub ? <Text style={k.sub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Kpi({ icon: I, label, value, note, delta, tint = BLUE, onPress }: { icon: Icon; label: string; value: string; note?: string; delta?: number | null; tint?: string; onPress?: () => void }) {
  const up = (delta ?? 0) >= 0;
  const body = (
    <View style={k.kpi}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><I size={16} color={tint} weight="bold" /><Text style={k.kpiLabel} numberOfLines={1}>{label}</Text></View>
      <Text style={k.kpiValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {delta != null ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          {up ? <ArrowUpRightIcon size={13} color="#16A34A" weight="bold" /> : <ArrowDownRightIcon size={13} color="#DC2626" weight="bold" />}
          <Text style={[k.kpiNote, { color: up ? '#16A34A' : '#DC2626', fontFamily: fonts.sansBold }]}>{up ? '+' : ''}{delta.toFixed(1)}%</Text>
          {note ? <Text style={k.kpiNote} numberOfLines={1}> {note}</Text> : null}
        </View>
      ) : note ? <Text style={k.kpiNote} numberOfLines={2}>{note}</Text> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} style={{ width: '48.5%' }} accessibilityRole="button" accessibilityLabel={label}>{body}</Pressable> : <View style={{ width: '48.5%' }}>{body}</View>;
}
export const KpiGrid = ({ children }: { children: ReactNode }) => <View style={k.kpiGrid}>{children}</View>;

export function Panel({ title, action, onAction, children, style, flush }: { title?: string; action?: string; onAction?: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; flush?: boolean }) {
  return (
    <View style={[k.panel, flush && { paddingHorizontal: 0, paddingBottom: 0 }, style]}>
      {title ? (
        <View style={[k.panelHead, flush && { paddingHorizontal: 14 }]}>
          <Text style={k.panelTitle}>{title}</Text>
          {action ? <Pressable onPress={onAction} hitSlop={8}><Text style={k.link}>{action}</Text></Pressable> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; count?: number }[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingRight: 8 }} style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <Pressable key={t.id} onPress={() => onChange(t.id)} style={{ paddingBottom: 10, borderBottomWidth: 3, borderBottomColor: on ? BLUE : 'transparent', marginBottom: -1 }} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[k.tabText, { color: on ? BLUE : colors.onSurfaceVariant, fontFamily: on ? fonts.sansBold : fonts.sansMedium, fontSize: 14 }]}>{t.label}{t.count != null ? ` (${t.count})` : ''}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Pill-style choice chips (filters, ranges). */
export function Chips<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string }[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
      {items.map((t) => {
        const on = t.id === value;
        return <Pressable key={t.id} onPress={() => onChange(t.id)} style={[k.tab, on && k.tabOn]} accessibilityRole="button" accessibilityState={{ selected: on }}><Text style={[k.tabText, on && { color: '#fff' }]}>{t.label}</Text></Pressable>;
      })}
    </ScrollView>
  );
}

const PILL: Record<'green' | 'amber' | 'red' | 'blue' | 'slate' | 'navy', [string, string]> = {
  green: ['#ECFDF3', '#15803D'], amber: ['#FFF7E6', '#B45309'], red: ['#FEF2F2', '#B91C1C'], blue: ['#EAF2FC', '#1A5FA8'], slate: ['#F1F5F9', '#475569'], navy: ['#13355F', '#FFFFFF'],
};
export function Pill({ label, tone = 'slate' }: { label: string; tone?: keyof typeof PILL }) {
  const [bg, fg] = PILL[tone];
  return <View style={[k.pill, { backgroundColor: bg }]}><Text style={[k.pillText, { color: fg }]}>{label}</Text></View>;
}
const STATUS: Record<StatusKey, [string, keyof typeof PILL]> = {
  pending: ['Pending', 'amber'], confirmed: ['Confirmed', 'green'], 'checked-in': ['Checked in', 'blue'], 'checked-out': ['Checked out', 'slate'], declined: ['Declined', 'red'], cancelled: ['Cancelled', 'slate'],
};
export const StatusPill = ({ b }: { b: PartnerBooking }) => { const [l, t] = STATUS[statusOf(b)]; return <Pill label={l} tone={t} />; };

export function Bar({ value, color = BLUE }: { value: number; color?: string }) {
  return <View style={k.barBg}><View style={[k.barFill, { width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }]} /></View>;
}

export function MiniBars({ data, height = 150 }: { data: { label: string; rev: number; rooms?: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.rev));
  const every = Math.ceil(data.length / 7);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 4 }}>
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height }}>
            <View style={{ width: '70%', height: Math.max(2, (d.rev / max) * (height - 8)), backgroundColor: d.rev ? BLUE : '#E2E8F0', borderRadius: 4 }} />
          </View>
        ))}
      </View>
      {/* labels are centred under their bar and may be wider than it, so long day labels aren't cut off */}
      <View style={{ height: 16, marginTop: 6 }}>
        {data.map((d, i) => (i % every === 0 ? <Text key={i} style={[k.axis, { position: 'absolute', width: 56, marginLeft: -28, left: `${((i + 0.5) / data.length) * 100}%` }]} numberOfLines={1}>{d.label}</Text> : null))}
      </View>
    </View>
  );
}

export function Row({ children, onPress, first }: { children: ReactNode; onPress?: () => void; first?: boolean }) {
  const s = [k.row, first && { borderTopWidth: 0 }];
  return onPress ? <Pressable onPress={onPress} style={s} accessibilityRole="button">{children}</Pressable> : <View style={s}>{children}</View>;
}

export function Avatar({ text }: { text: string }) {
  return <View style={k.avatar}><Text style={k.avatarText}>{text}</Text></View>;
}

export const k = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 14 },
  title: { fontFamily: fonts.sansBold, fontSize: 24, color: colors.onSurface },
  sub: { fontFamily: fonts.sans, fontSize: 13.5, color: colors.onSurfaceVariant, marginTop: 4, lineHeight: 19 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14 },
  kpi: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border, minHeight: 108, gap: 6 },
  kpiLabel: { flex: 1, fontFamily: fonts.sansMedium, fontSize: 12.5, color: colors.onSurfaceVariant },
  kpiValue: { fontFamily: fonts.sansBold, fontSize: 24, color: colors.onSurface },
  kpiNote: { fontFamily: fonts.sans, fontSize: 11.5, color: colors.onSurfaceVariant },
  panel: { backgroundColor: '#fff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  panelTitle: { fontFamily: fonts.sansBold, fontSize: 16, color: colors.onSurface, flex: 1 },
  link: { fontFamily: fonts.sansBold, fontSize: 13, color: BLUE },
  tab: { borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  tabOn: { backgroundColor: BLUE, borderColor: BLUE },
  tabText: { fontFamily: fonts.sansSemi, fontSize: 13, color: colors.onSurface },
  pill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  pillText: { fontFamily: fonts.sansBold, fontSize: 11.5 },
  barBg: { height: 7, borderRadius: 4, backgroundColor: '#E8EEF6', overflow: 'hidden' },
  barFill: { height: 7, borderRadius: 4 },
  axis: { fontFamily: fonts.sans, fontSize: 10, color: colors.onSurfaceVariant, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.border },
  rowTitle: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.onSurface },
  meta: { fontFamily: fonts.sans, fontSize: 12.5, color: colors.onSurfaceVariant },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EEF2F7', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.sansBold, fontSize: 12, color: colors.onSurfaceVariant },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.sans, fontSize: 14, color: colors.onSurface, backgroundColor: '#fff' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  btnText: { fontFamily: fonts.sansSemi, fontSize: 13.5, color: colors.onSurface },
  btnPrimary: { backgroundColor: BLUE, borderColor: BLUE },
});

export function Btn({ label, onPress, primary, danger, icon: I, disabled, style }: { label: string; onPress?: () => void; primary?: boolean; danger?: boolean; icon?: Icon; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const fg = primary ? '#fff' : danger ? '#B91C1C' : colors.onSurface;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [k.btn, primary && k.btnPrimary, danger && { borderColor: '#FECACA' }, (pressed || disabled) && { opacity: 0.6 }, style]} accessibilityRole="button" accessibilityLabel={label}>
      {I ? <I size={16} color={fg} weight="bold" /> : null}
      <Text style={[k.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

// Partner app: Menu tab — profile card (owner, property, partner ID, verified) and links to every other
// partner page (inventory, revenue, payouts, profile & logo, settings, support), view listing and sign out.
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme';
import { useAuth } from '@/lib/auth';
import { usePartnerWs, initials } from '@/lib/partnerWs';
import { PartnerScreen } from '@/components/PartnerScreen';
import {
  ArrowSquareOutIcon, BedIcon, CalendarBlankIcon, CaretRightIcon, ChartLineUpIcon, GearIcon, HeadsetIcon, ImageIcon,
  SealCheckIcon, SignOutIcon, WalletIcon, type Icon,
} from '@/components/icons';

type Item = { icon: Icon; label: string; sub: string; go: () => void };

export default function PartnerMenu() {
  const { signOut } = useAuth();
  const { user, partner, listing, bookings } = usePartnerWs();
  const pending = (bookings ?? []).filter((b) => b.partner_status === 'pending').length;
  const owner = partner?.owner_name || user?.email?.split('@')[0] || 'Partner';
  const logo = listing?.logo_url || null;

  const groups: { title: string; items: Item[] }[] = [
    {
      title: 'Property',
      items: [
        { icon: BedIcon, label: 'Room inventory', sub: 'Room types, photos, units & prices', go: () => router.push('/partner/inventory') },
        { icon: CalendarBlankIcon, label: 'Availability calendar', sub: 'Month view, close dates', go: () => router.push('/partner/calendar') },
        { icon: ImageIcon, label: 'Profile & logo', sub: 'Logos, cover photo, tagline & bio', go: () => router.push('/partner/profile') },
        { icon: GearIcon, label: 'Hotel settings', sub: 'Listing, check-in times, policies', go: () => router.push('/partner/settings') },
      ],
    },
    {
      title: 'Business',
      items: [
        { icon: ChartLineUpIcon, label: 'Revenue & analytics', sub: 'Revenue, ADR, RevPAR, occupancy', go: () => router.push('/partner/revenue') },
        { icon: WalletIcon, label: 'Invoices & payouts', sub: 'Commission, payouts, statements', go: () => router.push('/partner/payments') },
      ],
    },
    {
      title: 'Help',
      items: [
        { icon: HeadsetIcon, label: 'Partner support', sub: 'Call, WhatsApp or email our team', go: () => router.push('/partner/support') },
        ...(listing?.slug && listing.status === 'live'
          ? [{ icon: ArrowSquareOutIcon, label: 'View my listing', sub: 'See your page as guests see it', go: () => router.push({ pathname: '/stays/[slug]', params: { slug: listing.slug } }) }]
          : []),
      ],
    },
  ];

  const doSignOut = () =>
    Alert.alert('Sign out?', 'You can sign back in any time from Partner login.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: async () => { await signOut(); router.replace('/'); } },
    ]);

  return (
    <PartnerScreen title="Menu" tab="menu" badges={{ bookings: pending }}>
      <View style={st.profile}>
        {logo ? <Image source={{ uri: logo }} style={st.logo} /> : <View style={[st.logo, st.logoText]}><Text style={st.logoInit}>{initials(listing?.name || partner?.business_name || owner)}</Text></View>}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={st.owner} numberOfLines={1}>{owner}</Text>
          <Text style={st.prop} numberOfLines={1}>{listing?.name || partner?.business_name}</Text>
          {partner ? <Text style={st.id}>Partner ID · {partner.id.slice(0, 8).toUpperCase()}</Text> : null}
        </View>
        {partner?.status === 'approved' ? (
          <View style={st.verified}><SealCheckIcon size={14} color="#15803D" weight="fill" /><Text style={st.verifiedText}>Verified</Text></View>
        ) : null}
      </View>

      {groups.map((g) => (g.items.length ? (
        <View key={g.title} style={{ marginTop: 18 }}>
          <Text style={st.group}>{g.title}</Text>
          <View style={st.card}>
            {g.items.map((it, i) => (
              <Pressable key={it.label} onPress={it.go} style={({ pressed }) => [st.row, i > 0 && st.rowLine, pressed && { backgroundColor: colors.surfaceAlt }]} accessibilityRole="button" accessibilityLabel={it.label}>
                <View style={st.icon}><it.icon size={20} color={colors.primary} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.label}>{it.label}</Text>
                  <Text style={st.sub} numberOfLines={1}>{it.sub}</Text>
                </View>
                <CaretRightIcon size={18} color={colors.onSurfaceVariant} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null))}

      <Pressable onPress={doSignOut} style={({ pressed }) => [st.card, st.row, { marginTop: 18 }, pressed && { backgroundColor: colors.surfaceAlt }]} accessibilityRole="button">
        <View style={[st.icon, { backgroundColor: '#FEF2F2' }]}><SignOutIcon size={20} color="#B91C1C" /></View>
        <Text style={[st.label, { color: '#B91C1C', flex: 1 }]}>Sign out</Text>
      </Pressable>
      <Text style={[st.sub, { textAlign: 'center', marginTop: 16 }]}>Mountain Planet Partner · {user?.email}</Text>
    </PartnerScreen>
  );
}

const st = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14 },
  logo: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surfaceAlt },
  logoText: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logoInit: { color: '#fff', fontFamily: fonts.sansBold, fontSize: 18 },
  owner: { fontFamily: fonts.sansBold, fontSize: 17, color: colors.onSurface },
  prop: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.onSurface },
  id: { fontFamily: fonts.sans, fontSize: 12.5, color: colors.onSurfaceVariant },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ECFDF3', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' },
  verifiedText: { fontFamily: fonts.sansSemi, fontSize: 12, color: '#15803D' },
  group: { fontFamily: fonts.sansSemi, fontSize: 12.5, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8, marginLeft: 4 },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.border },
  icon: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#FDECEF', alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.sansSemi, fontSize: 15, color: colors.onSurface },
  sub: { fontFamily: fonts.sans, fontSize: 12.5, color: colors.onSurfaceVariant, marginTop: 1 },
});

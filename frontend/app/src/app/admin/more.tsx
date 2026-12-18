// Admin "More" menu: the rest of the admin dashboard, the website and sign out.
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme';
import { useAuth } from '@/lib/auth';
import { badgesOf, useAdminData } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { ArrowSquareOutIcon, BedIcon, CaretRightIcon, FileTextIcon, SignOutIcon, StarIcon, UsersIcon, WalletIcon, type Icon } from '@/components/icons';

const SITE = 'https://mountainplanetwebiste.vercel.app';

export default function AdminMore() {
  const { isAdmin, user, signOut } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const pendingListings = d.listings.filter((l) => l.status === 'pending').length;
  const toModerate = d.reviews.filter((r) => !r.approved).length + d.stories.filter((s) => !s.approved).length;
  const toReview = d.partners.filter((p) => p.status === 'submitted').length;

  const groups: { title: string; items: { icon: Icon; label: string; sub: string; n?: number; go: () => void }[] }[] = [
    {
      title: 'Partners',
      items: [
        { icon: BedIcon, label: 'Property listings', sub: 'Approve, pause or check listings', n: pendingListings, go: () => router.push('/admin/listings') },
        { icon: FileTextIcon, label: 'Partner documents', sub: 'ID, PAN / VAT, licences and photos', n: toReview, go: () => router.push('/admin/documents') },
      ],
    },
    {
      title: 'Business',
      items: [
        { icon: WalletIcon, label: 'Financials & payouts', sub: 'Commission, payouts, monthly revenue', go: () => router.push('/admin/finance') },
        { icon: UsersIcon, label: 'Users & guests', sub: 'Travellers, partners and staff', go: () => router.push('/admin/users') },
        { icon: StarIcon, label: 'Reviews & moderation', sub: 'Reviews, stories and trip requests', n: toModerate, go: () => router.push('/admin/moderation') },
      ],
    },
    {
      title: 'Website',
      items: [{ icon: ArrowSquareOutIcon, label: 'Open the website admin', sub: 'The same dashboard on a big screen', go: () => Linking.openURL(`${SITE}/admin`) }],
    },
  ];

  return (
    <AdminScreen title="More" tab="more" badges={badgesOf(d)} refreshing={d.refreshing} onRefresh={d.refresh}>
      {groups.map((g) => (
        <View key={g.title} style={{ marginBottom: 18 }}>
          <Text style={st.group}>{g.title}</Text>
          <View style={st.card}>
            {g.items.map((it, i) => (
              <Pressable key={it.label} onPress={it.go} style={({ pressed }) => [st.row, i > 0 && st.rowLine, pressed && { backgroundColor: colors.surfaceAlt }]} accessibilityRole="button" accessibilityLabel={it.label}>
                <View style={st.icon}><it.icon size={20} color={colors.primary} weight="duotone" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.label}>{it.label}</Text>
                  <Text style={st.sub}>{it.sub}</Text>
                </View>
                {it.n ? <View style={st.badge}><Text style={st.badgeText}>{it.n}</Text></View> : null}
                <CaretRightIcon size={16} color={colors.onSurfaceVariant} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <Pressable onPress={async () => { await signOut(); router.replace('/'); }} style={[st.card, st.row]} accessibilityRole="button" accessibilityLabel="Sign out">
        <View style={[st.icon, { backgroundColor: '#FEF2F2' }]}><SignOutIcon size={20} color="#B91C1C" /></View>
        <Text style={[st.label, { color: '#B91C1C', flex: 1 }]}>Sign out</Text>
      </Pressable>
      <Text style={[st.sub, { textAlign: 'center', marginTop: 16 }]}>Signed in as {user?.email}</Text>
    </AdminScreen>
  );
}

const st = StyleSheet.create({
  group: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.onSurfaceVariant, marginBottom: 8, marginLeft: 4 },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.border },
  icon: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#FDECEE', alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.sansSemi, fontSize: 15, color: colors.onSurface },
  sub: { fontFamily: fonts.sans, fontSize: 12.5, color: colors.onSurfaceVariant, marginTop: 2 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: '#fff', fontFamily: fonts.sansBold, fontSize: 11.5 },
});

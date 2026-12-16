// Shown in the customer area when a hotel / homestay partner account is signed in:
// partner accounts are kept separate from customer accounts.
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors, space, type } from '@/theme';
import { useAuth } from '@/lib/auth';
import { Card, Gutter, PrimaryButton, TextButton } from '@/components/ui';
import { ShieldCheckIcon, StorefrontIcon } from '@/components/icons';

export function PartnerAccountNotice({ admin = false }: { admin?: boolean }) {
  const auth = useAuth();
  if (admin) {
    return (
      <Gutter style={{ marginTop: space.lg }}>
        <Card style={{ gap: 12, alignItems: 'flex-start' }}>
          <ShieldCheckIcon size={30} color={colors.primary} weight="duotone" />
          <Text style={type.headlineMd}>You’re signed in as an admin</Text>
          <Text style={[type.bodyMd, { color: colors.onSurfaceVariant }]}>
            Admin accounts only use the Staff panel. They can’t use the customer area or make bookings — please use a personal account for your own trips.
          </Text>
          <View style={{ alignSelf: 'stretch', gap: 8 }}>
            <PrimaryButton label="Open the Staff panel" onPress={() => router.push('/admin')} />
            <TextButton label="Sign out" arrow={false} onPress={async () => { await auth.signOut(); }} />
          </View>
        </Card>
      </Gutter>
    );
  }
  return (
    <Gutter style={{ marginTop: space.lg }}>
      <Card style={{ gap: 12, alignItems: 'flex-start' }}>
        <StorefrontIcon size={30} color={colors.primary} weight="duotone" />
        <Text style={type.headlineMd}>You’re signed in as a partner</Text>
        <Text style={[type.bodyMd, { color: colors.onSurfaceVariant }]}>
          This is a hotel / homestay partner account. Partner accounts can’t use the customer area or make bookings — please use a personal account for your own trips.
        </Text>
        <View style={{ alignSelf: 'stretch', gap: 8 }}>
          <PrimaryButton label="Open my Partner portal" onPress={() => router.push('/partner')} />
          <TextButton label="Sign out" arrow={false} onPress={async () => { await auth.signOut(); }} />
        </View>
      </Card>
    </Gutter>
  );
}

// Admin: documents each partner uploaded, with what is still missing. Files open through a short-lived signed link.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { docLink, docsFor, KIND_LABEL } from '@/lib/partners';
import { fmtDay, dayOf, pid, useAdminData } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Chips, Panel, Pill, Row, k } from '@/components/partnerKit';
import { CheckCircleIcon, CircleIcon, FileTextIcon } from '@/components/icons';

type F = 'missing' | 'complete' | 'all';

export default function AdminDocuments() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const [f, setF] = useState<F>('all');

  const rows = useMemo(() => d.partners.filter((p) => p.status !== 'draft' || d.docs.some((x) => x.partner_id === p.id)).map((p) => {
    const mine = d.docs.filter((x) => x.partner_id === p.id);
    const need = docsFor(p.kind).filter((x) => x.required);
    const missing = need.filter((x) => !mine.some((m) => m.doc_type === x.type));
    return { p, mine, need, missing };
  }), [d.partners, d.docs]);
  const shown = rows.filter((r) => f === 'all' || (f === 'missing' ? r.missing.length > 0 : r.missing.length === 0));

  const open = async (path: string) => {
    try {
      const url = await docLink(path);
      if (url) await Linking.openURL(url); else Alert.alert('Could not open', 'The file link could not be created.');
    } catch (e) { Alert.alert('Could not open', e instanceof Error ? e.message : 'Please try again.'); }
  };

  return (
    <AdminScreen title="Partner documents" sub="ID, PAN / VAT, licences and photos sent with each application. Only staff can open them." tab="more" back refreshing={d.refreshing} onRefresh={d.refresh}>
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <>
          <Chips value={f} onChange={setF} items={[
            { id: 'all', label: `All (${rows.length})` }, { id: 'missing', label: `Missing documents (${rows.filter((r) => r.missing.length).length})` },
            { id: 'complete', label: `Complete (${rows.filter((r) => !r.missing.length).length})` },
          ]} />
          <View style={{ height: 12 }} />
          {d.error ? <Text style={[k.meta, { color: colors.destructive }]}>{d.error}</Text> : null}
          {shown.length === 0 ? <Text style={[k.meta, { textAlign: 'center', marginTop: 20 }]}>Nothing here.</Text> : shown.map(({ p, mine, need, missing }) => (
            <Panel key={p.id} title={p.business_name} action="Open partner" onAction={() => router.push({ pathname: '/admin/partner/[id]', params: { id: p.id } })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -4, marginBottom: 6 }}>
                <Text style={[k.meta, { flex: 1 }]} numberOfLines={1}>{KIND_LABEL[p.kind]} · {pid(p.id)} · {mine.length} file(s)</Text>
                {missing.length ? <Pill label={`${missing.length} missing`} tone="amber" /> : <Pill label="Complete" tone="green" />}
              </View>
              {need.map((n) => {
                const has = mine.some((m) => m.doc_type === n.type);
                return (
                  <View key={n.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 }}>
                    {has ? <CheckCircleIcon size={16} color="#15803D" weight="fill" /> : <CircleIcon size={16} color={colors.onSurfaceVariant} />}
                    <Text style={[k.meta, { color: has ? colors.onSurface : colors.onSurfaceVariant }]}>{n.label}</Text>
                  </View>
                );
              })}
              {mine.map((x) => (
                <Row key={x.id}>
                  <FileTextIcon size={18} color={colors.primary} />
                  <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => open(x.path)} accessibilityRole="link" accessibilityLabel={`Open ${x.file_name || 'file'}`}>
                    <Text style={[k.rowTitle, { color: colors.primary }]} numberOfLines={1}>{x.file_name || 'File'}</Text>
                    <Text style={k.meta} numberOfLines={1}>{x.doc_type.replace(/_/g, ' ')} · {fmtDay(dayOf(x.created_at))}</Text>
                  </Pressable>
                </Row>
              ))}
            </Panel>
          ))}
        </>
      )}
    </AdminScreen>
  );
}

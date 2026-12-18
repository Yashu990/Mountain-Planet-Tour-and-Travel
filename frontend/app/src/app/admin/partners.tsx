// Admin: hotel and homestay partners, from onboarding draft to live listing.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { KIND_LABEL } from '@/lib/partners';
import { badgesOf, dayOf, fmtDay, pid, useAdminData, type AdminListing, type AdminPartner } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Avatar, Btn, Chips, Kpi, KpiGrid, Panel, Pill, Row, k } from '@/components/partnerKit';
import { BedIcon, CheckCircleIcon, ClockIcon, StorefrontIcon } from '@/components/icons';

type F = 'review' | 'draft' | 'approved' | 'changes' | 'all';
const match = (p: AdminPartner, f: F) =>
  f === 'all' || (f === 'review' && p.status === 'submitted') || (f === 'draft' && p.status === 'draft')
  || (f === 'approved' && p.status === 'approved') || (f === 'changes' && (p.status === 'rejected' || p.status === 'suspended'));

function partnerPill(p: AdminPartner, l?: AdminListing): [string, 'green' | 'amber' | 'red' | 'blue' | 'slate'] {
  if (p.status === 'submitted') return ['Pending review', 'amber'];
  if (p.status === 'draft') return ['Onboarding draft', 'slate'];
  if (p.status === 'rejected') return ['Changes requested', 'red'];
  if (p.status === 'suspended') return ['Suspended', 'red'];
  if (l?.status === 'live') return ['Active', 'green'];
  if (l?.status === 'pending') return ['Listing to approve', 'amber'];
  if (l?.status === 'paused') return ['Delisted', 'slate'];
  return ['Approved · no listing', 'blue'];
}

export default function AdminPartners() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const [f, setF] = useState<F>('all');
  const [q, setQ] = useState('');
  const listingOf = useMemo(() => new Map(d.listings.map((l) => [l.partner_id, l])), [d.listings]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return d.partners.filter((p) => match(p, f) && (!s || [p.business_name, p.owner_name, p.city, p.email, p.phone].some((x) => x?.toLowerCase().includes(s))));
  }, [d.partners, f, q]);
  const n = (x: F) => d.partners.filter((p) => match(p, x)).length;

  return (
    <AdminScreen title="Hotel partners" sub="Applications, documents and listings for every partner." tab="partners" badges={badgesOf(d)} refreshing={d.refreshing} onRefresh={d.refresh}>
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <>
          <KpiGrid>
            <Kpi icon={ClockIcon} label="To review" value={String(n('review'))} note="Applications sent" onPress={() => setF('review')} />
            <Kpi icon={StorefrontIcon} label="Onboarding" value={String(n('draft'))} note="Started, not sent yet" onPress={() => setF('draft')} />
            <Kpi icon={CheckCircleIcon} label="Approved" value={String(n('approved'))} note={`${d.listings.filter((l) => l.status === 'live').length} listing(s) live`} onPress={() => setF('approved')} />
            <Kpi icon={BedIcon} label="Listings to approve" value={String(d.listings.filter((l) => l.status === 'pending').length)} note="Open listings" onPress={() => router.push('/admin/listings')} />
          </KpiGrid>
          <TextInput value={q} onChangeText={setQ} placeholder="Search business, owner, city, phone…" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginBottom: 10 }]} autoCapitalize="none" />
          <Chips value={f} onChange={setF} items={[
            { id: 'all', label: `All (${n('all')})` }, { id: 'review', label: `To review (${n('review')})` }, { id: 'draft', label: `Drafts (${n('draft')})` },
            { id: 'approved', label: `Approved (${n('approved')})` }, { id: 'changes', label: `Changes / paused (${n('changes')})` },
          ]} />
          <View style={{ height: 12 }} />
          <Panel flush title={`${rows.length} partner${rows.length === 1 ? '' : 's'}`} action="Listings" onAction={() => router.push('/admin/listings')}>
            {d.error ? <Text style={[k.meta, { color: colors.destructive, paddingHorizontal: 14 }]}>{d.error}</Text> : null}
            {rows.length === 0 ? <Text style={[k.meta, { paddingHorizontal: 14, paddingBottom: 14 }]}>No partners match.</Text> : rows.map((p, i) => {
              const l = listingOf.get(p.id);
              const [label, tone] = partnerPill(p, l);
              return (
                <View key={p.id} style={{ paddingHorizontal: 14 }}>
                  <Row first={i === 0} onPress={() => router.push({ pathname: '/admin/partner/[id]', params: { id: p.id } })}>
                    <Avatar text={p.business_name.slice(0, 2).toUpperCase()} />
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text style={k.rowTitle} numberOfLines={1}>{p.business_name}</Text>
                      <Text style={k.meta} numberOfLines={1}>{KIND_LABEL[p.kind]} · {p.city || 'City not added'} · {pid(p.id)}</Text>
                      <Text style={k.meta} numberOfLines={1}>{p.owner_name || 'Owner not added'}{p.phone ? ` · ${p.phone}` : ''} · {fmtDay(dayOf(p.created_at))}</Text>
                    </View>
                    <Pill label={label} tone={tone} />
                  </Row>
                  {l && (l.status === 'pending' || l.status === 'draft') ? (
                    <Btn label={l.status === 'pending' ? 'Review listing' : 'Review draft listing'} primary style={{ marginBottom: 10, alignSelf: 'flex-start' }}
                      onPress={() => router.push({ pathname: '/admin/listing/[slug]', params: { slug: l.slug } })} />
                  ) : null}
                </View>
              );
            })}
          </Panel>
        </>
      )}
    </AdminScreen>
  );
}

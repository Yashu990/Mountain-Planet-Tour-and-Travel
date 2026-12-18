// Admin: reviews, traveller stories and trip requests waiting for the team.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { ago, reloadAdminData } from '@/lib/adminData';
import { Stars } from '@/components/ui';
import { AdminScreen } from '@/components/AdminScreen';
import { Btn, Panel, Tabs, k } from '@/components/partnerKit';

type Tab = 'reviews' | 'stories' | 'enquiries';
interface ERow { id: string; name: string; email: string; created_at: string; tour_slugs: string[]; budget: string | null; travellers: string | null; start_date: string | null; message: string | null; status: string }
interface SRow { id: string; name: string; country: string | null; trip: string | null; story: string; rating: number; photos: string[]; created_at: string }
interface RRow { id: string; name: string; tour_slug: string | null; stay_slug: string | null; rating: number; text: string; created_at: string }

export default function AdminModeration() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState<Tab>('reviews');
  const [rows, setRows] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    setError('');
    const q = tab === 'enquiries'
      ? supabase.from('enquiries').select('*').order('created_at', { ascending: false }).limit(200)
      : supabase.from(tab).select('*').eq('approved', false).order('created_at', { ascending: false }).limit(100);
    const { data, error: e } = await q;
    if (e) setError(e.message);
    setRows(data ?? []);
    setLoading(false);
  }, [tab, isAdmin]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data for the selected tab
    load();
  }, [load]);

  const moderate = async (table: 'stories' | 'reviews', id: string, approve: boolean) => {
    if (!supabase) return;
    const { error: e } = approve ? await supabase.from(table).update({ approved: true }).eq('id', id) : await supabase.from(table).delete().eq('id', id);
    if (e) Alert.alert('Could not update', e.message);
    load();
    void reloadAdminData().catch(() => {});
  };
  const setEnquiryStatus = async (id: string, status: string) => {
    if (!supabase) return;
    const { error: e } = await supabase.from('enquiries').update({ status }).eq('id', id);
    if (e) Alert.alert('Could not update', e.message);
    load();
  };

  return (
    <AdminScreen title="Reviews & moderation" sub="Approve reviews and traveller stories before they appear on the website and app." tab="more" back onRefresh={load}>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'reviews', label: 'Reviews' }, { id: 'stories', label: 'Stories' }, { id: 'enquiries', label: 'Trip requests' }]} />
      <View style={{ height: 14 }} />
      {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : error ? <Text style={[k.meta, { color: colors.destructive }]}>{error}</Text> : rows.length === 0 ? (
        <Text style={[k.meta, { textAlign: 'center', marginTop: 20 }]}>Nothing waiting right now.</Text>
      ) : (
        <>
          {tab === 'reviews' && (rows as RRow[]).map((r) => (
            <Panel key={r.id}>
              <Text style={k.meta}>{r.tour_slug ?? r.stay_slug} · {ago(r.created_at)}</Text>
              <Text style={[k.rowTitle, { marginTop: 4 }]}>{r.name}</Text>
              <View style={{ marginVertical: 6 }}><Stars n={r.rating} /></View>
              <Text style={k.meta}>{r.text}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Btn primary label="Approve" onPress={() => moderate('reviews', r.id, true)} />
                <Btn danger label="Delete" onPress={() => moderate('reviews', r.id, false)} />
              </View>
            </Panel>
          ))}
          {tab === 'stories' && (rows as SRow[]).map((s) => (
            <Panel key={s.id}>
              <Text style={k.meta}>{s.trip || 'Story'} · {s.photos.length} photos · {ago(s.created_at)}</Text>
              <Text style={[k.rowTitle, { marginTop: 4 }]}>{s.name}{s.country ? ` · ${s.country}` : ''}</Text>
              <View style={{ marginVertical: 6 }}><Stars n={s.rating} /></View>
              <Text style={k.meta}>{s.story}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Btn primary label="Approve" onPress={() => moderate('stories', s.id, true)} />
                <Btn danger label="Delete" onPress={() => moderate('stories', s.id, false)} />
              </View>
            </Panel>
          ))}
          {tab === 'enquiries' && (rows as ERow[]).map((e) => (
            <Panel key={e.id}>
              <Text style={k.meta}>Trip request · {ago(e.created_at)} · {e.status}</Text>
              <Text style={[k.rowTitle, { marginTop: 4 }]}>{e.name}</Text>
              <Text style={k.meta} selectable>{e.email}</Text>
              <Text style={[k.meta, { marginTop: 4 }]}>{e.tour_slugs.join(', ') || 'Custom trip'} · {e.travellers ?? '?'} ppl · {e.budget ?? ''} · {e.start_date ?? ''}</Text>
              {e.message ? <Text style={[k.meta, { color: colors.onSurface, marginTop: 4 }]}>{e.message}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {['replied', 'booked', 'closed'].map((s) => <Btn key={s} label={`Mark ${s}`} onPress={() => setEnquiryStatus(e.id, s)} />)}
              </View>
            </Panel>
          ))}
        </>
      )}
    </AdminScreen>
  );
}

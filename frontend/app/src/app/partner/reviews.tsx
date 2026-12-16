// Partner: Guest reviews — rating, response rate, recommend rate, sentiment; tabs; public replies.
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { colors } from '@/theme';
import { supabase } from '@/lib/supabase';
import { usePartnerWs, fmt, initials, type Review } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { Gutter, Screen } from '@/components/ui';
import { BackHeader } from '@/components/BackHeader';
import { Avatar, Bar, Btn, Kpi, KpiGrid, PageTitle, Panel, Tabs, k } from '@/components/partnerKit';
import { ChatCircleIcon, CheckCircleIcon, SmileyIcon, StarIcon } from '@/components/icons';

type Tab = 'all' | 'pending' | 'positive' | 'neutral' | 'critical';

export default function PartnerReviews() {
  const { reviews } = usePartnerWs();
  const [tab, setTab] = useState<Tab>('all');
  const all = reviews ?? [];
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  const replied = all.filter((r) => r.partner_reply).length;
  const pos = all.filter((r) => r.rating >= 4).length, neu = all.filter((r) => r.rating === 3).length, crit = all.filter((r) => r.rating <= 2).length;
  const f: Record<Tab, (r: Review) => boolean> = { all: () => true, pending: (r) => !r.partner_reply, positive: (r) => r.rating >= 4, neutral: (r) => r.rating === 3, critical: (r) => r.rating <= 2 };
  const list = all.filter(f[tab]);
  const p = (n: number) => (all.length ? `${((n / all.length) * 100).toFixed(1)}%` : '0.0%');
  return (
    <Screen>
      <BackHeader />
      <Gutter>
        <PageTitle title="Guest Reviews" sub="Reply to guests — your reply is shown publicly under their review." />
        <KpiGrid>
          <Kpi icon={StarIcon} tint="#F59E0B" label="Overall rating" value={`${avg.toFixed(1)} / 5`} note={`${all.length} review(s)`} />
          <Kpi icon={ChatCircleIcon} label="Response rate" value={p(replied)} note={`${all.length - replied} pending reply`} />
          <Kpi icon={CheckCircleIcon} tint="#16A34A" label="Recommend rate" value={p(pos)} note="Rated 4 or 5 stars" />
          <Kpi icon={SmileyIcon} tint="#16A34A" label="Sentiment" value={`${p(pos)} positive`} note={`${pos} · ${neu} · ${crit} (pos · neu · crit)`} />
        </KpiGrid>
        <Panel title="Rating breakdown">
          {[5, 4, 3, 2, 1].map((n) => { const c = all.filter((r) => r.rating === n).length; return <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}><Text style={[k.meta, { width: 48 }]}>{n} star{n > 1 ? 's' : ''}</Text><View style={{ flex: 1 }}><Bar value={all.length ? (c / all.length) * 100 : 0} /></View><Text style={[k.meta, { width: 24, textAlign: 'right' }]}>{c}</Text></View>; })}
        </Panel>
        <View style={{ marginBottom: 12 }}><Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All', count: all.length }, { id: 'pending', label: 'Pending reply', count: all.length - replied }, { id: 'positive', label: 'Positive', count: pos }, { id: 'neutral', label: 'Neutral', count: neu }, { id: 'critical', label: 'Critical', count: crit }]} /></View>
        {reviews === null ? <Text style={k.meta}>Loading…</Text> : list.length === 0 ? <Panel><Text style={k.meta}>{all.length ? 'No reviews here.' : 'No reviews yet. After guests stay, their approved reviews appear here and you can reply.'}</Text></Panel> : list.map((r) => <Item key={r.id} r={r} />)}
      </Gutter>
    </Screen>
  );
}

function Item({ r }: { r: Review }) {
  const { refreshReviews } = usePartnerWs();
  const { toast } = useStore();
  const [editing, setEditing] = useState(!r.partner_reply);
  const [text, setText] = useState(r.partner_reply ?? '');
  const [busy, setBusy] = useState(false);
  const first = r.name.split(' ')[0];
  const send = async (value: string | null) => {
    if (!supabase) return;
    if (value !== null && value.trim().length < 2) return toast('Please write a reply.');
    setBusy(true);
    const { error } = await supabase.rpc('partner_reply_review', { review: r.id, reply: value });
    setBusy(false);
    if (error) return toast(error.message.replace(/^.*?ERROR:\s*/i, ''));
    toast(value === null ? 'Reply deleted' : 'Reply posted');
    await refreshReviews();
    setEditing(value === null);
  };
  return (
    <Panel>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Avatar text={initials(r.name)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={k.rowTitle}>{r.name}{r.country ? <Text style={k.meta}> · {r.country}</Text> : null}</Text>
          <Text style={k.meta}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} · {fmt(r.created_at.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
        </View>
      </View>
      <Text style={[k.meta, { color: colors.onSurface, marginTop: 8, lineHeight: 20 }]}>{r.text}</Text>
      {r.partner_reply && !editing ? (
        <View style={{ backgroundColor: '#F7F9FC', borderRadius: 10, padding: 10, marginTop: 10, gap: 6 }}>
          <Text style={k.rowTitle}>Your reply</Text>
          <Text style={k.meta}>“{r.partner_reply}”</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn label="Edit" onPress={() => setEditing(true)} /><Btn label="Delete" danger onPress={() => send(null)} disabled={busy} /></View>
        </View>
      ) : null}
      {editing ? (
        <View style={{ marginTop: 10, gap: 8 }}>
          <TextInput value={text} onChangeText={setText} maxLength={1000} multiline placeholder={`Write a public reply to ${first}…`} placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { minHeight: 64, textAlignVertical: 'top' }]} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn label="Template" onPress={() => setText(r.rating >= 4 ? `Thank you so much, ${first}! We are happy you enjoyed your stay and hope to welcome you back soon.` : `Thank you for your feedback, ${first}. We are sorry about this and are working to improve.`)} />
            <Btn label={busy ? 'Posting…' : 'Post reply'} primary onPress={() => send(text)} disabled={busy} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
    </Panel>
  );
}

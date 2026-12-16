// Partner app: Guest reviews — rating in the header, response rate, rating breakdown, tabs and public replies.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { supabase } from '@/lib/supabase';
import { usePartnerWs, fmt, initials, type Review } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Avatar, Bar, Btn, Panel, Tabs, k } from '@/components/partnerKit';
import { ArrowBendUpLeftIcon, ChatCircleIcon, StarIcon } from '@/components/icons';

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
    <PartnerScreen
      title="Guest Reviews"
      tab="reviews"
      badges={{ reviews: all.length - replied }}
      right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={st.score}>{avg.toFixed(1)}</Text><Text style={k.meta}>/ 5.0</Text><StarIcon size={18} color="#F59E0B" weight="fill" /></View>}
      sub={<View style={{ gap: 10 }}>
        <Text style={k.meta}>{all.length} review{all.length === 1 ? '' : 's'} · Response rate {p(replied)} · {all.length - replied} pending reply</Text>
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All', count: all.length }, { id: 'pending', label: 'Pending', count: all.length - replied }, { id: 'positive', label: 'Positive', count: pos }, { id: 'neutral', label: 'Neutral', count: neu }, { id: 'critical', label: 'Critical', count: crit }]} />
      </View>}
    >
      {tab === 'all' && all.length ? (
        <Panel title="Rating breakdown">
          {[5, 4, 3, 2, 1].map((n) => { const c = all.filter((r) => r.rating === n).length; return <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}><Text style={[k.meta, { width: 20 }]}>{n}★</Text><View style={{ flex: 1 }}><Bar value={all.length ? (c / all.length) * 100 : 0} color="#F59E0B" /></View><Text style={[k.meta, { width: 24, textAlign: 'right' }]}>{c}</Text></View>; })}
          <Text style={[k.meta, { marginTop: 4 }]}>{p(pos)} would recommend (4–5 stars)</Text>
        </Panel>
      ) : null}
      {reviews === null ? <Text style={k.meta}>Loading…</Text> : list.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 48, gap: 8 }}>
          <ChatCircleIcon size={40} color={colors.onSurfaceVariant} />
          <Text style={[k.meta, { textAlign: 'center' }]}>{all.length ? 'No reviews here.' : 'No reviews yet. After guests stay, their approved reviews appear here and you can reply.'}</Text>
        </View>
      ) : <View style={{ gap: 10 }}>{list.map((r) => <Item key={r.id} r={r} />)}</View>}
    </PartnerScreen>
  );
}

const st = StyleSheet.create({
  score: { fontFamily: fonts.sansBold, fontSize: 18, color: colors.onSurface },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14 },
});

function Item({ r }: { r: Review }) {
  const { refreshReviews } = usePartnerWs();
  const { toast } = useStore();
  const [editing, setEditing] = useState(false);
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
    <View style={st.card}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Avatar text={initials(r.name)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={k.rowTitle}>{r.name}{r.country ? <Text style={k.meta}> · {r.country}</Text> : null}</Text>
          <Text style={k.meta}><Text style={{ color: '#F59E0B' }}>{'★'.repeat(r.rating)}</Text>{'☆'.repeat(5 - r.rating)} · {fmt(r.created_at.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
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
            <Btn label="Cancel" onPress={() => { setText(r.partner_reply ?? ''); setEditing(false); }} />
          </View>
        </View>
      ) : null}
      {!r.partner_reply && !editing ? (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}><Btn label="Reply" icon={ArrowBendUpLeftIcon} onPress={() => setEditing(true)} /></View>
      ) : null}
    </View>
  );
}

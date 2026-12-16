import { useMemo, useState } from 'react';
import { Star, MessageSquare, CircleCheck, Smile, Search, Download } from 'lucide-react';
import { supabase, errorText } from '../../../lib/supabase';
import { useWs, type Review } from './data';
import { Bar, Btn, Card, Empty, Kpi, KpiRow, PageHeader, Select, Tabs, downloadCsv, fmtY, initials, inputCls } from './kit';

type Tab = 'all' | 'pending' | 'positive' | 'neutral' | 'critical';
const Stars = ({ n, size = 'h-4 w-4' }: { n: number; size?: string }) => <span className="inline-flex">{Array.from({ length: 5 }, (_, k) => <Star key={k} className={`${size} ${k < Math.round(n) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}</span>;

export default function Reviews() {
  const { reviews } = useWs();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [rating, setRating] = useState('all');
  const [sort, setSort] = useState('new');
  const all = reviews ?? [];
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  const replied = all.filter((r) => r.partner_reply).length;
  const pos = all.filter((r) => r.rating >= 4).length, neu = all.filter((r) => r.rating === 3).length, crit = all.filter((r) => r.rating <= 2).length;
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const f: Record<Tab, (r: Review) => boolean> = { all: () => true, pending: (r) => !r.partner_reply, positive: (r) => r.rating >= 4, neutral: (r) => r.rating === 3, critical: (r) => r.rating <= 2 };
    return all.filter(f[tab]).filter((r) => rating === 'all' || r.rating === Number(rating)).filter((r) => !s || r.name.toLowerCase().includes(s) || r.text.toLowerCase().includes(s))
      .sort((a, b) => (sort === 'new' ? b.created_at.localeCompare(a.created_at) : sort === 'old' ? a.created_at.localeCompare(b.created_at) : sort === 'high' ? b.rating - a.rating : a.rating - b.rating));
  }, [all, tab, q, rating, sort]);

  return (
    <div>
      <PageHeader title="Guest Reviews" sub="Read and reply to the reviews guests leave for your property. Replies are shown publicly under the review."
        actions={<Btn icon={Download} onClick={() => downloadCsv('reviews.csv', ['Date', 'Guest', 'Country', 'Rating', 'Review', 'Your reply'], all.map((r) => [r.created_at.slice(0, 10), r.name, r.country, r.rating, r.text, r.partner_reply]))}>Export reviews</Btn>} />
      <KpiRow>
        <Kpi I={Star} label="Overall rating" value={<span>{avg.toFixed(1)}<span className="text-ink-soft"> / 5.0</span></span>} extra={<Stars n={avg} size="h-5 w-5" />} note={`Based on ${all.length} review${all.length === 1 ? '' : 's'}`} />
        <Kpi I={MessageSquare} label="Response rate" value={`${all.length ? ((replied / all.length) * 100).toFixed(1) : '0.0'}%`} note={`${all.length - replied} review(s) pending reply`} />
        <Kpi I={CircleCheck} tone="text-emerald-600" label="Recommend rate" value={`${all.length ? ((pos / all.length) * 100).toFixed(1) : '0.0'}%`} note="Guests who rated 4 or 5 stars" />
        <Kpi I={Smile} tone="text-emerald-600" label="Review sentiment" value={`${all.length ? ((pos / all.length) * 100).toFixed(1) : '0.0'}% positive`} valueSize="text-[24px]" note={`Positive ${pos} · Neutral ${neu} · Critical ${crit}`} />
      </KpiRow>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card pad={false}>
          <div className="space-y-4 px-5 pt-5 sm:px-6 sm:pt-6">
            <Tabs underline value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All reviews', count: all.length }, { id: 'pending', label: 'Pending reply', count: all.length - replied }, { id: 'positive', label: 'Positive (4–5★)', count: pos }, { id: 'neutral', label: 'Neutral (3★)', count: neu }, { id: 'critical', label: 'Critical (1–2★)', count: crit }]} />
            <div className="flex flex-wrap gap-3 pb-5">
              <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reviews, guest name, keyword…" className={`${inputCls} pl-9`} /></label>
              <Select label="Rating" value={rating} onChange={setRating} options={[{ value: 'all', label: 'All' }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} stars` }))]} />
              <Select label="Sort by" value={sort} onChange={setSort} options={[{ value: 'new', label: 'Newest first' }, { value: 'old', label: 'Oldest first' }, { value: 'high', label: 'Highest rating' }, { value: 'low', label: 'Lowest rating' }]} />
            </div>
          </div>
          <ul>{list.map((r) => <ReviewItem key={r.id} r={r} />)}</ul>
          {!reviews && <Empty>Loading…</Empty>}
          {reviews && list.length === 0 && <Empty>{all.length ? 'No reviews match.' : 'No reviews yet. After guests stay, their approved reviews appear here and you can reply.'}</Empty>}
        </Card>
        <div className="space-y-6">
          <Card title="Rating breakdown">
            <ul className="space-y-3">{[5, 4, 3, 2, 1].map((n) => { const c = all.filter((r) => r.rating === n).length; const p = all.length ? (c / all.length) * 100 : 0; return <li key={n} className="flex items-center gap-3 text-sm"><span className="w-14 shrink-0 text-ink">{n} star{n === 1 ? '' : 's'}</span><Bar value={p} /><span className="w-16 shrink-0 text-right text-ink-soft">{c} · {p.toFixed(0)}%</span></li>; })}</ul>
          </Card>
          <Card title="Response progress">
            <div className="mb-2 flex justify-between text-sm"><b className="text-ink">{all.length ? ((replied / all.length) * 100).toFixed(1) : '0.0'}% replied</b><span className="text-ink-soft">{replied} / {all.length} reviews</span></div>
            <Bar value={all.length ? (replied / all.length) * 100 : 0} />
            <p className="mt-3 text-sm text-muted">{all.length - replied} review(s) awaiting your response. A short, friendly reply builds trust with future guests.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ReviewItem({ r }: { r: Review }) {
  const { reloadReviews } = useWs();
  const [editing, setEditing] = useState(!r.partner_reply);
  const [text, setText] = useState(r.partner_reply ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const send = async (value: string | null) => {
    if (!supabase) return;
    if (value !== null && value.trim().length < 2) return setError('Please write a reply.');
    setBusy(true); setError('');
    const { error: e } = await supabase.rpc('partner_reply_review', { review: r.id, reply: value });
    setBusy(false);
    if (e) return setError(errorText(e));
    await reloadReviews();
    setEditing(value === null);
    if (value === null) setText('');
  };
  return (
    <li className="border-t border-line px-5 py-5 sm:px-6">
      <div className="flex gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#EEF2F7] text-xs font-bold text-ink-soft">{initials(r.name)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[14.5px] text-ink"><b>{r.name}</b>{r.country && <span className="text-muted"> · {r.country}</span>}</p>
            <p className="flex items-center gap-2 text-sm text-muted"><b className="text-ink">{r.rating.toFixed(1)}</b><Stars n={r.rating} /> · {fmtY(r.created_at.slice(0, 10))}</p>
          </div>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{r.text}</p>
          {r.partner_reply && !editing && (
            <div className="mt-3 rounded-lg bg-[#F7F9FC] p-4 text-sm">
              <p className="font-semibold text-ink">Your reply{r.partner_reply_at && <span className="font-normal text-muted"> · {fmtY(r.partner_reply_at.slice(0, 10))}</span>}</p>
              <p className="mt-1 text-ink-soft">“{r.partner_reply}”</p>
              <p className="mt-2 flex gap-3"><button type="button" onClick={() => setEditing(true)} className="font-semibold text-[#2563EB]">Edit reply</button><button type="button" onClick={() => send(null)} disabled={busy} className="font-semibold text-red-600">Delete</button></p>
            </div>
          )}
          {editing && (
            <div className="mt-3 flex flex-wrap gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={`Write a public reply to ${r.name.split(' ')[0]}…`} className={`${inputCls} min-w-[220px] flex-1`} />
              <Btn onClick={() => setText(r.rating >= 4 ? `Thank you so much, ${r.name.split(' ')[0]}! We are happy you enjoyed your stay and hope to welcome you back soon.` : `Thank you for your feedback, ${r.name.split(' ')[0]}. We are sorry about this and are working to improve.`)}>Template</Btn>
              <Btn primary onClick={() => send(text)} disabled={busy}>{busy ? 'Posting…' : 'Post reply'}</Btn>
              {r.partner_reply && <Btn onClick={() => { setEditing(false); setText(r.partner_reply ?? ''); }}>Cancel</Btn>}
            </div>
          )}
          {error && <p className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
        </div>
      </div>
    </li>
  );
}

/* Reviews & Moderation: guest reviews (tours and stays) and traveller stories waiting for approval. */
import { useState } from 'react';
import { Star, MessageSquareWarning, Camera, ThumbsUp } from 'lucide-react';
import { useAdmin } from './data';
import { ReviewsPanel, StoriesPanel } from '../Moderation';
import { Card, Kpi, KpiRow, PageHeader, Tabs, Bar } from './kit';

export default function Reviews() {
  const { reviews, stories, listings, reload, loaded } = useAdmin();
  const [tab, setTab] = useState<'reviews' | 'stories'>(reviews.some((r) => !r.approved) || !stories.some((s) => !s.approved) ? 'reviews' : 'stories');
  const shown = reviews.filter((r) => r.approved);
  const avg = shown.length ? shown.reduce((s, r) => s + r.rating, 0) / shown.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => [n, shown.filter((r) => r.rating === n).length] as const);
  const stayName = new Map(listings.map((l) => [l.slug, l.name]));
  const byStay = [...shown.filter((r) => r.stay_slug).reduce((m, r) => { const x = m.get(r.stay_slug!) ?? { s: 0, n: 0 }; x.s += r.rating; x.n++; return m.set(r.stay_slug!, x); }, new Map<string, { s: number; n: number }>())]
    .sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  const refresh = () => void reload();

  return (
    <>
      <PageHeader title="Reviews & Moderation" sub="Approve guest reviews and traveller stories before they appear on the website and app." />
      <KpiRow>
        <Kpi I={Star} tone="text-amber-500" label="Average rating" value={loaded ? (shown.length ? avg.toFixed(2) : '—') : '…'} note={`${shown.length} published review(s)`} />
        <Kpi I={MessageSquareWarning} tone="text-amber-600" label="Reviews waiting" value={reviews.filter((r) => !r.approved).length} note="Approve or remove" />
        <Kpi I={Camera} label="Stories waiting" value={stories.filter((s) => !s.approved).length} note={`${stories.filter((s) => s.approved).length} published`} />
        <Kpi I={ThumbsUp} tone="text-emerald-600" label="4★ and above" value={shown.length ? `${Math.round((shown.filter((r) => r.rating >= 4).length / shown.length) * 100)}%` : '—'} note="Of published reviews" />
      </KpiRow>
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'reviews', label: 'Guest reviews', count: reviews.filter((r) => !r.approved).length }, { id: 'stories', label: 'Traveller stories', count: stories.filter((s) => !s.approved).length }]} /></div>
          {tab === 'reviews' ? <ReviewsPanel onChange={refresh} /> : <StoriesPanel onChange={refresh} />}
        </div>
        <div className="space-y-6">
          <Card title="Rating breakdown">
            <ul className="space-y-3">
              {dist.map(([n, c]) => (
                <li key={n} className="flex items-center gap-3 text-sm"><span className="w-8 shrink-0 font-semibold text-ink">{n}★</span><Bar value={shown.length ? (c / shown.length) * 100 : 0} tone={n <= 2 ? 'red' : n === 3 ? 'amber' : undefined} /><span className="w-8 shrink-0 text-right text-muted">{c}</span></li>
              ))}
            </ul>
          </Card>
          <Card title="Hotel ratings">
            {byStay.length === 0 ? <p className="text-sm text-muted">No hotel reviews published yet.</p> : (
              <ul className="space-y-3 text-[15px]">
                {byStay.map(([slug, x]) => <li key={slug} className="flex justify-between gap-3"><span className="truncate text-ink">{stayName.get(slug) ?? slug}</span><span className="shrink-0 font-semibold">{(x.s / x.n).toFixed(1)}★ <span className="font-normal text-muted">({x.n})</span></span></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

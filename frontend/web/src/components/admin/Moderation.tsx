import { useState, type FormEvent } from 'react';
import { Check, EyeOff, Trash2, Star, Plus } from 'lucide-react';
import { tours } from '../../data/tours';
import { adminStories, setStoryApproved, deleteStory, adminReviews, setReviewApproved, deleteReview, addCustomerReview, storyPhoto } from '../../lib/admin';
import { errorText } from '../../lib/supabase';
import { useList, Filters, Panel, btn, when } from './ui';

const F = ['waiting', 'approved'] as const;
const Stars = ({ n }: { n: number }) => <span className="inline-flex">{Array.from({ length: n }, (_, i) => <Star key={i} className="h-3.5 w-3.5 fill-star text-star" />)}</span>;

function useActions(reload: () => void, onChange: () => void, setError: (m: string) => void) {
  return async (fn: () => Promise<void>, confirm?: string) => {
    if (confirm && !window.confirm(confirm)) return;
    try { await fn(); reload(); onChange(); } catch (e) { setError(errorText(e)); }
  };
}

export function StoriesPanel({ onChange }: { onChange: () => void }) {
  const [f, setF] = useState<(typeof F)[number]>('waiting');
  const { rows, error, setError, reload } = useList(() => adminStories(f === 'approved'), [f]);
  const act = useActions(reload, onChange, setError);
  return (
    <Panel title="Traveller stories" tools={<Filters value={f} options={F} onChange={setF} />} error={error} loading={!rows} empty={rows?.length === 0}>
      <ul className="space-y-4">
        {rows?.map((s) => (
          <li key={s.id} className="rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center gap-2"><b className="text-ink">{s.name}</b><span className="text-sm text-muted">{s.country} · {s.trip} · {when(s.created_at)}</span><Stars n={s.rating} /></div>
            <p className="mt-2 whitespace-pre-line text-ink-soft">{s.story}</p>
            {s.photos.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{s.photos.map((p) => <li key={p}><a href={storyPhoto(p)} target="_blank" rel="noreferrer"><img src={storyPhoto(p)} alt="" className="h-20 w-28 rounded-lg object-cover" /></a></li>)}</ul>}
            <div className="mt-3 flex flex-wrap gap-2">
              {!s.approved ? <button type="button" onClick={() => act(() => setStoryApproved(s.id, true))} className={btn.ok}><Check className="h-4 w-4" /> Approve and show</button>
                : <button type="button" onClick={() => act(() => setStoryApproved(s.id, false))} className={btn.plain}><EyeOff className="h-4 w-4" /> Hide</button>}
              <button type="button" onClick={() => act(() => deleteStory(s.id), 'Delete this story for good?')} className={btn.danger}><Trash2 className="h-4 w-4" /> Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const field = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-accent-deep';

/** Paste a real review a customer sent you; it goes live on the trip page and the home page. */
function AddReview({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [tourSlug, setTour] = useState(tours[0]?.slug ?? '');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || text.trim().length < 10) return setMsg('Add the customer’s name and at least one sentence of their review.');
    setBusy(true); setMsg('');
    try {
      await addCustomerReview({ tourSlug, name, country, rating, text });
      setName(''); setCountry(''); setText(''); setRating(5); setMsg('Added. It is now live on the trip page and the home page.'); onAdded();
    } catch (err) { setMsg(errorText(err)); } finally { setBusy(false); }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={`${btn.ok} mb-4`}><Plus className="h-4 w-4" /> Add a customer review</button>;
  return (
    <form onSubmit={save} className="mb-5 space-y-3 rounded-xl border border-line bg-canvas p-4">
      <p className="text-sm text-ink-soft">Paste a real review a customer sent you (WhatsApp, email, Facebook, Google). It goes live straight away.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-ink">Trip<select value={tourSlug} onChange={(e) => setTour(e.target.value)} className={field}>{tours.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}</select></label>
        <label className="text-sm font-semibold text-ink">Stars<select value={rating} onChange={(e) => setRating(Number(e.target.value))} className={field}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select></label>
        <label className="text-sm font-semibold text-ink">Customer name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} /></label>
        <label className="text-sm font-semibold text-ink">Country (optional)<input value={country} onChange={(e) => setCountry(e.target.value)} maxLength={60} className={field} /></label>
      </div>
      <label className="block text-sm font-semibold text-ink">Their review<textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000} className={field} /></label>
      {msg && <p className="text-sm font-semibold text-ink-soft">{msg}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={btn.ok}>{busy ? 'Saving…' : 'Add review'}</button>
        <button type="button" onClick={() => setOpen(false)} className={btn.plain}>Close</button>
      </div>
    </form>
  );
}

export function ReviewsPanel({ onChange }: { onChange: () => void }) {
  const [f, setF] = useState<(typeof F)[number]>('waiting');
  const { rows, error, setError, reload } = useList(() => adminReviews(f === 'approved'), [f]);
  const act = useActions(reload, onChange, setError);
  return (
    <Panel title="Reviews" tools={<Filters value={f} options={F} onChange={setF} />} error={error} loading={!rows} empty={false}>
      <AddReview onAdded={() => { setF('approved'); reload(); onChange(); }} />
      {rows?.length === 0 && <p className="text-sm text-muted">No {f} reviews.</p>}
      <ul className="space-y-4">
        {rows?.map((r) => (
          <li key={r.id} className="rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center gap-2"><b className="text-ink">{r.name}</b><span className="text-sm text-muted">{r.country} · on {r.tour_slug ? `tour ${r.tour_slug}` : `stay ${r.stay_slug}`} · {when(r.created_at)}</span><Stars n={r.rating} /></div>
            <p className="mt-2 whitespace-pre-line text-ink-soft">{r.text}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!r.approved ? <button type="button" onClick={() => act(() => setReviewApproved(r.id, true))} className={btn.ok}><Check className="h-4 w-4" /> Approve</button>
                : <button type="button" onClick={() => act(() => setReviewApproved(r.id, false))} className={btn.plain}><EyeOff className="h-4 w-4" /> Hide</button>}
              <button type="button" onClick={() => act(() => deleteReview(r.id), 'Delete this review for good?')} className={btn.danger}><Trash2 className="h-4 w-4" /> Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

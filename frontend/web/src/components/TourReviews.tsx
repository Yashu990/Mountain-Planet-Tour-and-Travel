import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTourReviews, submitTourReview, reviewsEnabled } from '../lib/reviews';
import { errorText } from '../lib/supabase';

function Stars({ n, className = 'h-4 w-4' }: { n: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`${className} ${i <= Math.round(n) ? 'fill-star text-star' : 'text-line'}`} aria-hidden />)}
    </span>
  );
}

const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** Reviews of one package: approved reviews, the real average, and a form for logged-in travellers. */
export default function TourReviews({ slug, title, className = '' }: { slug: string; title: string; className?: string }) {
  const { user } = useAuth();
  const { reviews, loading, average } = useTourReviews(slug);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const start = () => { setName(user?.name ?? ''); setCountry(user?.country ?? ''); setOpen(true); };

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (name.trim().length < 1) return setError('Please add your name.');
    if (text.trim().length < 10) return setError('Please write at least a sentence about your trip.');
    setBusy(true); setError('');
    try {
      await submitTourReview(slug, user.id, { name, country, rating, text });
      setSent(true); setOpen(false); setText('');
    } catch (err) {
      setError(errorText(err, 'Your review could not be sent. Please try again.'));
    } finally { setBusy(false); }
  }

  const input = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-accent-deep';

  return (
    <section id="reviews" aria-labelledby="rv-title" className={className}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="rv-title" className="text-lg font-bold text-ink">Traveller reviews</h2>
          {reviews.length > 0 ? (
            <p className="mt-1 flex items-center gap-2 text-sm text-muted"><Stars n={average} /> <b className="text-ink">{average.toFixed(1)}</b> from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>
          ) : (
            <p className="mt-1 text-sm text-muted">{loading ? 'Loading reviews…' : `No reviews for the ${title} yet. Travelled with us? Be the first.`}</p>
          )}
        </div>
        {reviewsEnabled && !open && !sent && (
          user
            ? <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-xl bg-forest-deep px-4 py-2.5 text-sm font-bold text-white hover:bg-forest"><MessageSquarePlus className="h-4 w-4" /> Write a review</button>
            : <Link to={`/login?next=${encodeURIComponent(`/tour/${slug}#reviews`)}`} className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-forest-deep ring-1 ring-forest/40 hover:bg-canvas"><MessageSquarePlus className="h-4 w-4" /> Log in to write a review</Link>
        )}
      </div>

      {sent && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-sage p-3 text-sm text-ink-soft"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> Thank you! Your review was sent. It will appear here once our team has checked it.</p>
      )}

      {open && user && (
        <form onSubmit={send} className="mt-4 space-y-3 rounded-2xl bg-canvas p-4 ring-1 ring-line">
          <fieldset>
            <legend className="text-sm font-semibold text-ink">Your rating</legend>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i} star${i > 1 ? 's' : ''}`} aria-pressed={rating === i} className="rounded p-0.5">
                  <Star className={`h-7 w-7 ${i <= rating ? 'fill-star text-star' : 'text-line'}`} />
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">Name shown<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${input} mt-1`} /></label>
            <label className="block text-sm font-semibold text-ink">Country <span className="font-normal text-muted">(optional)</span><input value={country} onChange={(e) => setCountry(e.target.value)} maxLength={60} className={`${input} mt-1`} /></label>
          </div>
          <label className="block text-sm font-semibold text-ink">Your experience<textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000} placeholder="How was the trip, the guide, the hotels?" className={`${input} mt-1 resize-y`} /></label>
          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="rounded-xl bg-forest-deep px-5 py-2.5 text-sm font-bold text-white hover:bg-forest disabled:opacity-60">{busy ? 'Sending…' : 'Send review'}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-white">Cancel</button>
          </div>
          <p className="text-xs text-muted">Reviews are checked by our team before they appear.</p>
        </form>
      )}

      {reviews.length > 0 && (
        <ul className="mt-5 space-y-4">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-2xl p-4 ring-1 ring-line">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-ink">{r.name}{r.country && <span className="font-normal text-muted"> · {r.country}</span>}</p>
                <Stars n={r.rating} />
              </div>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{r.text}</p>
              <p className="mt-2 text-xs text-muted">{when(r.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

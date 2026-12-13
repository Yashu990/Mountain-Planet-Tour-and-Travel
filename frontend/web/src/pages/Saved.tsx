import { Link } from 'react-router-dom';
import { Heart, Sparkles } from 'lucide-react';
import { tours } from '../data/tours';
import { PageBand, TourCard } from '../components/portal';
import { useStore } from '../lib/store';
import { wrap } from '../lib/portal';

export default function Saved() {
  const { saved, askAgent } = useStore();
  const items = saved.map((s) => tours.find((t) => t.slug === s)).filter(Boolean) as typeof tours;
  const totalDays = items.reduce((a, t) => a + t.days, 0);

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <PageBand
        title="Saved trips"
        sub={<>{items.length} saved {items.length === 1 ? 'trip' : 'trips'}{items.length > 0 && <> · {totalDays} days in total</>}</>}
        crumbs={[{ label: 'Saved trips' }]}
      >
        {items.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={`/plan?tour=${items.map((t) => t.slug).join(',')}`} className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-accent-deep transition hover:bg-sky">Request a quote for these</Link>
            <button onClick={() => askAgent(`Compare and recommend: ${items.map((t) => t.title).join(', ')}`)} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/30 transition hover:bg-white/20">
              <Sparkles className="h-4 w-4" /> Compare with our assistant
            </button>
          </div>
        )}
      </PageBand>

      <div className={`${wrap} mt-6`}>
        {items.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl bg-white p-10 text-center shadow-card ring-1 ring-line">
            <Heart className="mx-auto h-10 w-10 text-forest" />
            <h2 className="mt-4 text-xl font-bold">No saved trips yet</h2>
            <p className="mt-2 text-muted">Tap <b className="text-ink">Save</b> on any package to keep it here, then ask us for one quote for all of them.</p>
            <Link to="/explore" className="mt-6 inline-block rounded-xl bg-forest-deep px-6 py-3 font-bold text-white hover:bg-forest">Browse holidays</Link>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((t) => <li key={t.slug} className="flex"><TourCard t={t} className="w-full" /></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

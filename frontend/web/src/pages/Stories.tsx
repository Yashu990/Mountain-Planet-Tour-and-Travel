import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, Plus } from 'lucide-react';
import { useStories, type Story } from '../lib/stories';
import { ShareStoryModal, StoryCard, StoryLightbox, StoryMasonry } from '../components/Stories';

export default function Stories() {
  const { stories, loading } = useStories();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<Story | null>(null);
  const [filter, setFilter] = useState('All');
  const sharing = params.get('share') === '1';

  useEffect(() => {
    document.title = 'Traveller Stories · Mountain Planet Nepal';
  }, []);

  const setSharing = (v: boolean) => {
    const next = new URLSearchParams(params);
    if (v) next.set('share', '1');
    else next.delete('share');
    setParams(next, { replace: true });
  };

  const trips = useMemo(() => ['All', ...Array.from(new Set(stories.map((s) => s.trip).filter(Boolean)))], [stories]);
  const shown = filter === 'All' ? stories : stories.filter((s) => s.trip === filter);
  const photoCount = stories.reduce((n, s) => n + s.photos.length, 0);

  return (
    <div>
      {/* header */}
      <section className="px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 overflow-hidden rounded-[32px] bg-cream px-6 py-14 sm:rounded-[44px] sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <p className="eyebrow">Traveller stories</p>
            <h1 className="mt-5 max-w-2xl font-display text-5xl font-medium leading-[1.04] tracking-tight text-ink sm:text-7xl">
              Come as a traveller, <span className="italic text-forest-deep">leave as family</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink-soft">Real moments and photos from people who walked these trails with us. Been on a trip with Mountain Planet? Add yours to the wall.</p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button onClick={() => setSharing(true)} className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-7 py-4 font-semibold text-white shadow-[0_14px_30px_-14px_rgba(46,110,75,.65)] transition hover:-translate-y-0.5 hover:bg-forest">
                <Plus className="h-5 w-5" /> Share your story
              </button>
              {!loading && (
                <span className="text-sm text-muted"><b className="text-ink">{stories.length}</b> stories · <b className="text-ink">{photoCount}</b> photos</span>
              )}
            </div>
          </div>
          <div className="hidden grid-cols-3 gap-3 lg:grid" aria-hidden="true">
            {['/img/ebc.jpg', '/img/people.jpg', '/img/annapurna.jpg', '/img/bhaktapur.jpg', '/img/gokyo.jpg', '/img/chitwan.jpg'].map((src, i) => (
              <img key={src} src={src} alt="" className={`h-full w-full rounded-[24px] object-cover shadow-card ${i % 2 ? 'aspect-[3/4] translate-y-6' : 'aspect-[3/4]'}`} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-6">
        {trips.length > 2 && (
          <div className="no-scrollbar -mx-3 mb-6 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-5 sm:px-6">
            {trips.map((t) => (
              <button key={t} onClick={() => setFilter(t)} className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition ${filter === t ? 'bg-forest-deep text-white' : 'bg-white text-ink ring-1 ring-line hover:ring-forest'}`}>
                {t}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <StoryMasonry>
            {[380, 380, 380, 380, 380, 380].map((h, i) => (
              <div key={i} className="animate-pulse rounded-3xl bg-chip" style={{ height: h }} />
            ))}
          </StoryMasonry>
        ) : (
          <StoryMasonry>
            <button onClick={() => setSharing(true)} className="flex min-h-[320px] w-full flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-soft-green bg-canvas px-6 py-14 text-center transition hover:border-forest hover:bg-sage">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-sage text-forest-deep"><Camera className="h-6 w-6" /></span>
              <b className="font-display text-2xl font-semibold">Add your story</b>
              <span className="max-w-xs text-sm text-muted">Share the views, the people and the moments from your trip with Mountain Planet.</span>
              <span className="mt-2 rounded-full bg-forest-deep px-5 py-2.5 text-sm font-bold text-white">Share your story</span>
            </button>
            {shown.map((s, i) => (
              <StoryCard key={s.id} story={s} index={i} onOpen={() => setOpen(s)} />
            ))}
          </StoryMasonry>
        )}
      </section>

      <StoryLightbox story={open} onClose={() => setOpen(null)} />
      <ShareStoryModal open={sharing} onClose={() => setSharing(false)} />
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X, SearchX, Search, Clock, Mountain, Gauge, Check, BookOpen, ChevronRight } from 'lucide-react';
import { tours, guides, categories, boards, type Tour } from '../data/tours';
import { SaveButton } from '../components/PinCard';
import { PageBand } from '../components/portal';
import { useStore } from '../lib/store';
import { wrap, days } from '../lib/portal';

const SORTS = [
  { id: 'rec', label: 'Recommended' },
  { id: 'short', label: 'Shortest first' },
  { id: 'long', label: 'Longest first' },
];
const LEVELS = ['Any', 'Easy', 'Moderate', 'Challenging', 'Strenuous'];
const DUR = [
  { id: 'any', label: 'Any length', f: () => true },
  { id: 'short', label: '1–5 days', f: (d: number) => d <= 5 },
  { id: 'mid', label: '6–12 days', f: (d: number) => d >= 6 && d <= 12 },
  { id: 'long', label: '13+ days', f: (d: number) => d >= 13 },
];

/** Horizontal result card, travel-portal style: photo | details | price + action. */
function ResultCard({ t }: { t: Tour }) {
  return (
    <article className="group relative grid overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line transition hover:ring-accent/40 sm:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr_200px]">
      <Link to={`/tour/${t.slug}`} className="relative block aspect-[16/10] overflow-hidden sm:aspect-auto sm:min-h-[210px]" tabIndex={-1} aria-hidden>
        <img src={t.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105 sm:absolute sm:inset-0" />
        <span className="absolute left-2.5 top-2.5 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-ink">{t.category}</span>
      </Link>
      <div className="min-w-0 p-4 sm:p-5">
        <h2 className="text-[17px] font-bold leading-snug text-ink">
          <Link to={`/tour/${t.slug}`} className="hover:text-accent-deep">{t.title}</Link>
        </h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {days(t.days)}</span>
          <span className="inline-flex items-center gap-1"><Gauge className="h-3.5 w-3.5" /> {t.difficulty}</span>
          <span className="inline-flex items-center gap-1"><Mountain className="h-3.5 w-3.5" /> {t.maxAlt.toLocaleString()} m</span>
        </p>
        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-soft">{t.summary}</p>
        <ul className="mt-3 hidden flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft sm:flex">
          {t.highlights.slice(0, 3).map((h) => <li key={h} className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5 text-forest" /> {h}</li>)}
        </ul>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-dashed border-line p-4 sm:col-span-2 lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-center lg:border-l lg:border-t-0 lg:text-right">
        <div>
          <span className="block text-xs text-muted">{t.price > 0 ? "From, per person" : "Price"}</span>
          <b className="block text-[22px] font-bold leading-tight text-ink">{t.price > 0 ? `US$${t.price.toLocaleString()}` : 'On request'}</b>
        </div>
        <div className="flex items-center gap-2 lg:mt-3 lg:flex-col lg:items-stretch">
          <Link to={`/tour/${t.slug}`} className="whitespace-nowrap rounded-lg bg-forest-deep px-3.5 py-2.5 text-center text-sm font-bold text-white transition hover:bg-forest">View details</Link>
          <SaveButton slug={t.slug} className="justify-center whitespace-nowrap px-3.5 py-2 text-sm" />
        </div>
      </div>
    </article>
  );
}

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const { askAgent } = useStore();
  const q = (params.get('q') ?? '').toLowerCase().trim();
  const cat = params.get('cat') ?? 'All';
  const board = params.get('board');
  const sort = params.get('sort') ?? 'rec';
  const level = params.get('level') ?? 'Any';
  const dur = params.get('dur') ?? 'any';
  const [text, setText] = useState(params.get('q') ?? '');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const set = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v === null || v === '' || v === 'All' || v === 'Any' || v === 'any' || (k === 'sort' && v === 'rec')) p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };

  const boardObj = boards.find((b) => b.id === board);

  const list = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    let r = tours.filter((t) => {
      if (cat !== 'All' && cat !== 'Guides' && t.category !== cat) return false;
      if (boardObj && !boardObj.match(t)) return false;
      if (level !== 'Any' && t.difficulty !== level) return false;
      if (!(DUR.find((d) => d.id === dur) ?? DUR[0]).f(t.days)) return false;
      if (words.length) {
        const hay = [t.title, t.region, t.category, t.summary, ...t.tags].join(' ').toLowerCase();
        return words.every((w) => hay.includes(w));
      }
      return true;
    });
    if (sort === 'short') r = [...r].sort((a, b) => a.days - b.days);
    if (sort === 'long') r = [...r].sort((a, b) => b.days - a.days);
    return r;
  }, [q, cat, boardObj, level, dur, sort]);

  const guideList = useMemo(() => {
    if (cat !== 'All' && cat !== 'Guides') return [];
    if (board || level !== 'Any' || dur !== 'any') return [];
    return guides.filter((g) => !q || (g.title + g.intro + g.kicker).toLowerCase().includes(q));
  }, [cat, q, board, level, dur]);

  const showTours = cat !== 'Guides';
  const shown = showTours ? list.length : 0;
  const title = q ? `Results for “${params.get('q')}”` : boardObj ? boardObj.title : cat === 'All' ? 'Holiday packages & tours' : cat === 'Guides' ? 'Travel guides' : `${cat} packages`;
  const activeCount = [cat !== 'All', !!boardObj, level !== 'Any', dur !== 'any', !!q].filter(Boolean).length;

  const radio = (on: boolean) => `flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${on ? 'bg-sky font-semibold text-accent-deep' : 'text-ink-soft hover:bg-canvas'}`;
  const filterPanel = (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-[12px] font-bold uppercase tracking-wider text-ink">Trip type</legend>
        <div className="space-y-0.5">
          {categories.map((c) => {
            const n = c.name === 'All' ? tours.length : c.name === 'Guides' ? guides.length : tours.filter((t) => t.category === c.name).length;
            return (
              <button key={c.name} type="button" aria-pressed={cat === c.name} onClick={() => set('cat', c.name)} className={radio(cat === c.name)}>
                <span>{c.name === 'All' ? 'All trips' : c.name}</span><span className="text-xs text-muted">{n}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[12px] font-bold uppercase tracking-wider text-ink">Trip length</legend>
        <div className="space-y-0.5">
          {DUR.map((d) => <button key={d.id} type="button" aria-pressed={dur === d.id} onClick={() => set('dur', d.id)} className={radio(dur === d.id)}>{d.label}</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[12px] font-bold uppercase tracking-wider text-ink">Difficulty</legend>
        <div className="space-y-0.5">
          {LEVELS.map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => set('level', l)} className={radio(level === l)}>{l === 'Any' ? 'Any difficulty' : l}</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[12px] font-bold uppercase tracking-wider text-ink">Collections</legend>
        <div className="space-y-0.5">
          {boards.map((b) => <button key={b.id} type="button" aria-pressed={board === b.id} onClick={() => set('board', board === b.id ? null : b.id)} className={radio(board === b.id)}>{b.title}</button>)}
        </div>
      </fieldset>
    </div>
  );

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <PageBand title={title} sub={`${shown} ${shown === 1 ? 'package' : 'packages'}${guideList.length ? ` · ${guideList.length} travel ${guideList.length === 1 ? 'guide' : 'guides'}` : ''} · tell us your dates and we send an exact quote`} crumbs={[{ label: 'Holidays' }]}>
        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); }}
          className="mt-5 flex max-w-2xl overflow-hidden rounded-xl bg-white shadow-float"
        >
          <label htmlFor="explore-q" className="sr-only">Search packages</label>
          <span className="grid place-items-center pl-4 text-muted"><Search className="h-5 w-5" /></span>
          <input id="explore-q" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search Everest, Pokhara, safari, culture…" className="h-[52px] min-w-0 flex-1 px-3 text-[15px] text-ink outline-none placeholder:text-muted/80" />
          <button type="submit" className="bg-forest-deep px-5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-forest sm:px-7">Search</button>
        </form>
      </PageBand>

      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[260px_1fr]`}>
        {/* filters: sidebar on desktop, collapsible panel on phones */}
        <aside aria-label="Filters" className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-card ring-1 ring-line lg:hidden">
            <button type="button" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen} className="inline-flex items-center gap-2 text-sm font-bold text-ink">
              <SlidersHorizontal className="h-4 w-4" /> Filters{activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent-deep px-1 text-[11px] text-white">{activeCount}</span>}
            </button>
            {activeCount > 0 && <Link to="/explore" onClick={() => setText('')} className="text-sm font-semibold text-accent-deep">Clear all</Link>}
          </div>
          <div className={`mt-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line lg:mt-0 lg:block ${filtersOpen ? 'block' : 'hidden'}`}>
            <div className="mb-4 hidden items-center justify-between lg:flex">
              <b className="text-[15px] text-ink">Filters</b>
              {activeCount > 0 && <Link to="/explore" onClick={() => setText('')} className="text-sm font-semibold text-accent-deep">Clear all</Link>}
            </div>
            {filterPanel}
          </div>
        </aside>

        <div className="min-w-0">
          {/* sort bar + active filter chips */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-card ring-1 ring-line">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">{shown} {shown === 1 ? 'result' : 'results'}</span>
              {boardObj && <button onClick={() => set('board', null)} className="inline-flex items-center gap-1 rounded-full bg-sky px-3 py-1 text-xs font-semibold text-accent-deep">{boardObj.title} <X className="h-3 w-3" /></button>}
              {q && <button onClick={() => { set('q', null); setText(''); }} className="inline-flex items-center gap-1 rounded-full bg-sky px-3 py-1 text-xs font-semibold text-accent-deep">“{params.get('q')}” <X className="h-3 w-3" /></button>}
            </div>
            <div role="radiogroup" aria-label="Sort by" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
              {SORTS.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={sort === s.id} onClick={() => set('sort', s.id)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${sort === s.id ? 'bg-accent-deep text-white' : 'text-ink-soft hover:bg-canvas'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {shown + guideList.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-white px-6 py-16 text-center shadow-card ring-1 ring-line">
              <SearchX className="mx-auto h-12 w-12 text-muted" />
              <h2 className="mt-4 text-xl font-bold">No packages match these filters</h2>
              <p className="mt-2 text-muted">Try a different filter, or let our trip assistant suggest something close.</p>
              <div className="mt-6 flex justify-center gap-3">
                <Link to="/explore" onClick={() => setText('')} className="rounded-lg bg-canvas px-5 py-3 text-sm font-bold ring-1 ring-line">Clear filters</Link>
                <button onClick={() => askAgent(q ? `Recommend a trip for: ${q}` : 'Plan my trip')} className="rounded-lg bg-forest-deep px-5 py-3 text-sm font-bold text-white">Ask our assistant</button>
              </div>
            </div>
          ) : (
            <>
              {showTours && <div className="mt-4 space-y-4">{list.map((t) => <ResultCard key={t.slug} t={t} />)}</div>}
              {guideList.length > 0 && (
                <section aria-labelledby="guides-title" className="mt-8">
                  <h2 id="guides-title" className="mb-3 text-lg font-bold text-ink">Travel guides</h2>
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {guideList.map((g) => (
                      <li key={g.slug}>
                        <Link to={`/guide/${g.slug}`} className="group flex items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-line transition hover:shadow-card hover:ring-accent/40">
                          <img src={g.img} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                          <span className="min-w-0 flex-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-forest-deep"><BookOpen className="h-3 w-3" /> {g.kicker} · {g.minutes} min read</span>
                            <b className="mt-0.5 block text-sm leading-snug text-ink group-hover:text-accent-deep">{g.title}</b>
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

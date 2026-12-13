import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Loader2, LayoutDashboard, Store, Building2, Ticket, Inbox, Camera, Star, ShieldAlert } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { adminCounts, type Counts } from '../lib/admin';
import { errorText } from '../lib/supabase';
import { PageBand } from '../components/portal';
import ExitBar from '../components/ExitBar';
import { wrap } from '../lib/portal';
import { PartnersPanel, ListingsPanel } from '../components/admin/PartnerReview';
import { BookingsPanel, EnquiriesPanel } from '../components/admin/Bookings';
import { StoriesPanel, ReviewsPanel } from '../components/admin/Moderation';

type Tab = 'overview' | 'partners' | 'listings' | 'bookings' | 'enquiries' | 'stories' | 'reviews';
const TABS: { id: Tab; label: string; I: typeof Inbox; count?: keyof Counts }[] = [
  { id: 'overview', label: 'Overview', I: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', I: Ticket, count: 'bookings' },
  { id: 'enquiries', label: 'Trip requests', I: Inbox, count: 'enquiries' },
  { id: 'partners', label: 'Partners', I: Store, count: 'partners' },
  { id: 'listings', label: 'Listings', I: Building2, count: 'listings' },
  { id: 'stories', label: 'Stories', I: Camera, count: 'stories' },
  { id: 'reviews', label: 'Reviews', I: Star, count: 'reviews' },
];

/** Staff panel: only for profiles with role = 'admin'. The database enforces this too. */
export default function AdminPage() {
  const { enabled, user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'overview') as Tab;
  const setTab = (t: Tab) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true });
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  useEffect(() => { document.title = 'Staff panel · Mountain Planet Nepal'; }, []);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    adminCounts().then((c) => alive && setCounts(c)).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [isAdmin, tick, tab]);

  if (!enabled) return <Navigate to="/" replace />;
  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-[#1A5FA8]" /></div>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (!isAdmin) {
    return (
      <div className={`${wrap} py-20`}>
        <div className="mx-auto flex max-w-lg items-start gap-4 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
          <ShieldAlert className="h-7 w-7 shrink-0 text-red-700" />
          <div><h1 className="text-lg font-bold text-ink">Staff only</h1><p className="mt-1 text-ink-soft">This page is for the Mountain Planet team. <Link to="/account" className="font-semibold text-[#1A5FA8] underline">Go to my account</Link></p></div>
        </div>
      </div>
    );
  }

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <ExitBar label="Staff panel" account />
      <PageBand title="Staff panel" sub={`Signed in as ${user.name || user.email}`} crumbs={[{ label: 'Staff panel' }]} />
      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[220px_1fr]`}>
        <nav aria-label="Staff sections" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {TABS.map(({ id, label, I, count }) => {
            const n = count && counts ? counts[count] : 0;
            return (
              <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-left text-[15px] font-semibold transition ${tab === id ? 'bg-white text-[#1A5FA8] shadow-card ring-1 ring-line' : 'text-ink-soft hover:bg-white/70'}`}>
                <I className="h-[18px] w-[18px]" /> {label}
                {n > 0 && <span className="ml-auto rounded-full bg-[#EE6A12] px-2 py-0.5 text-[11px] font-bold text-white">{n}</span>}
              </button>
            );
          })}
        </nav>
        <div className="min-w-0">
          {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
          {tab === 'overview' && <Overview counts={counts} go={setTab} />}
          {tab === 'bookings' && <BookingsPanel onChange={refresh} />}
          {tab === 'enquiries' && <EnquiriesPanel onChange={refresh} />}
          {tab === 'partners' && <PartnersPanel onChange={refresh} />}
          {tab === 'listings' && <ListingsPanel onChange={refresh} />}
          {tab === 'stories' && <StoriesPanel onChange={refresh} />}
          {tab === 'reviews' && <ReviewsPanel onChange={refresh} />}
        </div>
      </div>
    </div>
  );
}

function Overview({ counts, go }: { counts: Counts | null; go: (t: Tab) => void }) {
  const cards: { t: Tab; k: keyof Counts; label: string; sub: string }[] = [
    { t: 'bookings', k: 'bookings', label: 'New booking requests', sub: 'Send a price or confirm' },
    { t: 'enquiries', k: 'enquiries', label: 'New trip requests', sub: 'Reply and mark as replied' },
    { t: 'partners', k: 'partners', label: 'Partner applications', sub: 'Check documents and approve' },
    { t: 'listings', k: 'listings', label: 'Listings to check', sub: 'Approve to make them live' },
    { t: 'stories', k: 'stories', label: 'Stories waiting', sub: 'Approve to show on the site' },
    { t: 'reviews', k: 'reviews', label: 'Reviews waiting', sub: 'Approve or remove' },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((c) => (
        <li key={c.t}>
          <button type="button" onClick={() => go(c.t)} className="flex h-full w-full flex-col rounded-2xl bg-white p-5 text-left shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-[#2A86D6]/50">
            <span className="text-[34px] font-bold leading-none text-ink">{counts ? counts[c.k] : <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />}</span>
            <b className="mt-2 text-ink">{c.label}</b>
            <span className="text-sm text-muted">{c.sub}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

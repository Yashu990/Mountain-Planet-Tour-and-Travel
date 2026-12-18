import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Hotel, House, Car, Mountain, Clock, ShieldAlert, CheckCircle2, Percent, CalendarCheck2, TrendingUp, RotateCcw, ChevronRight } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { myPartner, startApplication, requiredDocs, type Partner, type PartnerKind } from '../lib/partner';
import { errorText } from '../lib/supabase';
import { PageBand } from '../components/portal';
import ExitBar from '../components/ExitBar';
import { wrap } from '../lib/portal';
import PartnerApplication from '../components/partner/PartnerApplication';
import PartnerDashboard from '../components/partner/PartnerDashboard';
import { Journey, Checklist, PartnerFaq, Progress } from '../components/partner/PartnerGuide';
import CancelApplication from '../components/partner/CancelApplication';

/** Partner portal: apply → review → manage listing, rooms, calendar and booking requests. */
export default function PartnerPage() {
  const { enabled, user, loading } = useAuth();
  const [partner, setPartner] = useState<Partner | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const starting = params.get('start') === '1';
  /** Back to the "Partner with us" page (used by Cancel and after an application is cancelled). */
  const toLanding = useCallback(() => navigate('/partner', { replace: true }), [navigate]);
  useEffect(() => { document.title = 'Partner portal · Mountain Planet Nepal'; }, []);

  const reload = useCallback(async () => {
    try { setPartner(await myPartner()); } catch (e) { setError(errorText(e)); setPartner(null); }
  }, []);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    myPartner().then((p) => alive && setPartner(p)).catch((e) => { if (alive) { setError(errorText(e)); setPartner(null); } });
    return () => { alive = false; };
  }, [user]);

  if (!enabled) return <Navigate to="/" replace />;
  if (loading || (user && partner === undefined)) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-[#1A5FA8]" /></div>;
  if (!user) return <Landing />;
  // One account = one area: admins use the admin dashboard; traveller accounts with bookings need a separate partner account.
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (!partner && (user.bookings ?? 0) > 0) return <WrongAccount />;
  if (!partner && !starting) return <Landing loggedIn />;

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <ExitBar label="Partner portal" account />
      {partner?.status !== 'approved' && <PageBand title={partner ? partner.business_name : 'Start your partner application'} sub={partner ? statusLine(partner) : 'Step 2 of 6: tell us about your business. You can save and finish later.'} crumbs={[{ label: 'Partner portal' }]} />}
      <div className={`${wrap} mt-6`}>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
        {!partner && <><Progress at={1} /><StartForm onStarted={async () => { await reload(); toLanding(); }} onCancel={toLanding} /></>}
        {partner && (partner.status === 'draft' || partner.status === 'rejected') && <><Progress at={1} /><PartnerApplication partner={partner} onChange={reload} onCancelled={async () => { await reload(); toLanding(); }} /></>}
        {partner?.status === 'submitted' && <Progress at={2} />}
        {partner?.status === 'submitted' && <Notice icon={Clock} tone="blue" title="Your application is being reviewed" text="Thank you! Our team checks your details and documents, usually within 2 working days. You will see the result here and in the Mountain Planet app." />}
        {partner?.status === 'submitted' && <div className="mt-4 max-w-xl"><CancelApplication partner={partner} onDone={async () => { await reload(); toLanding(); }} full={false} /></div>}
        {partner?.status === 'suspended' && <Notice icon={ShieldAlert} tone="red" title="Your partner account is paused" text={partner.review_note || 'Please contact our team to find out more.'} />}
        {partner?.status === 'approved' && <PartnerDashboard partner={partner} />}
      </div>
    </div>
  );
}

const statusLine = (p: Partner) => ({
  draft: 'Application in progress: finish the steps below and send it to us.',
  rejected: 'Your application needs a few changes before we can approve it.',
  submitted: 'Application sent: our team is reviewing it.',
  approved: `Approved partner · ${p.commission_pct}% commission`,
  suspended: 'Partner account paused.',
}[p.status]);

function Notice({ icon: I, tone, title, text }: { icon: typeof Clock; tone: 'blue' | 'red'; title: string; text: string }) {
  return (
    <div className={`flex items-start gap-4 rounded-2xl p-6 ring-1 ${tone === 'blue' ? 'bg-white ring-line' : 'bg-red-50 ring-red-200'}`}>
      <I className={`mt-0.5 h-7 w-7 shrink-0 ${tone === 'blue' ? 'text-[#1A5FA8]' : 'text-red-700'}`} />
      <div><h2 className="text-lg font-bold text-ink">{title}</h2><p className="mt-1 text-ink-soft">{text}</p></div>
    </div>
  );
}

/* ---------------------------------------------------------------- Partner with us page (journey) */

const START = encodeURIComponent('/partner?start=1');

function Landing({ loggedIn = false }: { loggedIn?: boolean }) {
  const perks = [
    { I: TrendingUp, h: 'More bookings', p: 'Travellers find and book your rooms on our website and in the Mountain Planet app.' },
    { I: CalendarCheck2, h: 'You stay in control', p: 'Set prices, close dates and accept or decline every request within 2 hours.' },
    { I: Percent, h: 'Simple commission', p: '10% only on confirmed bookings. Free to join, no monthly fee.' },
  ];
  const cta = (
    <div className="flex flex-wrap gap-2">
      <Link to={loggedIn ? '/partner?start=1' : `/register?next=${START}`} className="rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-5 py-3 font-bold text-white">Start my application</Link>
      {!loggedIn && <Link to={`/login?next=${START}`} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40"><RotateCcw className="h-4 w-4" /> Resume my application</Link>}
    </div>
  );
  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <section className="relative isolate overflow-hidden bg-[#0B2F66] text-white">
        <img src="/img/partner/hero.webp" alt="" width={1603} height={608} fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_center]" />
        {/* keeps the text readable over the photo: solid on phones, fading to the right on wider screens */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#0B2F66]/75 md:bg-transparent md:bg-gradient-to-r md:from-[#0B2F66] md:via-[#0B2F66]/70 md:to-transparent" />
        <div className={`${wrap} flex min-h-[340px] flex-col justify-center py-10 sm:min-h-[400px]`}>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-white/80">
            <Link to="/" className="hover:text-white">Home</Link><ChevronRight className="h-3.5 w-3.5" /><span aria-current="page" className="font-semibold text-white">Partner with us</span>
          </nav>
          <h1 className="mt-3 max-w-xl text-[30px] font-bold leading-tight tracking-tight sm:text-[42px]">Partner with Mountain Planet</h1>
          <p className="mt-2 max-w-lg text-[16px] text-white/90">List your hotel, lodge or homestay, or join as a transport or trekking partner. Free to join.</p>
          <div className="mt-6">{cta}</div>
        </div>
      </section>
      <div className={`${wrap} mt-8 space-y-6`}>
        <ul className="grid gap-4 sm:grid-cols-3">
          {perks.map(({ I, h, p }) => (
            <li key={h} className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
              <I className="h-8 w-8 text-[#2A86D6]" />
              <h2 className="mt-3 text-lg font-bold text-ink">{h}</h2>
              <p className="mt-1 text-ink-soft">{p}</p>
            </li>
          ))}
        </ul>
        <Journey />
        <Checklist />
        <PartnerFaq />
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink"><b>Ready to start?</b> {loggedIn ? 'Fill in your application. It takes about 10 minutes, and you can save and finish later.' : 'Create a free account, then fill in your application. It takes about 10 minutes. Already started? Click Resume my application and log in: everything you entered is kept.'}</p>
          {cta}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- logged in, no application yet */

const KINDS: { id: PartnerKind; label: string; sub: string; I: typeof Hotel }[] = [
  { id: 'hotel', label: 'Hotel or lodge', sub: 'Rooms with a tourism licence or company registration', I: Hotel },
  { id: 'homestay', label: 'Homestay', sub: 'A family home with homestay registration', I: House },
  { id: 'cab', label: 'Car / transport', sub: 'Vehicles with drivers', I: Car },
  { id: 'trek', label: 'Trekking team', sub: 'Guides and porters', I: Mountain },
];

function StartForm({ onStarted, onCancel }: { onStarted: () => void; onCancel: () => void }) {
  const { user } = useAuth();
  // keep the first step on this device too, in case the connection drops before the application is created
  const [kind, setKind] = useState<PartnerKind>(() => (localStorage.getItem('mp-partner-start-kind') as PartnerKind) || 'hotel');
  const [name, setName] = useState(() => localStorage.getItem('mp-partner-start-name') ?? '');
  useEffect(() => { try { localStorage.setItem('mp-partner-start-kind', kind); localStorage.setItem('mp-partner-start-name', name); } catch { /* ignore */ } }, [kind, name]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) { setError('Please enter your business name.'); return; }
    setBusy(true);
    try { await startApplication(kind, name, { email: user?.email, phone: user?.phone, owner: user?.name }); localStorage.removeItem('mp-partner-start-kind'); localStorage.removeItem('mp-partner-start-name'); onStarted(); } catch (x) { setError(errorText(x)); setBusy(false); }
  };
  const docs = requiredDocs(kind);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
    <form onSubmit={start} className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
      <h2 className="text-xl font-bold text-ink">What kind of business do you have?</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {KINDS.map(({ id, label, sub, I }) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${kind === id ? 'border-[#2A86D6] bg-[#EEF6FD]' : 'border-line hover:border-[#2A86D6]/50'}`}>
            <I className={`h-6 w-6 shrink-0 ${kind === id ? 'text-[#1A5FA8]' : 'text-muted'}`} />
            <span><b className="block text-ink">{label}</b><span className="text-[13px] text-muted">{sub}</span></span>
            {kind === id && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-[#1A5FA8]" />}
          </button>
        ))}
      </div>
      <label className="mt-5 block max-w-md text-sm font-semibold text-ink">Business name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. Annapurna View Lodge" className="mt-1.5 h-12 w-full rounded-xl border border-line px-4 text-[15px] outline-none focus:border-[#2A86D6] focus:ring-4 focus:ring-[#2A86D6]/15" />
      </label>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="mt-5 rounded-xl bg-[#1A5FA8] px-6 py-3 font-bold text-white hover:bg-[#164f8d] disabled:opacity-60">{busy ? 'Starting…' : 'Start my application'}</button>
      <button type="button" onClick={onCancel} disabled={busy} className="ml-2 mt-5 rounded-xl px-6 py-3 font-semibold text-ink ring-1 ring-line hover:bg-[#F5F8FB]">Cancel</button>
    </form>
    <aside className="h-fit rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
      <h2 className="font-bold text-ink">What you will need</h2>
      <p className="mt-1 text-sm text-muted">For a {KINDS.find((k) => k.id === kind)?.label.toLowerCase()}. Not ready? Start now and save to finish later.</p>
      <ul className="mt-3 space-y-2 text-sm text-ink">
        {[...docs.map((d) => d.label), 'Phone number, city and address', 'PAN / VAT number', 'Bank account for your payments'].map((t) => (
          <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{t}</li>
        ))}
      </ul>
    </aside>
    </div>
  );
}

/** Signed in with a traveller account that already has bookings: partners need their own business account. */
function WrongAccount() {
  const { logout } = useAuth();
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <div className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
        <h1 className="text-xl font-bold text-ink">This is a traveller account</h1>
        <p className="mt-2 text-ink-soft">You have bookings on this account, so it stays a customer account. To list a hotel or homestay, please create a separate partner account with your business email.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={async () => { await logout(); window.location.href = '/register?next=/partner'; }} className="rounded-lg bg-[#1A5FA8] px-4 py-2.5 text-sm font-bold text-white">Log out and create a partner account</button>
          <Link to="/account" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-line">Back to my account</Link>
        </div>
      </div>
    </div>
  );
}

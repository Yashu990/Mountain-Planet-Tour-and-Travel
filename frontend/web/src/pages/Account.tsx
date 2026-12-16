import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { LogOut, User as UserIcon, Heart, ClipboardList, KeyRound, Trash2, Loader2, CheckCircle2, CalendarDays, MapPin, Users, CreditCard, XCircle, Hotel, ShieldCheck } from 'lucide-react';
import { useAuth, AuthError, type User } from '../lib/auth';
import { useStore } from '../lib/store';
import { tours } from '../data/tours';
import { TourCard } from '../components/portal';
import { wrap } from '../lib/portal';
import { myBookings, myEnquiries, acceptBooking, cancelBooking, startPayment, type Booking, type MyEnquiry } from '../lib/backend';
import { errorText } from '../lib/supabase';

const input = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none focus:border-[#2A86D6] focus:ring-4 focus:ring-[#2A86D6]/15';
const card = 'rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6';
const msg = (e: unknown) => (e instanceof AuthError ? e.message : errorText(e));
const date = (d: string) => new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

type Tab = 'trips' | 'bookings' | 'enquiries' | 'profile' | 'security';

export default function Account() {
  const { enabled, user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initial = (params.get('tab') as Tab) || 'trips';
  const [tab, setTab] = useState<Tab>(['trips', 'bookings', 'enquiries', 'profile', 'security'].includes(initial) ? initial : 'trips');
  useEffect(() => { document.title = 'My account · Mountain Planet Nepal'; }, []);

  if (!enabled) return <Navigate to="/" replace />;
  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-[#1A5FA8]" /></div>;
  if (!user) return <Navigate to="/login?next=/account" replace />;
  // Partner accounts don't have a customer account area: send them to their portal.
  if (user.isPartner && user.role !== 'admin') return <Navigate to="/partner" replace />;

  const tabs: { id: Tab; label: string; Icon: typeof Heart }[] = [
    { id: 'trips', label: 'Saved trips', Icon: Heart },
    { id: 'bookings', label: 'My bookings', Icon: Hotel },
    { id: 'enquiries', label: 'My trip requests', Icon: ClipboardList },
    { id: 'profile', label: 'Profile', Icon: UserIcon },
    { id: 'security', label: 'Password & account', Icon: KeyRound },
  ];

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <section className="bg-gradient-to-r from-[#1A5FA8] via-[#2A7FCC] to-[#45AFE6] text-white">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-7`}>
          <div className="flex items-center gap-4">
            {user.avatarUrl
              ? <img src={user.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-white/40" />
              : <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20 text-[22px] font-bold" aria-hidden>{user.name.trim()[0]?.toUpperCase()}</span>}
            <div>
              <h1 className="text-[24px] font-bold leading-tight">Hello, {user.name.split(' ')[0]}</h1>
              <p className="text-[14px] text-white/85">{user.email}</p>
            </div>
          </div>
          <button type="button" onClick={async () => { await logout(); navigate('/', { replace: true }); }} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </section>

      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[230px_1fr]`}>
        <nav aria-label="Account sections" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-left text-[15px] font-semibold transition ${tab === id ? 'bg-white text-[#1A5FA8] shadow-card ring-1 ring-line' : 'text-ink-soft hover:bg-white/70'}`}>
              <Icon className="h-[18px] w-[18px]" /> {label}
            </button>
          ))}
          <Link to="/partner" className="flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-left text-[15px] font-semibold text-ink-soft hover:bg-white/70 lg:mt-2 lg:border-t lg:border-line lg:pt-4">
            <Hotel className="h-[18px] w-[18px]" /> Partner portal
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin" className="flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-left text-[15px] font-semibold text-ink-soft hover:bg-white/70">
              <ShieldCheck className="h-[18px] w-[18px]" /> Staff panel
            </Link>
          )}
        </nav>
        <div className="min-w-0">
          {params.get('status') && <PaymentResult status={params.get('status')!} />}
          {tab === 'trips' && <SavedTrips />}
          {tab === 'bookings' && <MyBookings />}
          {tab === 'enquiries' && <MyRequests />}
          {tab === 'profile' && <Profile user={user} />}
          {tab === 'security' && <Security />}
        </div>
      </div>
    </div>
  );
}

function PaymentResult({ status }: { status: string }) {
  const ok = status === 'paid';
  return (
    <p role="status" className={`mb-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${ok ? 'bg-sage text-forest-deep' : 'bg-red-50 text-red-800'}`}>
      {ok ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
      {ok ? 'Payment received. Thank you! Your booking is now paid.' : status === 'cancelled' ? 'Payment was cancelled. You can try again any time.' : 'The payment did not go through. You have not been charged; please try again.'}
    </p>
  );
}

/* ---------------------------------------------------------------- saved trips */

function SavedTrips() {
  const { saved } = useStore();
  const items = saved.map((s) => tours.find((t) => t.slug === s)).filter(Boolean) as typeof tours;
  return (
    <section aria-labelledby="saved-title">
      <h2 id="saved-title" className="mb-1 text-[20px] font-bold text-ink">Saved trips ({items.length})</h2>
      <p className="mb-4 text-sm text-muted">Synced with the Mountain Planet app.</p>
      {items.length === 0 ? (
        <div className={`${card} text-center`}>
          <Heart className="mx-auto h-9 w-9 text-forest" />
          <p className="mt-3 text-ink-soft">Tap <b className="text-ink">Save</b> on any package and it appears here, on the website and in the app.</p>
          <Link to="/explore" className="mt-4 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Browse holidays</Link>
        </div>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((t) => <li key={t.slug} className="flex"><TourCard t={t} className="w-full" /></li>)}</ul>
          <Link to={`/plan?tour=${items.map((t) => t.slug).join(',')}`} className="mt-5 inline-block rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-5 py-3 font-bold text-white">Get one quote for all saved trips</Link>
        </>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- bookings */

const KIND: Record<string, string> = { hotel: 'Hotel', homestay: 'Homestay', cab: 'Car / transfer', flight: 'Flight', ticket: 'Activity' };
const STATUS: Record<Booking['status'], { label: string; cls: string; help: string }> = {
  requested: { label: 'Requested', cls: 'bg-[#FFF1E6] text-[#C2410C]', help: 'We are checking availability and will send you a price.' },
  quoted: { label: 'Price sent', cls: 'bg-lavender text-lavender-deep', help: 'Check the price below and accept it to continue.' },
  accepted: { label: 'Awaiting payment', cls: 'bg-sky text-[#1A5FA8]', help: 'You accepted the price. Pay to confirm your booking.' },
  paid: { label: 'Paid', cls: 'bg-sage text-forest-deep', help: 'Payment received. We will confirm shortly.' },
  confirmed: { label: 'Confirmed', cls: 'bg-sage text-forest-deep', help: 'All set. We look forward to hosting you.' },
  cancelled: { label: 'Cancelled', cls: 'bg-canvas text-muted', help: '' },
  completed: { label: 'Completed', cls: 'bg-canvas text-muted', help: 'We hope you had a wonderful trip.' },
};

function MyBookings() {
  const [items, setItems] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const load = () => myBookings().then(setItems).catch((e) => setError(errorText(e)));
  useEffect(() => { void load(); }, []);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id); setError('');
    try { await fn(); await load(); } catch (e) { setError(errorText(e)); } finally { setBusy(''); }
  };
  const pay = async (id: string, provider: 'khalti' | 'stripe') => {
    setBusy(id); setError('');
    try { window.location.href = await startPayment(id, provider); } catch (e) { setError(errorText(e, 'Online payment is not available yet. Please contact us to pay.')); setBusy(''); }
  };

  return (
    <section aria-labelledby="bk-title">
      <h2 id="bk-title" className="mb-1 text-[20px] font-bold text-ink">My bookings</h2>
      <p className="mb-4 text-sm text-muted">Hotels, homestays, cars and flights you requested, on the website or in the app.</p>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      {!items && !error && <div className="shimmer h-28 rounded-2xl" />}
      {items && items.length === 0 && (
        <div className={`${card} text-center`}>
          <Hotel className="mx-auto h-9 w-9 text-[#1A5FA8]" />
          <p className="mt-3 text-ink-soft">No bookings yet. Book a stay or send a hotel, car or flight request while logged in and it appears here.</p>
          <Link to="/stays" className="mt-4 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Find a stay</Link>
        </div>
      )}
      {items && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((b) => {
            const st = STATUS[b.status] ?? STATUS.requested;
            const title = (b.details?.stay as string) || `${KIND[b.kind] ?? 'Booking'}${b.location ? ` · ${b.location}` : ''}${b.destination ? ` → ${b.destination}` : ''}`;
            const room = b.details?.room as string | undefined;
            return (
              <li key={b.id} className={card}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold uppercase tracking-wider text-muted">{KIND[b.kind] ?? b.kind} · {b.reference}</p>
                    <b className="mt-0.5 block text-[17px] text-ink">{title}</b>
                    {room && <p className="text-[14px] text-ink-soft">{room}</p>}
                    <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-muted">
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" /> {date(b.start_date)}{b.end_date ? ` – ${date(b.end_date)}` : ''}</span>
                      <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" /> {b.guests} {b.guests === 1 ? 'guest' : 'guests'}</span>
                      {b.location && !b.details?.stay && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {b.location}</span>}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[12.5px] font-bold ${st.cls}`}>{st.label}</span>
                </div>
                {st.help && <p className="mt-3 text-[14px] text-ink-soft">{b.partner_status === 'declined' ? 'The property could not accept this request.' : st.help}</p>}
                {(b.quote_usd != null || b.total_npr != null) && (
                  <p className="mt-2 text-[15px] text-ink">Price: <b>{b.quote_usd != null ? `US$${b.quote_usd.toLocaleString()}` : `NPR ${b.total_npr!.toLocaleString()}`}</b>{b.pay_at_property && <span className="text-muted"> · pay at the property</span>}</p>
                )}
                {(b.team_note || b.partner_note) && <p className="mt-2 rounded-xl bg-canvas p-3 text-[14px] text-ink-soft"><b className="text-ink">Note from us:</b> {b.team_note || b.partner_note}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {b.status === 'quoted' && (
                    <button type="button" disabled={busy === b.id} onClick={() => act(b.id, () => acceptBooking(b.id))} className="rounded-xl bg-[#1A5FA8] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#164f8d] disabled:opacity-60">Accept price</button>
                  )}
                  {b.status === 'accepted' && !b.pay_at_property && b.quote_usd != null && (
                    <>
                      <button type="button" disabled={busy === b.id} onClick={() => pay(b.id, 'stripe')} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"><CreditCard className="h-4 w-4" /> Pay by card</button>
                      <button type="button" disabled={busy === b.id} onClick={() => pay(b.id, 'khalti')} className="rounded-xl bg-[#5C2D91] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Pay with Khalti</button>
                    </>
                  )}
                  {['requested', 'quoted', 'accepted'].includes(b.status) && (
                    <button type="button" disabled={busy === b.id} onClick={() => { if (confirm('Cancel this booking?')) void act(b.id, () => cancelBooking(b.id)); }} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-60">Cancel</button>
                  )}
                  {busy === b.id && <Loader2 className="h-5 w-5 animate-spin self-center text-[#1A5FA8]" />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- trip requests */

const ENQ: Record<string, { label: string; cls: string }> = {
  new: { label: 'Received', cls: 'bg-[#FFF1E6] text-[#C2410C]' },
  replied: { label: 'We replied', cls: 'bg-sky text-[#1A5FA8]' },
  booked: { label: 'Booked', cls: 'bg-sage text-forest-deep' },
  closed: { label: 'Closed', cls: 'bg-canvas text-muted' },
};

function MyRequests() {
  const [items, setItems] = useState<MyEnquiry[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { myEnquiries().then(setItems).catch((e) => setError(errorText(e))); }, []);
  return (
    <section aria-labelledby="enq-title">
      <h2 id="enq-title" className="mb-4 text-[20px] font-bold text-ink">My trip requests</h2>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      {!items && !error && <div className="shimmer h-24 rounded-2xl" />}
      {items && items.length === 0 && (
        <div className={`${card} text-center`}>
          <ClipboardList className="mx-auto h-9 w-9 text-[#1A5FA8]" />
          <p className="mt-3 text-ink-soft">Plan-a-trip requests you send while logged in appear here, with their status.</p>
          <Link to="/plan" className="mt-4 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Plan a trip</Link>
        </div>
      )}
      {items && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((e) => {
            const st = ENQ[e.status] ?? ENQ.new;
            const trips = e.tour_slugs.map((s) => tours.find((t) => t.slug === s)?.title ?? s).join(', ');
            return (
              <li key={e.id} className={`${card} flex flex-wrap items-start justify-between gap-3`}>
                <div className="min-w-0">
                  <b className="block text-ink">{trips || 'Custom trip'}</b>
                  <span className="text-[13px] text-muted">Sent {date(e.created_at)}{e.start_date ? ` · start ${e.start_date}` : ''}{e.travellers ? ` · ${e.travellers} travellers` : ''}{e.budget ? ` · ${e.budget}` : ''}</span>
                  {e.message && <p className="mt-1.5 line-clamp-2 text-[14px] text-ink-soft">{e.message}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[12.5px] font-bold ${st.cls}`}>{st.label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- profile */

function Profile({ user }: { user: User }) {
  const { updateProfile } = useAuth();
  const [f, setF] = useState({ name: user.name, phone: user.phone, country: user.country });
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle');
  const [error, setError] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!f.name.trim()) { setError('Please enter your name.'); return; }
    setState('busy');
    try { await updateProfile(f); setState('saved'); } catch (x) { setError(msg(x)); setState('idle'); }
  };
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF((x) => ({ ...x, [k]: e.target.value })); setState('idle'); };
  return (
    <section aria-labelledby="profile-title" className={card}>
      <h2 id="profile-title" className="text-[20px] font-bold text-ink">Profile</h2>
      <p className="mt-1 text-sm text-muted">The same profile you use in the Mountain Planet app.</p>
      <form onSubmit={save} className="mt-5 grid max-w-xl gap-4">
        <label className="block text-sm font-semibold text-ink">Full name<input value={f.name} onChange={upd('name')} autoComplete="name" maxLength={80} required className={input} /></label>
        <label className="block text-sm font-semibold text-ink">Email<input value={user.email} disabled className={`${input} bg-canvas text-muted`} /></label>
        <label className="block text-sm font-semibold text-ink">Mobile / WhatsApp<input value={f.phone} onChange={upd('phone')} type="tel" autoComplete="tel" maxLength={30} className={input} /></label>
        <label className="block text-sm font-semibold text-ink">Country<input value={f.country} onChange={upd('country')} autoComplete="country-name" maxLength={60} className={input} /></label>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={state === 'busy'} className="rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white hover:bg-[#164f8d] disabled:opacity-70">Save changes</button>
          {state === 'saved' && <span role="status" className="inline-flex items-center gap-1 text-sm font-semibold text-forest"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
        </div>
      </form>
    </section>
  );
}

/* ---------------------------------------------------------------- password & account */

function Security() {
  const { changePassword, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwState, setPwState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [pwError, setPwError] = useState('');
  const [delError, setDelError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) { setPwError('Use at least 8 characters, with a letter and a number.'); return; }
    setPwState('busy');
    try { await changePassword(pw.current, pw.next); setPw({ current: '', next: '' }); setPwState('done'); } catch (x) { setPwError(msg(x)); setPwState('idle'); }
  };
  const remove = async () => {
    setDelError('');
    if (!confirm('Delete your account permanently? This also removes it from the Mountain Planet app. Your saved trips will be removed. This cannot be undone.')) return;
    setDeleting(true);
    try { await deleteAccount(); navigate('/', { replace: true }); } catch (x) { setDelError(msg(x)); setDeleting(false); }
  };

  return (
    <div className="space-y-5">
      <section aria-labelledby="pw-title" className={card}>
        <h2 id="pw-title" className="text-[20px] font-bold text-ink">Change password</h2>
        <p className="mt-1 text-sm text-muted">This changes it for the app too. You stay logged in here and are logged out on other devices.</p>
        <form onSubmit={change} className="mt-5 grid max-w-xl gap-4">
          <label className="block text-sm font-semibold text-ink">Current password<input type="password" value={pw.current} onChange={(e) => setPw((x) => ({ ...x, current: e.target.value }))} autoComplete="current-password" required className={input} /></label>
          <label className="block text-sm font-semibold text-ink">New password<input type="password" value={pw.next} onChange={(e) => setPw((x) => ({ ...x, next: e.target.value }))} autoComplete="new-password" required className={input} />
            <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters, with a letter and a number.</span></label>
          {pwError && <p role="alert" className="text-sm font-semibold text-red-700">{pwError}</p>}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={pwState === 'busy'} className="rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white hover:bg-[#164f8d] disabled:opacity-70">Change password</button>
            {pwState === 'done' && <span role="status" className="inline-flex items-center gap-1 text-sm font-semibold text-forest"><CheckCircle2 className="h-4 w-4" /> Password changed</span>}
          </div>
        </form>
      </section>
      <section aria-labelledby="del-title" className={`${card} ring-red-100`}>
        <h2 id="del-title" className="flex items-center gap-2 text-[18px] font-bold text-red-800"><Trash2 className="h-5 w-5" /> Delete account</h2>
        <p className="mt-1 text-sm text-ink-soft">Removes your account (on the website and in the app) and your saved trips. Requests and bookings you already sent stay with our team so we can finish helping you.</p>
        <button type="button" onClick={remove} disabled={deleting} className="mt-4 h-11 rounded-xl px-4 font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50">{deleting ? 'Deleting…' : 'Delete my account'}</button>
        {delError && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{delError}</p>}
      </section>
    </div>
  );
}

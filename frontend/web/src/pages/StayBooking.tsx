import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, MapPin, Star, Users, BedDouble, Coffee, Clock, CheckCircle2, Loader2, Minus, Plus, Check } from 'lucide-react';
import { getStay, quoteStay, requestStayBooking, createBooking, stayImage, type Stay, type StayRoom, type StayQuote } from '../lib/backend';
import { useAuth } from '../lib/auth';
import { errorText } from '../lib/supabase';
import { waLink } from '../data/services';
import { WhatsAppIcon } from '../components/BookingWidget';
import { wrap } from '../lib/portal';
import NotFound from './NotFound';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s: string, n: number) => { const d = new Date(`${s}T00:00:00`); d.setDate(d.getDate() + n); return iso(d); };
const card = 'rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6';
const field = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px] text-ink outline-none focus:border-[#2A86D6] focus:ring-4 focus:ring-[#2A86D6]/15';

function Stepper({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div>
      <span className="text-[13px] font-semibold text-ink-soft">{label}</span>
      <div className="mt-1.5 flex h-11 items-center justify-between rounded-xl border border-line px-1.5">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => set(value - 1)} className="grid h-8 w-8 place-items-center rounded-lg text-[#1A5FA8] hover:bg-sky disabled:opacity-30"><Minus className="h-4 w-4" /></button>
        <b className="text-[15px] text-ink" aria-live="polite">{value}</b>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => set(value + 1)} className="grid h-8 w-8 place-items-center rounded-lg text-[#1A5FA8] hover:bg-sky disabled:opacity-30"><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function StayBooking() {
  const { slug = '' } = useParams();
  const [stay, setStay] = useState<Stay | null | undefined>(undefined);
  const [rooms, setRooms] = useState<StayRoom[]>([]);
  const [photo, setPhoto] = useState(0);
  useEffect(() => {
    let alive = true;
    getStay(slug).then((r) => { if (!alive) return; setStay(r.stay); setRooms(r.rooms); if (r.stay) document.title = `${r.stay.name} · Mountain Planet Nepal`; }).catch(() => alive && setStay(null));
    return () => { alive = false; };
  }, [slug]);

  if (stay === undefined) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-[#1A5FA8]" /></div>;
  if (stay === null) return <NotFound />;

  const bookable = !!stay.partner_id && rooms.length > 0;
  const images = stay.images.length ? stay.images : ['/img/hero.jpg'];

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <div className="border-b border-line bg-white">
        <div className={`${wrap} py-5`}>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
            <Link to="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3.5 w-3.5" />
            <Link to={stay.kind === 'homestay' ? '/homestays' : '/stays'} className="hover:text-ink">{stay.kind === 'homestay' ? 'Homestays' : 'Hotels'}</Link><ChevronRight className="h-3.5 w-3.5" />
            <span aria-current="page" className="font-semibold text-ink-soft">{stay.name}</span>
          </nav>
          <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{stay.name}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {stay.address || stay.city}</span>
            {stay.star_rating ? <span className="inline-flex items-center gap-0.5">{Array.from({ length: stay.star_rating }, (_, i) => <Star key={i} className="h-4 w-4 fill-star text-star" />)}</span> : null}
            {stay.rating ? <span>{stay.rating}/5 ({stay.reviews} reviews)</span> : null}
            {stay.is_sample && <span className="rounded bg-canvas px-2 py-0.5 text-xs font-bold text-ink">Sample listing</span>}
          </p>
        </div>
      </div>

      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[1fr_380px]`}>
        <div className="min-w-0 space-y-5">
          <div>
            <img src={stayImage(images[photo])} alt={stay.name} className="aspect-[16/9] w-full rounded-2xl object-cover shadow-card" />
            {images.length > 1 && (
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
                {images.map((src, i) => (
                  <button key={src + i} type="button" onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 ${i === photo ? 'ring-[#2A86D6]' : 'ring-transparent'}`}>
                    <img src={stayImage(src)} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
          {stay.description && <section className={card}><h2 className="text-lg font-bold text-ink">About this {stay.kind}</h2><p className="mt-2 whitespace-pre-line leading-relaxed text-ink-soft">{stay.description}</p></section>}
          {stay.amenities.length > 0 && (
            <section className={card}>
              <h2 className="text-lg font-bold text-ink">Amenities</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{stay.amenities.map((a) => <li key={a} className="flex items-center gap-2 text-[15px] text-ink-soft"><Check className="h-4 w-4 text-forest" /> {a}</li>)}</ul>
            </section>
          )}
          {(stay.check_in_time || stay.check_out_time || stay.house_rules) && (
            <section className={card}>
              <h2 className="text-lg font-bold text-ink">Good to know</h2>
              <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-ink-soft">
                {stay.check_in_time && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-[#2A86D6]" /> Check-in from {stay.check_in_time}</span>}
                {stay.check_out_time && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-[#2A86D6]" /> Check-out by {stay.check_out_time}</span>}
              </p>
              {stay.house_rules && <p className="mt-2 whitespace-pre-line text-[14px] text-ink-soft">{stay.house_rules}</p>}
            </section>
          )}
          {bookable && (
            <section className={card} aria-labelledby="rooms-title">
              <h2 id="rooms-title" className="text-lg font-bold text-ink">Rooms</h2>
              <ul className="mt-3 space-y-3">
                {rooms.map((r) => (
                  <li key={r.id} className="flex gap-3 rounded-xl border border-line p-3">
                    {r.images[0] && <img src={stayImage(r.images[0])} alt="" className="h-20 w-24 shrink-0 rounded-lg object-cover" loading="lazy" />}
                    <div className="min-w-0 flex-1">
                      <b className="block text-ink">{r.name}</b>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-muted">
                        <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> up to {r.max_guests}</span>
                        {r.beds && <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> {r.beds}</span>}
                        {r.breakfast_included && <span className="inline-flex items-center gap-1"><Coffee className="h-3.5 w-3.5" /> breakfast</span>}
                      </p>
                      {r.description && <p className="mt-1 line-clamp-2 text-[13.5px] text-ink-soft">{r.description}</p>}
                    </div>
                    <span className="shrink-0 text-right text-[13px] text-muted">NPR <b className="block text-[16px] text-ink">{r.price_npr.toLocaleString()}</b>per night</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          {bookable ? <RoomBookingCard stay={stay} rooms={rooms} /> : <RequestCard stay={stay} />}
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- partner listing: live price + request */

function RoomBookingCard({ stay, rooms }: { stay: Stay; rooms: StayRoom[] }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const today = iso(new Date());
  const [roomId, setRoomId] = useState(rooms[0].id);
  const [checkIn, setCheckIn] = useState(addDays(today, 7));
  const [checkOut, setCheckOut] = useState(addDays(today, 9));
  const [count, setCount] = useState(1);
  const [guests, setGuests] = useState(2);
  const [payAtProperty, setPayAtProperty] = useState(true);
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState<StayQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ reference: string; total_npr: number; nights: number } | null>(null);
  const room = useMemo(() => rooms.find((r) => r.id === roomId)!, [rooms, roomId]);
  const maxGuests = room.max_guests * count;

  // live price + availability from the database (debounced)
  useEffect(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) return;
    let alive = true;
    const t = window.setTimeout(() => {
      setQuoting(true);
      quoteStay(roomId, checkIn, checkOut, count).then((q) => alive && setQuote(q)).catch((e) => alive && setQuote({ available: false, reason: errorText(e) })).finally(() => alive && setQuoting(false));
    }, 250);
    return () => { alive = false; window.clearTimeout(t); };
  }, [roomId, checkIn, checkOut, count]);

  const book = async () => {
    setError('');
    if (!user) { navigate(`/login?next=${encodeURIComponent(`/book/${stay.slug}`)}`); return; }
    setBusy(true);
    try {
      setDone(await requestStayBooking({ room: roomId, checkIn, checkOut, rooms: count, guests: Math.min(guests, maxGuests), payAtProperty, name: user.name, email: user.email, phone: user.phone, notes }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className={`${card} text-center`} role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-forest" />
        <h2 className="mt-3 text-xl font-bold text-ink">Request sent</h2>
        <p className="mt-1 text-[15px] text-ink-soft">Reference <b className="text-ink">{done.reference}</b></p>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">{stay.name} will accept or decline within 2 hours. Total NPR {done.total_npr.toLocaleString()} for {done.nights} {done.nights === 1 ? 'night' : 'nights'}. You will see the answer in My bookings, here and in the app.</p>
        <Link to="/account?tab=bookings" className="mt-5 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Go to My bookings</Link>
      </div>
    );
  }

  if (user?.role === 'admin') return <div className="rounded-2xl bg-white p-5 text-sm text-ink-soft shadow-card ring-1 ring-line"><b className="block text-ink">You’re signed in as an admin</b>Admin accounts can’t make customer bookings. Use a personal account to book, or <a href="/admin" className="font-semibold text-[#1A5FA8] underline">go to the admin dashboard</a>.</div>;
  if (user?.isPartner) return <div className="rounded-2xl bg-white p-5 text-sm text-ink-soft shadow-card ring-1 ring-line"><b className="block text-ink">You’re signed in as a partner</b>Partner (hotel / homestay) accounts can’t make customer bookings. Use a personal account to book, or <a href="/partner" className="font-semibold text-[#1A5FA8] underline">go to your Partner portal</a>.</div>;
  return (
    <div className={card}>
      <p className="text-[13px] text-muted">From</p>
      <p className="text-[26px] font-bold leading-tight text-ink">NPR {Math.min(...rooms.map((r) => r.price_npr)).toLocaleString()} <span className="text-[14px] font-normal text-muted">/ night</span></p>
      <div className="mt-4 space-y-3">
        <label className="block text-[13px] font-semibold text-ink-soft">Room
          <select value={roomId} onChange={(e) => setRoomId(e.target.value)} className={field}>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} · NPR {r.price_npr.toLocaleString()}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[13px] font-semibold text-ink-soft">Check-in<input type="date" min={today} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (checkOut <= e.target.value) setCheckOut(addDays(e.target.value, 1)); }} className={field} /></label>
          <label className="block text-[13px] font-semibold text-ink-soft">Check-out<input type="date" min={addDays(checkIn || today, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={field} /></label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Stepper label="Rooms" value={count} set={setCount} min={1} max={room.units} />
          <Stepper label="Guests" value={Math.min(guests, maxGuests)} set={setGuests} min={1} max={maxGuests} />
        </div>
        <fieldset>
          <legend className="text-[13px] font-semibold text-ink-soft">Payment</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {[[true, 'Pay at property'], [false, 'Pay online']].map(([v, l]) => (
              <button key={String(v)} type="button" aria-pressed={payAtProperty === v} onClick={() => setPayAtProperty(v as boolean)}
                className={`h-11 rounded-xl border text-[14px] font-semibold transition ${payAtProperty === v ? 'border-[#1A5FA8] bg-[#1A5FA8] text-white' : 'border-line text-ink hover:border-[#2A86D6]/60'}`}>{l as string}</button>
            ))}
          </div>
        </fieldset>
        <label className="block text-[13px] font-semibold text-ink-soft">Note to the property <span className="font-normal text-muted">(optional)</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={2000} className={`${field} h-auto py-2`} />
        </label>
      </div>

      <div className="mt-4 rounded-xl bg-canvas p-3 text-[14px]" aria-live="polite">
        {quoting ? <span className="inline-flex items-center gap-2 text-muted"><Loader2 className="h-4 w-4 animate-spin" /> Checking availability…</span>
          : quote?.available ? <span className="flex justify-between gap-2 text-ink"><span>{quote.nights} {quote.nights === 1 ? 'night' : 'nights'} · {count} {count === 1 ? 'room' : 'rooms'}</span><b>NPR {quote.total_npr?.toLocaleString()}</b></span>
          : quote ? <span className="font-semibold text-red-700">{quote.reason}</span> : <span className="text-muted">Choose your dates.</span>}
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
      <button type="button" onClick={book} disabled={busy || loading || !quote?.available}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] text-[16px] font-bold text-white disabled:opacity-60">
        {busy && <Loader2 className="h-5 w-5 animate-spin" />} {user ? 'Request to book' : 'Log in to book'}
      </button>
      <p className="mt-2 text-center text-xs text-muted">You won’t be charged now. The property confirms within 2 hours.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- own / sample listing: request */

function RequestCard({ stay }: { stay: Stay }) {
  const { user } = useAuth();
  const today = iso(new Date());
  const [f, setF] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', checkIn: addDays(today, 7), checkOut: addDays(today, 9), guests: 2, notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ref, setRef] = useState('');
  const msg = `Hello Mountain Planet Nepal, I would like to stay at ${stay.name} (${stay.city}) from ${f.checkIn} to ${f.checkOut} for ${f.guests} guests.`;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!f.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) { setError('Please add your name and a valid email.'); return; }
    setBusy(true);
    try {
      const r = await createBooking({ kind: stay.kind, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() || undefined, startDate: f.checkIn, endDate: f.checkOut, location: stay.city, guests: f.guests, staySlug: stay.slug, notes: f.notes.trim() || undefined, details: { stay: stay.name } });
      setRef(r?.reference ?? 'sent');
    } catch (x) {
      setError(errorText(x, 'Online requests are not available right now. Please send it on WhatsApp.'));
    } finally {
      setBusy(false);
    }
  };

  if (ref) {
    return (
      <div className={`${card} text-center`} role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-forest" />
        <h2 className="mt-3 text-xl font-bold text-ink">Request sent</h2>
        {ref !== 'sent' && <p className="mt-1 text-[15px] text-ink-soft">Reference <b className="text-ink">{ref}</b></p>}
        <p className="mt-3 text-[14px] text-ink-soft">Our team checks availability and sends you a price by email.{user ? ' You can follow it in My bookings.' : ''}</p>
        {user && <Link to="/account?tab=bookings" className="mt-5 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Go to My bookings</Link>}
      </div>
    );
  }

  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: k === 'guests' ? Number(e.target.value) : e.target.value }));
  return (
    <form onSubmit={send} className={card} noValidate>
      <p className="text-[13px] text-muted">{stay.price_usd_night ? 'From' : 'Price'}</p>
      <p className="text-[24px] font-bold text-ink">{stay.price_usd_night ? `US$${stay.price_usd_night} / night` : 'On request'}</p>
      <div className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[13px] font-semibold text-ink-soft">Check-in<input type="date" min={today} value={f.checkIn} onChange={upd('checkIn')} className={field} /></label>
          <label className="block text-[13px] font-semibold text-ink-soft">Check-out<input type="date" min={addDays(f.checkIn || today, 1)} value={f.checkOut} onChange={upd('checkOut')} className={field} /></label>
        </div>
        <label className="block text-[13px] font-semibold text-ink-soft">Guests<input type="number" min={1} max={stay.max_guests || 20} value={f.guests} onChange={upd('guests')} className={field} /></label>
        <label className="block text-[13px] font-semibold text-ink-soft">Full name<input value={f.name} onChange={upd('name')} autoComplete="name" className={field} /></label>
        <label className="block text-[13px] font-semibold text-ink-soft">Email<input type="email" value={f.email} onChange={upd('email')} autoComplete="email" className={field} /></label>
        <label className="block text-[13px] font-semibold text-ink-soft">Phone / WhatsApp <span className="font-normal text-muted">(optional)</span><input type="tel" value={f.phone} onChange={upd('phone')} autoComplete="tel" className={field} /></label>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
      <button type="submit" disabled={busy} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] text-[16px] font-bold text-white disabled:opacity-60">
        {busy && <Loader2 className="h-5 w-5 animate-spin" />} Send request
      </button>
      <a href={waLink(msg)} target="_blank" rel="noreferrer" className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-whatsapp text-[15px] font-bold text-[#073B1C]"><WhatsAppIcon className="h-4 w-4" /> Ask on WhatsApp</a>
    </form>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Building2, BedDouble, CalendarDays, Loader2, Check, X, Clock, Upload, Trash2, Plus, Pencil, Pause, Play, Send, ChevronLeft, ChevronRight, ExternalLink, Info } from 'lucide-react';
import {
  partnerBookings, respondToBooking, myListing, createListing, saveListing, uploadListingPhoto, submitListing, setListingPaused,
  listRooms, addRoom, updateRoom, deleteRoom, roomCalendar, setRoomDays,
  type Partner, type PartnerBooking, type Listing, type Room, type RoomInput, type CalendarDay,
} from '../../lib/partner';
import { errorText } from '../../lib/supabase';
import { Field, Box, inputCls, npr } from './ui';
import { Progress } from './PartnerGuide';

type Tab = 'bookings' | 'listing' | 'rooms' | 'calendar';
const TABS: { id: Tab; label: string; I: typeof Inbox }[] = [
  { id: 'bookings', label: 'Booking requests', I: Inbox },
  { id: 'listing', label: 'My listing', I: Building2 },
  { id: 'rooms', label: 'Rooms & prices', I: BedDouble },
  { id: 'calendar', label: 'Calendar', I: CalendarDays },
];

export default function PartnerDashboard({ partner }: { partner: Partner }) {
  const [tab, setTab] = useState<Tab>('bookings');
  const [listing, setListing] = useState<Listing | null | undefined>(undefined);
  const [error, setError] = useState('');
  const canList = partner.kind === 'hotel' || partner.kind === 'homestay';

  const reloadListing = useCallback(() => myListing(partner.id).then(setListing).catch((e) => { setError(errorText(e)); setListing(null); }), [partner.id]);
  useEffect(() => {
    if (!canList) return;
    let alive = true;
    myListing(partner.id).then((l) => alive && setListing(l)).catch((e) => { if (alive) { setError(errorText(e)); setListing(null); } });
    return () => { alive = false; };
  }, [partner.id, canList]);

  const live = !canList || listing?.status === 'live' || listing?.status === 'paused';
  return (
    <div>
      <Progress at={live ? 5 : 3} />
      <nav className="mb-5 flex gap-2 overflow-x-auto pb-1" aria-label="Partner sections">
        {TABS.map(({ id, label, I }) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === id ? 'bg-[#1A5FA8] text-white shadow' : 'bg-white text-ink ring-1 ring-line hover:ring-[#2A86D6]/50'}`}>
            <I className="h-4 w-4" /> {label}
          </button>
        ))}
      </nav>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}

      {tab === 'bookings' && <Bookings />}
      {tab !== 'bookings' && !canList && (
        <Box title="Listings are for hotels and homestays"><p className="text-ink-soft">Your partner account is for {partner.kind === 'cab' ? 'transport' : 'trekking'}. Our team assigns you bookings directly and you will see them under Booking requests.</p></Box>
      )}
      {tab !== 'bookings' && canList && listing === undefined && <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />}
      {tab !== 'bookings' && canList && listing === null && <CreateListing partner={partner} onCreated={reloadListing} />}
      {tab === 'listing' && listing && <ListingEditor listing={listing} onChange={reloadListing} />}
      {tab === 'rooms' && listing && <Rooms slug={listing.slug} />}
      {tab === 'calendar' && listing && <Calendar slug={listing.slug} />}
    </div>
  );
}

/* ---------------------------------------------------------------- booking requests */

function Bookings() {
  const [rows, setRows] = useState<PartnerBooking[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => partnerBookings().then(setRows).catch((e) => { setError(errorText(e)); setRows([]); }), []);
  useEffect(() => {
    let alive = true;
    partnerBookings().then((r) => alive && setRows(r)).catch((e) => { if (alive) { setError(errorText(e)); setRows([]); } });
    return () => { alive = false; };
  }, []);
  if (!rows) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  const pending = rows.filter((r) => r.partner_status === 'pending');
  const rest = rows.filter((r) => r.partner_status !== 'pending');
  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      <Box title={`Waiting for your reply (${pending.length})`} sub="Please accept or decline within 2 hours. Late requests are passed to our team.">
        {pending.length === 0 ? <p className="text-muted">No new requests right now.</p> : <ul className="space-y-3">{pending.map((b) => <BookingCard key={b.id} b={b} onDone={load} />)}</ul>}
      </Box>
      <Box title="Past requests">
        {rest.length === 0 ? <p className="text-muted">Nothing here yet.</p> : <ul className="space-y-3">{rest.map((b) => <BookingCard key={b.id} b={b} onDone={load} />)}</ul>}
      </Box>
    </div>
  );
}

const fmtDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function BookingCard({ b, onDone }: { b: PartnerBooking; onDone: () => void }) {
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(t); }, []);
  const act = async (accept: boolean) => {
    if (!accept && note.trim().length < 3) { setError('Please tell the guest why (for example: fully booked on these dates).'); return; }
    setBusy(true); setError('');
    try { await respondToBooking(b.id, accept, accept ? undefined : note.trim()); onDone(); } catch (e) { setError(errorText(e)); setBusy(false); }
  };
  const left = b.partner_deadline ? Math.round((new Date(b.partner_deadline).getTime() - now) / 60000) : null;
  const badge = { pending: 'bg-amber-100 text-amber-800', accepted: 'bg-emerald-100 text-emerald-800', declined: 'bg-red-100 text-red-800' }[b.partner_status];
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <b className="text-ink">{b.guest_name}</b> <span className="text-sm text-muted">· {b.reference}</span>
          <p className="mt-0.5 text-sm text-ink-soft">{fmtDate(b.start_date)} → {fmtDate(b.end_date)} · {b.nights ?? '–'} night(s) · {b.rooms_count} × {b.room_name || 'room'} · {b.guests} guest(s)</p>
          <p className="mt-0.5 text-sm text-ink-soft">Total {npr(b.total_npr)} · our commission {npr(b.commission_npr)}{b.pay_at_property ? ' · guest pays at property' : ''}</p>
          {b.partner_status !== 'pending' && (b.guest_phone || b.guest_email) && <p className="mt-0.5 text-sm text-ink-soft">{[b.guest_phone, b.guest_email].filter(Boolean).join(' · ')}</p>}
          {b.notes && <p className="mt-1 text-sm italic text-ink-soft">“{b.notes}”</p>}
          {b.partner_note && <p className="mt-1 text-sm text-ink-soft">Your note: {b.partner_note}</p>}
        </div>
        <span className={`rounded-md px-2 py-0.5 text-xs font-bold capitalize ${badge}`}>{b.partner_status}</span>
      </div>
      {b.partner_status === 'pending' && (
        <div className="mt-3 border-t border-dashed border-line pt-3">
          {left != null && <p className={`mb-2 inline-flex items-center gap-1 text-sm font-semibold ${left < 30 ? 'text-red-700' : 'text-amber-700'}`}><Clock className="h-4 w-4" />{left > 0 ? `${Math.floor(left / 60)}h ${left % 60}m left to reply` : 'Reply time has passed'}</p>}
          {declining && <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Reason for the guest" className={`${inputCls} mb-2 h-20 py-2`} />}
          {error && <p role="alert" className="mb-2 text-sm font-semibold text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {!declining && <button type="button" disabled={busy} onClick={() => act(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"><Check className="h-4 w-4" /> Accept</button>}
            {!declining && <button type="button" disabled={busy} onClick={() => setDeclining(true)} className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold text-red-700 ring-1 ring-red-200 hover:bg-red-50"><X className="h-4 w-4" /> Decline</button>}
            {declining && <button type="button" disabled={busy} onClick={() => act(false)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Send decline</button>}
            {declining && <button type="button" onClick={() => setDeclining(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line">Back</button>}
          </div>
        </div>
      )}
    </li>
  );
}

/* ---------------------------------------------------------------- listing */

function CreateListing({ partner, onCreated }: { partner: Partner; onCreated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => { setBusy(true); setError(''); try { await createListing(partner); onCreated(); } catch (e) { setError(errorText(e)); setBusy(false); } };
  return (
    <Box title="Create your listing" sub="Your listing is the page travellers see on the website and in the app.">
      <p className="text-ink-soft">We will start it with your business details. Then add photos, a description and your rooms, and send it to us for a quick check.</p>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      <button type="button" onClick={go} disabled={busy} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1A5FA8] px-5 py-3 font-bold text-white disabled:opacity-60"><Plus className="h-4 w-4" />{busy ? 'Creating…' : 'Create listing'}</button>
    </Box>
  );
}

const AMENITIES = ['Wi-Fi', 'Hot water', 'Parking', 'Restaurant', 'Mountain view', 'Lake view', 'Garden', 'Airport pickup', 'Laundry', 'Room service', 'Heating', 'Air conditioning', 'Power backup', 'Family rooms', 'Yoga', 'Pool'];
const STATUS: Record<Listing['status'], { label: string; cls: string; text: string }> = {
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700', text: 'Not visible yet. Finish the details and send it for review.' },
  pending: { label: 'In review', cls: 'bg-amber-100 text-amber-800', text: 'Our team is checking your listing.' },
  live: { label: 'Live', cls: 'bg-emerald-100 text-emerald-800', text: 'Travellers can see and book your rooms.' },
  rejected: { label: 'Changes needed', cls: 'bg-red-100 text-red-800', text: 'Please fix the points below and send again.' },
  paused: { label: 'Paused', cls: 'bg-slate-200 text-slate-800', text: 'Hidden from travellers until you resume.' },
};

function ListingEditor({ listing, onChange }: { listing: Listing; onChange: () => void }) {
  const [f, setF] = useState<Listing>(listing);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const editable = listing.status === 'draft' || listing.status === 'rejected' || listing.status === 'live' || listing.status === 'paused';
  const st = STATUS[listing.status];
  const set = <K extends keyof Listing>(k: K, v: Listing[K]) => setF((x) => ({ ...x, [k]: v }));

  const run = async (label: string, fn: () => Promise<unknown>, after?: string) => {
    setBusy(label); setError(''); setMsg('');
    try { await fn(); if (after) setMsg(after); onChange(); } catch (e) { setError(errorText(e)); } finally { setBusy(''); }
  };
  const save = () => run('save', () => saveListing(listing.slug, f), 'Saved');
  const photos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []); e.target.value = '';
    if (!files.length) return;
    setBusy('photo'); setError('');
    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadListingPhoto(file));
      const images = [...f.images, ...urls].slice(0, 20);
      set('images', images); await saveListing(listing.slug, { images });
    } catch (x) { setError(errorText(x)); } finally { setBusy(''); }
  };
  const dropPhoto = async (i: number) => { const images = f.images.filter((_, k) => k !== i); set('images', images); await run('save', () => saveListing(listing.slug, { images })); };
  const cover = async (i: number) => { const images = [f.images[i], ...f.images.filter((_, k) => k !== i)]; set('images', images); await run('save', () => saveListing(listing.slug, { images })); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
        <div>
          <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${st.cls}`}>{st.label}</span>
          <p className="mt-1.5 text-ink-soft">{st.text}</p>
          {listing.review_note && (listing.status === 'rejected' || listing.status === 'draft') && <p className="mt-1 text-sm font-semibold text-red-700">Note from our team: {listing.review_note}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {listing.status === 'live' && <Link to={`/book/${listing.slug}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40"><ExternalLink className="h-4 w-4" /> View page</Link>}
          {(listing.status === 'draft' || listing.status === 'rejected') && <button type="button" disabled={!!busy} onClick={() => run('submit', async () => { await saveListing(listing.slug, f); await submitListing(listing.slug); }, 'Sent for review')} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"><Send className="h-4 w-4" />{busy === 'submit' ? 'Sending…' : 'Send for review'}</button>}
          {listing.status === 'live' && <button type="button" disabled={!!busy} onClick={() => run('pause', () => setListingPaused(listing.slug, true))} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line"><Pause className="h-4 w-4" /> Pause</button>}
          {listing.status === 'paused' && <button type="button" disabled={!!busy} onClick={() => run('pause', () => setListingPaused(listing.slug, false))} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white"><Play className="h-4 w-4" /> Resume</button>}
        </div>
      </div>
      {(listing.status === 'draft' || listing.status === 'rejected') && (
        <p className="flex items-start gap-2 text-sm text-ink-soft"><Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2A86D6]" />To send it for review you need at least 3 photos, a description of 40 characters or more, and at least one room.</p>
      )}
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{msg}</p>}

      <Box title="Photos" sub={`${f.images.length} of 20 · the first photo is the cover. JPG, PNG or WebP up to 5 MB.`}
        right={editable && <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#1A5FA8] ring-1 ring-[#1A5FA8]/40 hover:bg-[#EEF6FD]">{busy === 'photo' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={photos} disabled={!!busy} /></label>}>
        {f.images.length === 0 ? <p className="text-muted">No photos yet.</p> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {f.images.map((src, i) => (
              <li key={src} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-[#EEF6FD]">
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded bg-white/95 px-1.5 py-0.5 text-[11px] font-bold text-ink">Cover</span>}
                {editable && (
                  <span className="absolute bottom-2 right-2 flex gap-1">
                    {i > 0 && <button type="button" onClick={() => cover(i)} className="rounded bg-white/95 px-2 py-1 text-[11px] font-bold text-ink">Make cover</button>}
                    <button type="button" onClick={() => dropPhoto(i)} aria-label="Remove photo" className="rounded bg-white/95 p-1 text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Box>

      <Box title="Details">
        <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} /></Field>
          <Field label="City"><input className={inputCls} value={f.city} onChange={(e) => set('city', e.target.value)} maxLength={80} /></Field>
          <Field label="Address" wide><input className={inputCls} value={f.address} onChange={(e) => set('address', e.target.value)} maxLength={240} /></Field>
          <Field label="Description" wide><textarea className={`${inputCls} h-32 py-3`} value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={4000} /><span className="mt-1 block text-xs font-normal text-muted">{f.description.length} characters (at least 40)</span></Field>
          {listing.kind === 'hotel' && (
            <Field label="Star rating"><select className={inputCls} value={f.star_rating ?? ''} onChange={(e) => set('star_rating', e.target.value ? Number(e.target.value) : null)}><option value="">Not rated</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star</option>)}</select></Field>
          )}
          <Field label="Check-in time"><input type="time" className={inputCls} value={f.check_in_time?.slice(0, 5) ?? ''} onChange={(e) => set('check_in_time', e.target.value || null)} /></Field>
          <Field label="Check-out time"><input type="time" className={inputCls} value={f.check_out_time?.slice(0, 5) ?? ''} onChange={(e) => set('check_out_time', e.target.value || null)} /></Field>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[#1A5FA8]" checked={f.free_cancellation} onChange={(e) => set('free_cancellation', e.target.checked)} /> Free cancellation</label>
          <Field label="House rules (optional)" wide><textarea className={`${inputCls} h-24 py-3`} value={f.house_rules ?? ''} onChange={(e) => set('house_rules', e.target.value || null)} maxLength={2000} /></Field>
          <div className="sm:col-span-2">
            <p className="text-sm font-semibold text-ink">Amenities</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const on = f.amenities.includes(a);
                return <button type="button" key={a} aria-pressed={on} onClick={() => set('amenities', on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${on ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : 'bg-white text-ink ring-line'}`}>{a}</button>;
              })}
            </div>
          </div>
        </fieldset>
        {editable && <button type="button" onClick={save} disabled={!!busy} className="mt-5 rounded-xl bg-[#1A5FA8] px-5 py-2.5 font-bold text-white hover:bg-[#164f8d] disabled:opacity-60">{busy === 'save' ? 'Saving…' : 'Save changes'}</button>}
      </Box>
    </div>
  );
}

/* ---------------------------------------------------------------- rooms */

const EMPTY_ROOM: RoomInput = { name: '', description: '', max_guests: 2, beds: '1 double bed', units: 1, price_npr: 3000, breakfast_included: false, amenities: [], images: [] };

function Rooms({ slug }: { slug: string }) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [edit, setEdit] = useState<{ id?: string; r: RoomInput } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => listRooms(slug).then(setRooms).catch((e) => { setError(errorText(e)); setRooms([]); }), [slug]);
  useEffect(() => {
    let alive = true;
    listRooms(slug).then((r) => alive && setRooms(r)).catch((e) => { if (alive) { setError(errorText(e)); setRooms([]); } });
    return () => { alive = false; };
  }, [slug]);

  const save = async () => {
    if (!edit) return;
    const r = edit.r;
    if (r.name.trim().length < 2) { setError('Please give the room a name.'); return; }
    if (r.price_npr < 100) { setError('Price must be at least NPR 100.'); return; }
    setBusy(true); setError('');
    try {
      const row = { ...r, name: r.name.trim(), description: r.description?.trim() || null, beds: r.beds?.trim() || null };
      if (edit.id) await updateRoom(edit.id, row); else await addRoom(slug, row, rooms?.length ?? 0);
      setEdit(null); await load();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const del = async (id: string) => {
    if (!window.confirm('Delete this room type?')) return;
    try { await deleteRoom(id); await load(); } catch (e) { setError(errorText(e)); }
  };
  const setR = <K extends keyof RoomInput>(k: K, v: RoomInput[K]) => setEdit((e) => (e ? { ...e, r: { ...e.r, [k]: v } } : e));

  if (!rooms) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  return (
    <Box title="Rooms & prices" sub="Each room type has a normal price per night. Change prices for single dates in the Calendar."
      right={!edit && <button type="button" onClick={() => setEdit({ r: { ...EMPTY_ROOM } })} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A5FA8] px-3 py-2 text-sm font-bold text-white"><Plus className="h-4 w-4" /> Add room type</button>}>
      {error && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{error}</p>}
      {edit && (
        <div className="mb-5 rounded-xl border border-[#2A86D6]/40 bg-[#F5FAFF] p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Room name"><input className={inputCls} value={edit.r.name} onChange={(e) => setR('name', e.target.value)} maxLength={80} placeholder="e.g. Deluxe Mountain View" /></Field>
            <Field label="Beds"><input className={inputCls} value={edit.r.beds ?? ''} onChange={(e) => setR('beds', e.target.value)} maxLength={80} /></Field>
            <Field label="Price per night (NPR)"><input type="number" min={100} max={10000000} className={inputCls} value={edit.r.price_npr} onChange={(e) => setR('price_npr', Number(e.target.value))} /></Field>
            <Field label="How many rooms of this type"><input type="number" min={1} max={500} className={inputCls} value={edit.r.units} onChange={(e) => setR('units', Number(e.target.value))} /></Field>
            <Field label="Max guests per room"><input type="number" min={1} max={20} className={inputCls} value={edit.r.max_guests} onChange={(e) => setR('max_guests', Number(e.target.value))} /></Field>
            <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold text-ink"><input type="checkbox" className="h-4 w-4 accent-[#1A5FA8]" checked={edit.r.breakfast_included} onChange={(e) => setR('breakfast_included', e.target.checked)} /> Breakfast included</label>
            <Field label="Description (optional)" wide><textarea className={`${inputCls} h-20 py-2`} value={edit.r.description ?? ''} onChange={(e) => setR('description', e.target.value)} maxLength={1000} /></Field>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={save} disabled={busy} className="rounded-lg bg-[#1A5FA8] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save room'}</button>
            <button type="button" onClick={() => setEdit(null)} className="rounded-lg px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line">Cancel</button>
          </div>
        </div>
      )}
      {rooms.length === 0 ? !edit && <p className="text-muted">No rooms yet. Add your first room type.</p> : (
        <ul className="divide-y divide-line">
          {rooms.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <b className="text-ink">{r.name}</b>
                <p className="text-sm text-muted">{r.units} room(s) · up to {r.max_guests} guests{r.beds ? ` · ${r.beds}` : ''}{r.breakfast_included ? ' · breakfast' : ''}</p>
              </div>
              <b className="text-ink">{npr(r.price_npr)}<span className="text-sm font-normal text-muted"> / night</span></b>
              <button type="button" aria-label={`Edit ${r.name}`} onClick={() => setEdit({ id: r.id, r: { name: r.name, description: r.description, max_guests: r.max_guests, beds: r.beds, units: r.units, price_npr: r.price_npr, breakfast_included: r.breakfast_included, amenities: r.amenities, images: r.images } })} className="rounded-lg p-2 text-ink ring-1 ring-line hover:bg-[#EEF6FD]"><Pencil className="h-4 w-4" /></button>
              <button type="button" aria-label={`Delete ${r.name}`} onClick={() => del(r.id)} className="rounded-lg p-2 text-red-700 ring-1 ring-red-200 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

/* ---------------------------------------------------------------- calendar */

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Calendar({ slug }: { slug: string }) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [room, setRoom] = useState('');
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [days, setDays] = useState<CalendarDay[] | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    listRooms(slug).then((r) => { if (alive) { setRooms(r); setRoom((x) => x || r[0]?.id || ''); } }).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [slug]);

  const from = iso(month);
  const to = iso(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const load = useCallback(() => (room ? roomCalendar(room, from, to).then(setDays).catch((e) => setError(errorText(e))) : Promise.resolve()), [room, from, to]);
  useEffect(() => {
    if (!room) return;
    let alive = true;
    roomCalendar(room, from, to).then((d) => alive && setDays(d)).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [room, from, to]);

  const byDay = useMemo(() => new Map((days ?? []).map((d) => [d.day, d])), [days]);
  const today = iso(new Date());
  const lead = (month.getDay() + 6) % 7; // Monday first
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  const shift = (n: number) => { setSel([]); setDays(null); setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1)); };
  const toggle = (d: string) => setSel((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d]));

  const apply = async (change: Parameters<typeof setRoomDays>[2]) => {
    if (!sel.length) return;
    setBusy(true); setError('');
    try { await setRoomDays(room, sel, change); setSel([]); setPrice(''); await load(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  if (!rooms) return <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" />;
  if (!rooms.length) return <Box title="Calendar"><p className="text-muted">Add a room type first, then you can open, close and price single dates here.</p></Box>;
  const thisMonth = new Date(); thisMonth.setDate(1); thisMonth.setHours(0, 0, 0, 0);

  return (
    <Box title="Calendar" sub="Tap dates to select them, then close them, open them or set a special price."
      right={<select aria-label="Room type" className={`${inputCls} mt-0 w-auto`} value={room} onChange={(e) => { setRoom(e.target.value); setSel([]); setDays(null); }}>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={month <= thisMonth} onClick={() => shift(-1)} className="rounded-lg p-2 ring-1 ring-line disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
        <b className="text-ink">{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>
        <button type="button" aria-label="Next month" onClick={() => shift(1)} className="rounded-lg p-2 ring-1 ring-line"><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="py-1">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const info = byDay.get(d);
          const past = d < today;
          const on = sel.includes(d);
          const full = info && info.booked >= info.units;
          const cls = past ? 'bg-slate-50 text-slate-300' : on ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : info?.closed ? 'bg-red-50 text-red-800 ring-red-200' : full ? 'bg-amber-50 text-amber-800 ring-amber-200' : info?.special ? 'bg-violet-50 text-violet-800 ring-violet-200' : 'bg-white text-ink ring-line hover:ring-[#2A86D6]';
          return (
            <button key={d} type="button" disabled={past || !info} onClick={() => toggle(d)} aria-pressed={on}
              className={`flex min-h-[64px] flex-col items-start rounded-lg p-1.5 text-left ring-1 transition sm:min-h-[76px] sm:p-2 ${cls}`}>
              <b className="text-sm">{Number(d.slice(8))}</b>
              {info && !past && <span className="mt-auto text-[10px] leading-tight sm:text-[11px]">{info.closed ? 'Closed' : <>{Math.round(info.price_npr).toLocaleString()}<br />{info.units - info.booked}/{info.units} free</>}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded bg-red-100 ring-1 ring-red-200" /> Closed</span>
        <span className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded bg-violet-100 ring-1 ring-violet-200" /> Special price</span>
        <span className="inline-flex items-center gap-1"><i className="h-3 w-3 rounded bg-amber-100 ring-1 ring-amber-200" /> Fully booked</span>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      {sel.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl bg-[#F5FAFF] p-4 ring-1 ring-[#2A86D6]/30">
          <span className="w-full text-sm font-semibold text-ink">{sel.length} date(s) selected</span>
          <button type="button" disabled={busy} onClick={() => apply({ closed: true })} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60">Close dates</button>
          <button type="button" disabled={busy} onClick={() => apply({ closed: false })} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60">Open dates</button>
          <label className="text-sm font-semibold text-ink">Special price (NPR)<input type="number" min={100} value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputCls} mt-1 h-10 w-36`} /></label>
          <button type="button" disabled={busy || Number(price) < 100} onClick={() => apply({ price: Number(price) })} className="rounded-lg bg-[#1A5FA8] px-3 py-2 text-sm font-bold text-white disabled:opacity-60">Set price</button>
          <button type="button" disabled={busy} onClick={() => apply({ resetPrice: true })} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line">Normal price</button>
          <button type="button" onClick={() => setSel([])} className="ml-auto text-sm font-semibold text-muted underline">Clear</button>
        </div>
      )}
    </Box>
  );
}

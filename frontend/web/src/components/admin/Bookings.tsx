import { useState } from 'react';
import { ChevronDown, Search, Mail, Phone } from 'lucide-react';
import { adminBookings, updateBooking, adminEnquiries, setEnquiryStatus, BOOKING_STATUSES, ENQUIRY_STATUSES, type AdminBooking, type AdminEnquiry, type BookingStatus } from '../../lib/admin';
import { errorText } from '../../lib/supabase';
import { useList, Filters, Panel, Badge, Row, btn, when, day } from './ui';

/* ---------------------------------------------------------------- bookings */

const B_FILTERS = ['requested', 'quoted', 'accepted', 'paid', 'confirmed', 'cancelled', 'completed', 'all'] as const;

export function BookingsPanel({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<(typeof B_FILTERS)[number]>('requested');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const { rows, error, reload } = useList(() => adminBookings(status, query), [status, query]);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Panel title="Bookings" error={error} loading={!rows} empty={rows?.length === 0}
      tools={
        <div className="flex w-full flex-col gap-3">
          <form onSubmit={(e) => { e.preventDefault(); setQuery(search); }} className="flex max-w-md items-center gap-2 rounded-xl border border-line px-3">
            <Search className="h-4 w-4 text-muted" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Reference, name or email" aria-label="Search bookings" className="h-10 flex-1 bg-transparent text-[15px] outline-none" />
          </form>
          <Filters value={status} options={B_FILTERS} onChange={(v) => { setStatus(v); setOpen(null); }} />
        </div>
      }>
      <ul className="divide-y divide-line">
        {rows?.map((b) => (
          <li key={b.id} className="py-3">
            <button type="button" onClick={() => setOpen(open === b.id ? null : b.id)} aria-expanded={open === b.id} className="flex w-full items-center gap-3 text-left">
              <span className="min-w-0 flex-1">
                <b className="text-ink">{b.reference}</b> <span className="text-sm capitalize text-muted">· {b.kind}{b.partner_id ? ' · partner stay' : ''}</span>
                <span className="block text-sm text-muted">{b.name} · {day(b.start_date)}{b.end_date ? ` → ${day(b.end_date)}` : ''} · {b.guests} guest(s)</span>
              </span>
              <Badge s={b.status} /><ChevronDown className={`h-5 w-5 text-muted transition ${open === b.id ? 'rotate-180' : ''}`} />
            </button>
            {open === b.id && <BookingDetail b={b} onDone={() => { reload(); onChange(); }} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const detailText = (d: Record<string, unknown>) => Object.entries(d).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object').map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ');

export function BookingDetail({ b, onDone }: { b: AdminBooking; onDone: () => void }) {
  const [quote, setQuote] = useState(b.quote_usd?.toString() ?? '');
  const [status, setStatus] = useState<BookingStatus>(b.status);
  const [note, setNote] = useState(b.team_note ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const run = async (change: Parameters<typeof updateBooking>[1]) => {
    setBusy(true); setError(''); setMsg('');
    try {
      const r = await updateBooking(b.id, change);
      setMsg(r.notified ? 'Saved. The customer has been told by email and app notification.' : 'Saved. Note: the email function is not deployed yet, so the customer was not emailed.');
      onDone();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const sendQuote = () => { const q = Number(quote); if (!quote || !Number.isFinite(q) || q < 0) { setError('Enter a price in US dollars.'); return; } void run({ quoteUsd: q, teamNote: note }); };
  const isPartner = !!b.partner_id;

  return (
    <div className="mt-3 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-line">
      <div className="grid gap-x-8 md:grid-cols-2">
        <div>
          <Row label="Customer">{b.name}</Row>
          <Row label="Email"><a href={`mailto:${b.email}`} className="inline-flex min-w-0 items-center gap-1 break-all text-[#1A5FA8] underline"><Mail className="h-3.5 w-3.5 shrink-0" />{b.email}</a></Row>
          <Row label="Phone">{b.phone && <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1 text-[#1A5FA8] underline"><Phone className="h-3.5 w-3.5" />{b.phone}</a>}</Row>
          <Row label="Requested">{when(b.created_at)}</Row>
          <Row label="Dates">{day(b.start_date)}{b.end_date ? ` → ${day(b.end_date)}` : ''}{b.start_time ? ` at ${b.start_time}` : ''}</Row>
          <Row label="Where">{[b.location, b.destination].filter(Boolean).join(' → ')}</Row>
          {b.stay_slug && <Row label="Stay"><a href={`/book/${b.stay_slug}`} target="_blank" rel="noreferrer" className="text-[#1A5FA8] underline">{b.stay_slug}</a></Row>}
        </div>
        <div>
          <Row label="Guests">{b.guests}</Row>
          {detailText(b.details) && <Row label="Choices">{detailText(b.details)}</Row>}
          {b.notes && <Row label="Customer note">{b.notes}</Row>}
          {b.promo_code && <Row label="Promo code">{b.promo_code}</Row>}
          {isPartner && <>
            <Row label="Rooms / nights">{b.rooms_count} room(s) · {b.nights ?? '–'} night(s)</Row>
            <Row label="Total">{b.total_npr != null ? `NPR ${b.total_npr.toLocaleString()} (commission NPR ${(b.commission_npr ?? 0).toLocaleString()})` : '–'}{b.pay_at_property ? ' · pay at property' : ''}</Row>
            <Row label="Partner reply"><Badge s={b.partner_status ?? 'pending'} />{b.partner_status === 'pending' && b.partner_deadline ? ` by ${when(b.partner_deadline)}` : ''}{b.partner_note ? ` · ${b.partner_note}` : ''}</Row>
          </>}
          {b.paid_at && <Row label="Paid">{`${b.amount_paid ?? ''} ${b.amount_currency ?? ''} via ${b.payment_provider ?? '–'} on ${when(b.paid_at)}`}{b.payment_ref ? ` · ref ${b.payment_ref}` : ''}</Row>}
        </div>
      </div>

      <div className="mt-4 grid gap-4 border-t border-dashed border-line pt-4 md:grid-cols-2">
        <label className="block text-sm font-semibold text-ink md:col-span-2">Note for the customer (shown in their account and email)
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} className="mt-1.5 h-20 w-full rounded-xl border border-line px-3 py-2 text-[15px] font-normal outline-none focus:border-[#2A86D6]" />
        </label>
        {!isPartner && (
          <div>
            <span className="text-sm font-semibold text-ink">Price (US$)</span>
            <div className="mt-1.5 flex gap-2">
              <input type="number" min={0} value={quote} onChange={(e) => setQuote(e.target.value)} className="h-10 w-32 rounded-xl border border-line px-3 text-[15px] outline-none focus:border-[#2A86D6]" />
              <button type="button" disabled={busy} onClick={sendQuote} className={btn.primary}>Send price</button>
            </div>
            <p className="mt-1 text-xs text-muted">The customer can then accept and pay online.</p>
          </div>
        )}
        <div>
          <span className="text-sm font-semibold text-ink">Status</span>
          <div className="mt-1.5 flex gap-2">
            <select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus)} className="h-10 rounded-xl border border-line bg-white px-3 text-[15px] capitalize outline-none focus:border-[#2A86D6]">
              {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button type="button" disabled={busy} onClick={() => run({ status, teamNote: note })} className={btn.plain}>Save</button>
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {b.status !== 'confirmed' && b.status !== 'cancelled' && b.status !== 'completed' && <button type="button" disabled={busy} onClick={() => run({ status: 'confirmed', teamNote: note })} className={btn.ok}>Confirm booking</button>}
        {b.status !== 'cancelled' && b.status !== 'completed' && <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Cancel ${b.reference}? The customer will be told.`)) void run({ status: 'cancelled', teamNote: note }); }} className={btn.danger}>Cancel booking</button>}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      {msg && <p className="mt-3 text-sm font-semibold text-emerald-700">{msg}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- enquiries */

const E_FILTERS = [...ENQUIRY_STATUSES, 'all'] as const;

export function EnquiriesPanel({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<(typeof E_FILTERS)[number]>('new');
  const { rows, error, setError, reload } = useList(() => adminEnquiries(status), [status]);
  const [open, setOpen] = useState<string | null>(null);
  const set = async (e: AdminEnquiry, s: AdminEnquiry['status']) => {
    try { await setEnquiryStatus(e.id, s); reload(); onChange(); } catch (x) { setError(errorText(x)); }
  };
  return (
    <Panel title="Trip requests" tools={<Filters value={status} options={E_FILTERS} onChange={(v) => { setStatus(v); setOpen(null); }} />} error={error} loading={!rows} empty={rows?.length === 0}>
      <ul className="divide-y divide-line">
        {rows?.map((e) => (
          <li key={e.id} className="py-3">
            <button type="button" onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id} className="flex w-full items-center gap-3 text-left">
              <span className="min-w-0 flex-1"><b className="text-ink">{e.name}</b> <span className="text-sm text-muted">· {e.country || 'country not given'}</span><span className="block truncate text-sm text-muted">{when(e.created_at)} · from {e.source} · {e.message?.slice(0, 80) || 'no message'}</span></span>
              <Badge s={e.status} /><ChevronDown className={`h-5 w-5 text-muted transition ${open === e.id ? 'rotate-180' : ''}`} />
            </button>
            {open === e.id && (
              <div className="mt-3 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-line">
                <Row label="Email"><a href={`mailto:${e.email}?subject=${encodeURIComponent('Your Nepal trip with Mountain Planet')}`} className="text-[#1A5FA8] underline">{e.email}</a></Row>
                <Row label="When">{e.start_date}</Row><Row label="Travellers">{e.travellers}</Row><Row label="Budget">{e.budget}</Row>
                <Row label="Trips">{e.tour_slugs.length ? e.tour_slugs.map((s) => <a key={s} href={`/tour/${s}`} target="_blank" rel="noreferrer" className="mr-2 text-[#1A5FA8] underline">{s}</a>) : null}</Row>
                {e.message && <p className="mt-2 whitespace-pre-line text-sm text-ink">{e.message}</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-dashed border-line pt-4">
                  <span className="self-center text-sm font-semibold text-ink">Mark as:</span>
                  {ENQUIRY_STATUSES.filter((s) => s !== e.status).map((s) => <button key={s} type="button" onClick={() => set(e, s)} className={s === 'booked' ? btn.ok : s === 'closed' ? btn.plain : btn.primary}><span className="capitalize">{s}</span></button>)}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

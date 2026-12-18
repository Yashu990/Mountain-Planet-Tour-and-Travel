import { useState } from 'react';
import { ChevronDown, FileText, ExternalLink, Check, X, Pause, Play, Trash2 } from 'lucide-react';
import { adminPartners, partnerDocs, reviewPartner, adminListings, listingRooms, reviewListing, deleteListing, type AdminPartner, type AdminListing } from '../../lib/admin';
import { docLink, DOC_LABELS, type PartnerDoc, type Room } from '../../lib/partner';
import { errorText } from '../../lib/supabase';
import { useList, Filters, Panel, Badge, Row, btn, when } from './ui';

/** Approve / reject / suspend with an optional (or required) note. */
function Decide({ actions, onDecide }: { actions: { id: string; label: string; tone: keyof typeof btn; needsNote?: boolean; I: typeof Check }[]; onDecide: (id: string, note: string) => Promise<void> }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (a: (typeof actions)[number]) => {
    if (a.needsNote && note.trim().length < 3) { setError('Please write a note so they know what to change.'); return; }
    setBusy(true); setError('');
    try { await onDecide(a.id, note); setNote(''); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  if (!actions.length) return null;
  return (
    <div className="mt-4 border-t border-dashed border-line pt-4">
      <label className="block text-sm font-semibold text-ink">Note for the partner (needed when rejecting)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className="mt-1.5 h-20 w-full rounded-xl border border-line px-3 py-2 text-[15px] font-normal outline-none focus:border-[#2A86D6]" />
      </label>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {actions.map((a) => <button key={a.id} type="button" disabled={busy} onClick={() => run(a)} className={btn[a.tone]}><a.I className="h-4 w-4" /> {a.label}</button>)}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- partners */

const P_FILTERS = ['submitted', 'approved', 'rejected', 'suspended', 'draft', 'all'] as const;

export function PartnersPanel({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<(typeof P_FILTERS)[number]>('submitted');
  const { rows, error, reload } = useList(() => adminPartners(status), [status]);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Panel title="Partners" tools={<Filters value={status} options={P_FILTERS} onChange={(v) => { setStatus(v); setOpen(null); }} />} error={error} loading={!rows} empty={rows?.length === 0}>
      <ul className="divide-y divide-line">
        {rows?.map((p) => (
          <li key={p.id} className="py-3">
            <button type="button" onClick={() => setOpen(open === p.id ? null : p.id)} aria-expanded={open === p.id} className="flex w-full items-center gap-3 text-left">
              <span className="min-w-0 flex-1"><b className="text-ink">{p.business_name}</b><span className="block text-sm capitalize text-muted">{p.kind} · {p.city || 'no city'} · {p.submitted_at ? `sent ${when(p.submitted_at)}` : `started ${when(p.created_at)}`}</span></span>
              <Badge s={p.status} /><ChevronDown className={`h-5 w-5 text-muted transition ${open === p.id ? 'rotate-180' : ''}`} />
            </button>
            {open === p.id && <PartnerDetail p={p} onDone={() => { reload(); onChange(); }} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function PartnerDetail({ p, onDone }: { p: AdminPartner; onDone: () => void }) {
  const docs = useList(() => partnerDocs(p.id), [p.id]);
  const view = async (d: PartnerDoc) => { try { window.open(await docLink(d), '_blank', 'noopener'); } catch (e) { docs.setError(errorText(e)); } };
  const actions = [
    ...(p.status === 'submitted' || p.status === 'rejected' || p.status === 'suspended' ? [{ id: 'approved', label: 'Approve', tone: 'ok' as const, I: Check }] : []),
    ...(p.status === 'submitted' ? [{ id: 'rejected', label: 'Ask for changes', tone: 'danger' as const, needsNote: true, I: X }] : []),
    ...(p.status === 'approved' ? [{ id: 'suspended', label: 'Suspend', tone: 'danger' as const, I: Pause }] : []),
  ];
  return (
    <div className="mt-3 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-line">
      <div className="grid gap-x-8 md:grid-cols-2">
        <div>
          <Row label="Owner">{p.owner_name}</Row><Row label="Phone">{p.phone}</Row><Row label="WhatsApp">{p.whatsapp}</Row><Row label="Email">{p.email}</Row>
          <Row label="Address">{[p.address, p.city].filter(Boolean).join(', ')}</Row><Row label="PAN / VAT">{p.pan_vat}</Row><Row label="Rooms">{p.rooms_count}</Row>
        </div>
        <div>
          <Row label="Bank">{[p.bank_name, p.bank_branch].filter(Boolean).join(', ')}</Row><Row label="Account name">{p.bank_account_name}</Row><Row label="Account no.">{p.bank_account_number}</Row>
          <Row label="Commission">{p.commission_pct}%</Row><Row label="Agreement">{p.agreement_accepted_at ? when(p.agreement_accepted_at) : 'Not yet'}</Row>
          {p.review_note && <Row label="Last note">{p.review_note}</Row>}
        </div>
      </div>
      {p.about && <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{p.about}</p>}
      <h3 className="mt-4 text-sm font-bold text-ink">Documents</h3>
      {docs.error && <p className="text-sm font-semibold text-red-700">{docs.error}</p>}
      {!docs.rows ? <p className="text-sm text-muted">Loading…</p> : docs.rows.length === 0 ? <p className="text-sm text-muted">No documents uploaded.</p> : (
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {docs.rows.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => view(d)} className="flex w-full items-center gap-2 rounded-lg bg-white px-3 py-2 text-left text-sm ring-1 ring-line hover:ring-[#2A86D6]">
                <FileText className="h-4 w-4 shrink-0 text-[#1A5FA8]" /><span className="min-w-0 flex-1"><b className="block text-ink">{DOC_LABELS[d.doc_type]}</b><span className="block truncate text-muted">{d.file_name}</span></span><ExternalLink className="h-4 w-4 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Decide actions={actions} onDecide={async (id, note) => { await reviewPartner(p.id, id as 'approved', note); onDone(); }} />
    </div>
  );
}

/* ---------------------------------------------------------------- listings */

const L_FILTERS = ['pending', 'live', 'paused', 'rejected', 'draft', 'all'] as const;

export function ListingsPanel({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<(typeof L_FILTERS)[number]>('pending');
  const { rows, error, reload } = useList(() => adminListings(status), [status]);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Panel title="Partner listings" tools={<Filters value={status} options={L_FILTERS} onChange={(v) => { setStatus(v); setOpen(null); }} />} error={error} loading={!rows} empty={rows?.length === 0}>
      <ul className="divide-y divide-line">
        {rows?.map((l) => (
          <li key={l.slug} className="py-3">
            <button type="button" onClick={() => setOpen(open === l.slug ? null : l.slug)} aria-expanded={open === l.slug} className="flex w-full items-center gap-3 text-left">
              {l.images[0] ? <img src={l.images[0]} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="h-12 w-16 shrink-0 rounded-lg bg-[#EEF6FD]" />}
              <span className="min-w-0 flex-1"><b className="text-ink">{l.name}</b><span className="block text-sm capitalize text-muted">{l.kind} · {l.city} · by {l.partners?.business_name ?? 'partner'}</span></span>
              <Badge s={l.status} /><ChevronDown className={`h-5 w-5 text-muted transition ${open === l.slug ? 'rotate-180' : ''}`} />
            </button>
            {open === l.slug && <ListingDetail l={l} onDone={() => { reload(); onChange(); }} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ListingDetail({ l, onDone }: { l: AdminListing; onDone: () => void }) {
  const rooms = useList<Room>(() => listingRooms(l.slug), [l.slug]);
  const actions = [
    ...(l.status === 'pending' || l.status === 'draft' || l.status === 'rejected' || l.status === 'paused' ? [{ id: 'live', label: l.status === 'paused' ? 'Make live again' : 'Approve and make live', tone: 'ok' as const, I: l.status === 'paused' ? Play : Check }] : []),
    ...(l.status === 'pending' ? [{ id: 'rejected', label: 'Ask for changes', tone: 'danger' as const, needsNote: true, I: X }] : []),
    ...(l.status === 'live' ? [{ id: 'paused', label: 'Delist (hide from website & app)', tone: 'danger' as const, I: Pause }] : []),
  ];
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState('');
  const remove = async () => {
    if (!window.confirm(`Delete "${l.name}" permanently?\n\nThis removes the property, its rooms, calendar and reviews from the website and app. Past bookings are kept. This cannot be undone.`)) return;
    setDelBusy(true); setDelError('');
    try { await deleteListing(l.slug); onDone(); } catch (e) { setDelError(errorText(e)); } finally { setDelBusy(false); }
  };
  return (
    <div className="mt-3 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-line">
      {l.images.length > 0 && (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {l.images.map((src) => <li key={src} className="shrink-0"><a href={src} target="_blank" rel="noreferrer"><img src={src} alt="" className="h-28 w-40 rounded-lg object-cover" /></a></li>)}
        </ul>
      )}
      <div className="mt-3 grid gap-x-8 md:grid-cols-2">
        <div>
          <Row label="Address">{[l.address, l.city].filter(Boolean).join(', ')}</Row><Row label="Stars">{l.star_rating ? `${l.star_rating} star` : 'Not rated'}</Row>
          <Row label="Check-in / out">{[l.check_in_time?.slice(0, 5), l.check_out_time?.slice(0, 5)].filter(Boolean).join(' / ')}</Row>
          <Row label="Free cancel">{l.free_cancellation ? 'Yes' : 'No'}</Row>
        </div>
        <div>
          <Row label="Partner">{l.partners?.business_name}</Row><Row label="Contact">{[l.partners?.phone, l.partners?.email].filter(Boolean).join(' · ')}</Row>
          <Row label="Amenities">{l.amenities.join(', ')}</Row>
          {l.review_note && <Row label="Last note">{l.review_note}</Row>}
        </div>
      </div>
      <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{l.description || 'No description.'}</p>
      {l.house_rules && <p className="mt-2 whitespace-pre-line text-sm text-ink-soft"><b>House rules:</b> {l.house_rules}</p>}
      <h3 className="mt-4 text-sm font-bold text-ink">Rooms</h3>
      {!rooms.rows ? <p className="text-sm text-muted">Loading…</p> : rooms.rows.length === 0 ? <p className="text-sm text-muted">No rooms.</p> : (
        <ul className="mt-1 text-sm text-ink">
          {rooms.rows.map((r) => <li key={r.id} className="py-0.5">{r.name}: NPR {r.price_npr.toLocaleString()} / night · {r.units} room(s) · up to {r.max_guests} guests</li>)}
        </ul>
      )}
      {l.status === 'live' && <a href={`/book/${l.slug}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#1A5FA8] underline">Open public page <ExternalLink className="h-3.5 w-3.5" /></a>}
      <Decide actions={actions} onDecide={async (id, note) => { await reviewListing(l.slug, id as 'live', note); onDone(); }} />
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-dashed border-line pt-4">
        <button type="button" disabled={delBusy} onClick={remove} className="inline-flex items-center gap-1.5 rounded-full border-2 border-red-600 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /> {delBusy ? 'Deleting…' : 'Delete property permanently'}</button>
        {delError && <p role="alert" className="text-sm font-semibold text-red-700">{delError}</p>}
      </div>
    </div>
  );
}

import { useState, type ReactNode } from 'react';
import { Eye, Check, CircleCheck, Circle } from 'lucide-react';
import { saveListing, type Listing } from '../../../lib/partner';
import { errorText } from '../../../lib/supabase';
import { useWs } from './data';
import { Btn, Card, Field, PageHeader, Pill, Tabs, fmtY, inputCls } from './kit';

type Tab = 'profile' | 'policies' | 'media' | 'business' | 'billing';

export default function Settings({ media }: { media: ReactNode }) {
  const { listing, partner, rooms, reloadListing, go } = useWs();
  const [tab, setTab] = useState<Tab>('profile');
  const [f, setF] = useState<Listing>(listing);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const set = <K extends keyof Listing>(k: K, v: Listing[K]) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    if ((f.description ?? '').trim().length < 40) return setError('Please describe your property in at least 40 characters.');
    setBusy(true); setError(''); setMsg('');
    try { await saveListing(listing.slug, { name: f.name, city: f.city, address: f.address, description: f.description, star_rating: f.star_rating, check_in_time: f.check_in_time, check_out_time: f.check_out_time, free_cancellation: f.free_cancellation, house_rules: f.house_rules }); await reloadListing(); setMsg('Changes saved — they are live on your public listing.'); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const checks = [
    { ok: !!listing.address && !!listing.city, text: 'Property details & address' },
    { ok: (listing.images?.length ?? 0) >= 5, text: `${listing.images?.length ?? 0} photos (5+ recommended)` },
    { ok: (rooms?.length ?? 0) > 0, text: 'Room inventory & pricing' },
    { ok: (listing.description?.length ?? 0) >= 150, text: 'Detailed description (150+ characters)' },
    { ok: (listing.amenities?.length ?? 0) >= 5, text: 'At least 5 amenities' },
    { ok: !!listing.house_rules, text: 'House rules' },
  ];
  const done = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const editable = tab === 'profile' || tab === 'policies';

  return (
    <div>
      <PageHeader title="Property Settings" sub="Property details, policies, photos and amenities, and your business and payout details."
        actions={<><a href={`/book/${listing.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"><Eye className="h-4 w-4" /> Preview public listing</a>{editable && <Btn primary icon={Check} onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Btn>}</>} />
      <Tabs underline value={tab} onChange={(v) => { setTab(v); setMsg(''); setError(''); }} tabs={[{ id: 'profile', label: 'Property profile' }, { id: 'policies', label: 'Policies & rules' }, { id: 'media', label: 'Photos & amenities' }, { id: 'business', label: 'Business & contact' }, { id: 'billing', label: 'Billing & legal' }]} />
      {(msg || error) && <p className={`mt-5 rounded-lg px-4 py-3 text-sm font-semibold ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{error || msg}</p>}
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <div>
          {tab === 'profile' && (
            <Card title="General information">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Property name"><input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} /></Field>
                <Field label="Property type"><input className={`${inputCls} bg-slate-50 capitalize`} value={listing.kind} disabled /></Field>
                {listing.kind === 'hotel' && <Field label="Star rating"><select className={inputCls} value={f.star_rating ?? ''} onChange={(e) => set('star_rating', e.target.value ? Number(e.target.value) : null)}><option value="">Not rated</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''} ({'★'.repeat(n)})</option>)}</select></Field>}
                <Field label="Property description" wide><textarea rows={5} className={`${inputCls} h-auto py-2.5`} value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={4000} /><span className="mt-1 block text-xs text-muted">{f.description.length} characters</span></Field>
              </div>
              <h3 className="mb-3 mt-6 text-[15px] font-bold text-ink">Location & address</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Street address" wide><input className={inputCls} value={f.address} onChange={(e) => set('address', e.target.value)} maxLength={240} /></Field>
                <Field label="City / town"><input className={inputCls} value={f.city} onChange={(e) => set('city', e.target.value)} maxLength={80} /></Field>
                <Field label="Country"><input className={`${inputCls} bg-slate-50`} value="Nepal" disabled /></Field>
              </div>
            </Card>
          )}
          {tab === 'policies' && (
            <Card title="Check-in, check-out & policies">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Check-in from"><input type="time" className={inputCls} value={f.check_in_time?.slice(0, 5) ?? ''} onChange={(e) => set('check_in_time', e.target.value || null)} /></Field>
                <Field label="Check-out until"><input type="time" className={inputCls} value={f.check_out_time?.slice(0, 5) ?? ''} onChange={(e) => set('check_out_time', e.target.value || null)} /></Field>
                <label className="flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-3 sm:col-span-2"><span><b className="block text-sm text-ink">Free cancellation</b><span className="text-sm text-muted">Shown to guests as a badge; they can cancel without charge.</span></span><input type="checkbox" className="h-5 w-5 accent-[#2563EB]" checked={f.free_cancellation} onChange={(e) => set('free_cancellation', e.target.checked)} /></label>
                <Field label="House rules" wide><textarea rows={6} className={`${inputCls} h-auto py-2.5`} value={f.house_rules ?? ''} onChange={(e) => set('house_rules', e.target.value || null)} maxLength={2000} placeholder="e.g. Quiet hours 10 pm – 6 am · No smoking in rooms · Pets on request" /></Field>
              </div>
            </Card>
          )}
          {tab === 'media' && media}
          {tab === 'business' && (
            <Card title="Business & contact details" right={<Btn onClick={() => go('support')}>Request a change</Btn>}>
              <Readonly rows={[['Business name', partner.business_name], ['Owner', partner.owner_name], ['Email', partner.email], ['Phone', partner.phone], ['WhatsApp', partner.whatsapp], ['City', partner.city], ['Address', partner.address]]} />
              <p className="mt-4 text-sm text-muted">These were verified when you joined. To change them, send a request to Partner Support — we check changes before they go live.</p>
            </Card>
          )}
          {tab === 'billing' && (
            <Card title="Billing & legal" right={<Btn onClick={() => go('support')}>Request a change</Btn>}>
              <Readonly rows={[['PAN / VAT', partner.pan_vat], ['Commission', `${partner.commission_pct}%`], ['Agreement accepted', partner.agreement_accepted_at ? fmtY(partner.agreement_accepted_at.slice(0, 10)) : null], ['Bank', partner.bank_name], ['Account name', partner.bank_account_name], ['Account number', partner.bank_account_number ? `•••• ${partner.bank_account_number.slice(-4)}` : null], ['Branch', partner.bank_branch]]} />
            </Card>
          )}
        </div>
        <div className="space-y-6">
          <Card title="Profile completion">
            <div className="mb-4 flex items-center gap-4">
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="#E8EEF6" strokeWidth="3.5" /><circle cx="18" cy="18" r="15.9" fill="none" stroke="#2563EB" strokeWidth="3.5" strokeDasharray={`${done} 100`} strokeLinecap="round" /></svg>
              <span><b className="block text-lg text-ink">{done}% complete</b><span className="text-sm text-muted">{listing.status === 'live' ? 'Your listing is live on Mountain Planet.' : 'Your listing is paused.'}</span></span>
            </div>
            <ul className="space-y-2.5">{checks.map((c) => <li key={c.text} className="flex items-center gap-2.5 text-sm">{c.ok ? <CircleCheck className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-slate-300" />}<span className={c.ok ? 'text-ink' : 'text-ink-soft'}>{c.text}</span></li>)}</ul>
          </Card>
          <Card title="Property identification">
            <Readonly rows={[['Partner ID', `#MP-${partner.id.slice(0, 6).toUpperCase()}`], ['Classification', listing.kind === 'homestay' ? 'Homestay' : `Hotel${listing.star_rating ? ` · ${listing.star_rating}★` : ''}`], ['Total capacity', `${(rooms ?? []).reduce((s, r) => s + r.units, 0)} rooms / ${rooms?.length ?? 0} categories`]]} />
            <div className="mt-3 flex items-center justify-between text-sm"><span className="text-muted">Verification status</span><Pill tone="green">✓ Verified partner</Pill></div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Readonly({ rows }: { rows: [string, string | null | undefined][] }) {
  return <dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold text-ink">{v || '—'}</dd></div>)}</dl>;
}

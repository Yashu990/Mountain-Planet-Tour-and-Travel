import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, FileText, Trash2, CheckCircle2, Circle, Loader2, AlertTriangle, Eye } from 'lucide-react';
import {
  saveApplication, submitApplication, listDocs, uploadDoc, removeDoc, docLink, requiredDocs, DOC_LABELS,
  type Partner, type PartnerEdit, type PartnerKind, type PartnerDoc, type DocType,
} from '../../lib/partner';
import { errorText } from '../../lib/supabase';
import { Field, Box, inputCls } from './ui';
import CancelApplication from './CancelApplication';

/** Application editor for draft / rejected partners: details, payout, documents, agreement, submit. */
export default function PartnerApplication({ partner, onChange, onCancelled }: { partner: Partner; onChange: () => void; onCancelled: () => void }) {
  const [form, setForm] = useState<PartnerEdit>(() => ({ ...partner }));
  const [docs, setDocs] = useState<PartnerDoc[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [agree, setAgree] = useState(false);
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();
  const [changingKind, setChangingKind] = useState(false);
  const changeKind = async (kind: PartnerKind) => {
    setChangingKind(true); setError('');
    try { await saveApplication(partner.id, { ...form, kind }); onChange(); } catch (e) { setError(errorText(e)); } finally { setChangingKind(false); }
  };

  const loadDocs = () => listDocs(partner.id).then(setDocs).catch((e) => setError(errorText(e)));
  useEffect(() => {
    let alive = true;
    listDocs(partner.id).then((d) => alive && setDocs(d)).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [partner.id]);

  const set = (k: keyof PartnerEdit) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: k === 'rooms_count' ? (e.target.value ? Number(e.target.value) : null) : e.target.value }));
  const val = (k: keyof PartnerEdit) => (form[k] ?? '') as string | number;

  const save = async (exit = false) => {
    setError(''); setSaved(''); setSaving(true);
    try {
      await saveApplication(partner.id, form);
      if (exit) { navigate('/'); return; }
      setSaved('Saved. You can come back any time from Partner with us.');
    } catch (e) { setError(errorText(e)); } finally { setSaving(false); }
  };

  const need = requiredDocs(partner.kind);
  const has = (types: DocType[]) => !!docs?.some((d) => types.includes(d.doc_type));
  const missing = [
    ...(!form.phone ? ['Phone number'] : []), ...(!form.city ? ['City'] : []), ...(!form.address ? ['Address'] : []),
    ...(!form.bank_name || !form.bank_account_name || !form.bank_account_number ? ['Bank details'] : []),
    ...need.filter((n) => !has(n.types)).map((n) => n.label),
  ];

  const send = async () => {
    setError('');
    if (missing.length) { setError(`Still needed: ${missing.join(', ')}.`); return; }
    if (!agree) { setError('Please accept the partner agreement.'); return; }
    setSending(true);
    try { await saveApplication(partner.id, form); await submitApplication(); onChange(); } catch (e) { setError(errorText(e)); setSending(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        {partner.status === 'rejected' && (
          <div className="flex gap-3 rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
            <AlertTriangle className="h-6 w-6 shrink-0 text-amber-700" />
            <div><b className="text-ink">Changes needed</b><p className="mt-1 text-ink-soft">{partner.review_note || 'Please check your details and documents, then send again.'}</p></div>
          </div>
        )}

        <Box title="1. Business details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type of business">
              <select className={inputCls} value={partner.kind} disabled={changingKind} onChange={(e) => changeKind(e.target.value as PartnerKind)}>
                <option value="hotel">Hotel or lodge</option><option value="homestay">Homestay</option><option value="cab">Car / transport</option><option value="trek">Trekking team</option>
              </select>
            </Field>
            <Field label="Business name"><input className={inputCls} value={val('business_name')} onChange={set('business_name')} maxLength={120} /></Field>
            <Field label="Owner name"><input className={inputCls} value={val('owner_name')} onChange={set('owner_name')} maxLength={120} /></Field>
            <Field label="Phone"><input className={inputCls} value={val('phone')} onChange={set('phone')} inputMode="tel" maxLength={30} placeholder="+977 98..." /></Field>
            <Field label="WhatsApp (optional)"><input className={inputCls} value={val('whatsapp')} onChange={set('whatsapp')} inputMode="tel" maxLength={30} /></Field>
            <Field label="Email"><input className={inputCls} value={val('email')} onChange={set('email')} type="email" maxLength={160} /></Field>
            <Field label="City"><input className={inputCls} value={val('city')} onChange={set('city')} maxLength={80} placeholder="e.g. Pokhara" /></Field>
            <Field label="Address" wide><input className={inputCls} value={val('address')} onChange={set('address')} maxLength={240} /></Field>
            <Field label="PAN / VAT number"><input className={inputCls} value={val('pan_vat')} onChange={set('pan_vat')} maxLength={40} /></Field>
            {(partner.kind === 'hotel' || partner.kind === 'homestay') && (
              <Field label="Number of rooms"><input className={inputCls} value={val('rooms_count')} onChange={set('rooms_count')} type="number" min={1} max={2000} /></Field>
            )}
            <Field label="About your business" wide><textarea className={`${inputCls} h-28 py-3`} value={val('about')} onChange={set('about')} maxLength={2000} /></Field>
          </div>
        </Box>

        <Box title="2. Where should we send your payments?">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank name"><input className={inputCls} value={val('bank_name')} onChange={set('bank_name')} maxLength={120} /></Field>
            <Field label="Branch (optional)"><input className={inputCls} value={val('bank_branch')} onChange={set('bank_branch')} maxLength={120} /></Field>
            <Field label="Account name"><input className={inputCls} value={val('bank_account_name')} onChange={set('bank_account_name')} maxLength={120} /></Field>
            <Field label="Account number"><input className={inputCls} value={val('bank_account_number')} onChange={set('bank_account_number')} maxLength={40} /></Field>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button type="button" onClick={() => save()} disabled={saving} className="rounded-xl bg-[#1A5FA8] px-5 py-2.5 font-bold text-white hover:bg-[#164f8d] disabled:opacity-60">{saving ? 'Saving…' : 'Save details'}</button>
            {saved && <span className="text-sm font-semibold text-emerald-700">{saved}</span>}
          </div>
        </Box>

        <Box title="3. Documents" sub="JPG, PNG, WebP or PDF, up to 10 MB each. Only you and our review team can see them.">
          {!docs ? <Loader2 className="h-6 w-6 animate-spin text-[#1A5FA8]" /> : (
            <ul className="space-y-3">
              {(Object.keys(DOC_LABELS) as DocType[]).map((t) => (
                <DocRow key={t} type={t} partnerId={partner.id} docs={docs.filter((d) => d.doc_type === t)} required={need.some((n) => n.types.includes(t))} onChange={loadDocs} onError={setError} />
              ))}
            </ul>
          )}
        </Box>
      </div>

      <aside className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-ink">4. Send your application</h2>
        <ul className="space-y-2 text-sm">
          {[['Phone, city and address', !!(form.phone && form.city && form.address)], ['Bank details', !!(form.bank_name && form.bank_account_name && form.bank_account_number)],
            ...need.map((n) => [n.label, has(n.types)] as [string, boolean])].map(([l, ok]) => (
            <li key={l as string} className="flex items-start gap-2">{ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className="h-5 w-5 shrink-0 text-line" />}<span className={ok ? 'text-ink' : 'text-muted'}>{l}</span></li>
          ))}
        </ul>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#1A5FA8]" />
          <span>I agree to the <Link to="/faq" className="font-semibold text-[#1A5FA8] underline">partner terms</Link>: {partner.commission_pct}% commission on confirmed bookings, and I will reply to booking requests within 2 hours.</span>
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <button type="button" onClick={send} disabled={sending} className="w-full rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] py-3 font-bold text-white disabled:opacity-60">{sending ? 'Sending…' : 'Send for review'}</button>
        <button type="button" onClick={() => save(true)} disabled={saving} className="w-full rounded-xl py-3 font-semibold text-ink ring-1 ring-line hover:bg-[#F5F8FB] disabled:opacity-60">{saving ? 'Saving…' : 'Save and finish later'}</button>
        <div className="border-t border-dashed border-line pt-4"><CancelApplication partner={partner} onDone={onCancelled} /></div>
      </aside>
    </div>
  );
}

function DocRow({ type, partnerId, docs, required, onChange, onError }: { type: DocType; partnerId: string; docs: PartnerDoc[]; required: boolean; onChange: () => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true); onError('');
    try { for (const f of files) await uploadDoc(partnerId, type, f); } catch (x) { onError(errorText(x)); }
    setBusy(false); onChange();
  };
  const view = async (d: PartnerDoc) => { try { window.open(await docLink(d), '_blank', 'noopener'); } catch (x) { onError(errorText(x)); } };
  const del = async (d: PartnerDoc) => { try { await removeDoc(d); onChange(); } catch (x) { onError(errorText(x)); } };
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-ink">{DOC_LABELS[type]} {required && <span className="ml-1 rounded bg-[#EEF6FD] px-1.5 py-0.5 text-[11px] font-bold text-[#1A5FA8]">Needed</span>}</span>
        <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ring-[#1A5FA8]/40 ${busy ? 'opacity-60' : 'text-[#1A5FA8] hover:bg-[#EEF6FD]'}`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {busy ? 'Uploading…' : 'Upload'}
          <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,application/pdf" multiple={type === 'property_photo' || type === 'other'} onChange={pick} disabled={busy} />
        </label>
      </div>
      {docs.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-2 text-sm text-ink-soft">
              <FileText className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1 truncate">{d.file_name || 'File'}</span>
              <button type="button" onClick={() => view(d)} aria-label="View" className="rounded p-1 hover:bg-[#EEF6FD]"><Eye className="h-4 w-4" /></button>
              <button type="button" onClick={() => del(d)} aria-label="Remove" className="rounded p-1 text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

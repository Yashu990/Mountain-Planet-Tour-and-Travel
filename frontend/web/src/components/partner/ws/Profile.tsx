import { useRef, useState } from 'react';
import { Eye, Check, CircleDashed, BadgeCheck, Images, ShieldCheck, Star, Upload, Maximize2, CircleCheck } from 'lucide-react';
import { supabase, errorText } from '../../../lib/supabase';
import { uploadListingPhoto, type Listing } from '../../../lib/partner';
import { useWs } from './data';
import { Btn, Card, Field, Kpi, KpiRow, PageHeader, Pill, Tabs, inputCls, money } from './kit';

type Brand = { logo_url?: string | null; logo_wide_url?: string | null; logo_dark_url?: string | null; tagline?: string | null; short_bio?: string | null };
type Tab = 'logos' | 'cover' | 'content';
const LOGOS: { key: keyof Brand; title: string; size: string; dark?: boolean; wide?: boolean }[] = [
  { key: 'logo_url', title: 'Square emblem / avatar', size: '512 × 512 px · PNG (transparent)' },
  { key: 'logo_wide_url', title: 'Horizontal wordmark', size: '1200 × 360 px · PNG / JPG', wide: true },
  { key: 'logo_dark_url', title: 'Dark-background logo', size: '512 × 512 px · PNG (white or gold)', dark: true },
];

async function saveBrand(slug: string, row: Partial<Brand & Pick<Listing, 'name' | 'images'>>) {
  if (!supabase) throw new Error('Accounts are not switched on.');
  const { error } = await supabase.from('stays').update(row).eq('slug', slug);
  if (error) throw error;
}

export default function Profile() {
  const { listing, partner, reviews, reloadListing } = useWs();
  const b = listing as Listing & Brand;
  const [tab, setTab] = useState<Tab>('logos');
  const [name, setName] = useState(listing.name);
  const [tagline, setTagline] = useState(b.tagline ?? '');
  const [bio, setBio] = useState(b.short_bio ?? '');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [full, setFull] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const target = useRef<keyof Brand | 'cover'>('logo_url');

  const run = async (label: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(label); setError(''); setMsg('');
    try { await fn(); await reloadListing(); setMsg(ok); } catch (e) { setError(errorText(e)); } finally { setBusy(''); }
  };
  const pick = (k: keyof Brand | 'cover') => { target.current = k; fileRef.current?.click(); };
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const k = target.current;
    await run(String(k), async () => {
      const url = await uploadListingPhoto(file);
      if (k === 'cover') await saveBrand(listing.slug, { images: [url, ...listing.images].slice(0, 20) });
      else await saveBrand(listing.slug, { [k]: url });
    }, k === 'cover' ? 'New cover image saved.' : 'Logo saved.');
  };

  const logos = LOGOS.filter((l) => b[l.key]).length;
  const checks = [!!b.logo_url, !!b.logo_wide_url, !!b.logo_dark_url, !!b.tagline, (b.short_bio ?? '').length >= 40, (listing.images?.length ?? 0) >= 5, (listing.description?.length ?? 0) >= 150];
  const done = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const rating = reviews && reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  return (
    <div>
      <PageHeader title="Profile & Logo Settings" sub="Manage your property’s public profile, brand logos, cover image and identity on Mountain Planet."
        actions={<><a href={`/book/${listing.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"><Eye className="h-4 w-4" /> View public listing</a>
          <Btn primary icon={Check} disabled={!!busy} onClick={() => { if (name.trim().length < 2) return setError('Please enter the property name.'); void run('save', () => saveBrand(listing.slug, { name: name.trim(), tagline: tagline.trim() || null, short_bio: bio.trim() || null }), 'Profile saved — it is live on your public listing.'); }}>{busy === 'save' ? 'Saving…' : 'Save changes'}</Btn></>} />
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onFile} />
      <KpiRow>
        <Kpi I={CircleDashed} label="Profile completeness" value={`${done}% complete`} valueSize="text-[24px]" note={done === 100 ? 'All brand assets added' : 'Add logos, tagline and photos'} />
        <Kpi I={BadgeCheck} label="Brand logo status" value={`${logos} of 3 logos`} valueSize="text-[24px]" note={LOGOS.filter((l) => b[l.key]).map((l) => l.title.split(' ')[0]).join(', ') || 'No logos uploaded yet'} />
        <Kpi I={Images} label="Property photos" value={`${listing.images?.length ?? 0} photos`} valueSize="text-[24px]" note={listing.images?.[0] ? 'Cover image set' : 'No cover image yet'} />
        <Kpi I={ShieldCheck} label="Brand verification" value={partner.status === 'approved' ? 'Verified identity' : 'Not verified'} valueSize="text-[24px]" note="Mountain Planet verified partner badge" />
      </KpiRow>
      {(msg || error) && <p className={`mb-5 rounded-lg px-4 py-3 text-sm font-semibold ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{error || msg}</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Tabs underline value={tab} onChange={setTab} tabs={[{ id: 'logos', label: 'Brand identity & logos' }, { id: 'cover', label: 'Hero cover image' }, { id: 'content', label: 'Profile content' }]} />
          {tab === 'logos' && (
            <Card title={<span>Official brand logos<span className="mt-1 block text-sm font-normal text-muted">Your logos appear on your listing page and booking confirmations.</span></span>}>
              <div className="grid gap-5 md:grid-cols-3">
                {LOGOS.map((l) => {
                  const src = b[l.key] as string | null | undefined;
                  return (
                    <div key={l.key}>
                      <div className={`grid h-32 place-items-center overflow-hidden rounded-xl border border-line ${l.dark ? 'bg-[#0F172A]' : 'bg-[#F7F9FC]'}`}>
                        {src ? <img src={src} alt={l.title} className={`${l.wide ? 'max-h-20 max-w-[90%]' : 'max-h-24 max-w-24'} object-contain`} /> : <span className={`text-sm ${l.dark ? 'text-white/60' : 'text-muted'}`}>No logo yet</span>}
                      </div>
                      <b className="mt-3 block text-[15px] text-ink">{l.title}</b>
                      <span className="text-sm text-muted">{l.size}</span>
                      <div className="mt-3 flex gap-2">
                        <button type="button" disabled={!!busy} onClick={() => pick(l.key)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-slate-50">{busy === l.key ? 'Uploading…' : src ? 'Replace logo' : 'Upload logo'}</button>
                        {src && <button type="button" disabled={!!busy} onClick={() => run('rm', () => saveBrand(listing.slug, { [l.key]: null }), 'Logo removed.')} className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700">Remove</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
          {tab === 'cover' && (
            <Card title={<span>Hero cover image & banner<span className="mt-1 block text-sm font-normal text-muted">The first photo of your listing — shown at the top of your public page and in search results.</span></span>}
              right={<div className="flex gap-2"><Btn icon={Upload} onClick={() => pick('cover')} disabled={!!busy}>{busy === 'cover' ? 'Uploading…' : 'Replace banner'}</Btn>{listing.images?.[0] && <Btn icon={Maximize2} onClick={() => setFull(true)}>View full size</Btn>}</div>}>
              {listing.images?.[0] ? <img src={listing.images[0]} alt="Cover" className="h-64 w-full rounded-xl object-cover" /> : <p className="rounded-xl bg-[#F7F9FC] p-10 text-center text-sm text-muted">No cover image yet.</p>}
              {(listing.images?.length ?? 0) > 1 && (
                <>
                  <h3 className="mb-2 mt-5 text-sm font-bold text-ink">Or choose another photo as the cover</h3>
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {listing.images.slice(1).map((src, i) => <button key={src} type="button" onClick={() => run('cover', () => saveBrand(listing.slug, { images: [src, ...listing.images.filter((_, k) => k !== i + 1)] }), 'Cover image changed.')} className="group relative aspect-[4/3] overflow-hidden rounded-lg"><img src={src} alt="" className="h-full w-full object-cover" /><span className="absolute inset-0 grid place-items-center bg-black/40 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100">Make cover</span></button>)}
                  </div>
                </>
              )}
              {full && listing.images?.[0] && <button type="button" onClick={() => setFull(false)} className="fixed inset-0 z-[95] grid place-items-center bg-black/80 p-6"><img src={listing.images[0]} alt="Cover full size" className="max-h-full max-w-full rounded-lg" /></button>}
            </Card>
          )}
          {tab === 'content' && (
            <Card title="Profile content">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Official property brand name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} /></Field>
                <Field label="Brand tagline / hook"><input className={inputCls} value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={80} placeholder="e.g. Lakeside calm with Annapurna views" /></Field>
                <Field label={`Short public brand bio (${bio.length}/250)`} wide><textarea rows={4} className={`${inputCls} h-auto py-2.5`} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={250} placeholder="Two or three sentences guests see first." /></Field>
              </div>
              <p className="mt-3 text-sm text-muted">The full description, policies and amenities are in Property Settings.</p>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title={<span>Guest-facing preview<span className="mt-1 block text-sm font-normal text-muted">How your property appears to travellers:</span></span>}>
            <div className="overflow-hidden rounded-xl border border-line">
              <div className="relative h-36 bg-[#EEF2F7]">{listing.images?.[0] && <img src={listing.images[0]} alt="" className="h-full w-full object-cover" />}
                {b.logo_url && <span className="absolute -bottom-7 left-4 grid h-16 w-16 place-items-center overflow-hidden rounded-xl border border-line bg-white shadow"><img src={b.logo_url} alt="" className="max-h-12 max-w-12 object-contain" /></span>}
              </div>
              <div className={`p-4 ${b.logo_url ? 'pt-9' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><b className="block truncate text-[17px] text-ink">{name || listing.name}</b>
                    {rating != null ? <p className="mt-0.5 flex items-center gap-1 text-sm text-ink"><b>{rating.toFixed(1)}</b><Star className="h-4 w-4 fill-amber-400 text-amber-400" /><span className="text-muted">({reviews?.length} review{reviews?.length === 1 ? '' : 's'})</span></p> : <p className="mt-0.5 text-sm text-muted">New on Mountain Planet</p>}
                    <p className="mt-0.5 text-sm text-muted">{listing.kind === 'homestay' ? 'Homestay' : `Hotel${listing.star_rating ? ` · ${listing.star_rating}★` : ''}`} · {listing.city}</p>
                  </div>
                  {listing.price_from_npr ? <span className="shrink-0 text-right text-sm text-muted">Rooms from<b className="block text-lg text-ink">{money(listing.price_from_npr)}</b>/ night</span> : null}
                </div>
                {tagline && <p className="mt-2 text-sm italic text-ink-soft">{tagline}</p>}
                <span className="mt-3 inline-flex"><Pill tone="green"><CircleCheck className="mr-1 h-3.5 w-3.5" /> Mountain Planet verified partner</Pill></span>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">Preview updates as you type; changes go live when you save.</p>
          </Card>
          <Card title="Asset requirements">
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
              <li>PNG, JPG or WebP format</li><li>Transparent background works best for logos</li><li>Square logo: at least 400 × 400 px</li><li>Cover image: landscape, at least 1600 px wide</li><li>Maximum 5 MB per file</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

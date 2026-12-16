import { useMemo, useState } from 'react';
import { Building2, CircleCheck, BedDouble, Ban, Plus, Search, Trash2, ImagePlus, Loader2 } from 'lucide-react';
import { addRoom, deleteRoom, updateRoom, uploadListingPhoto, type RoomInput } from '../../../lib/partner';
import { errorText } from '../../../lib/supabase';
import { useWs } from './data';
import { Bar, Btn, Card, Drawer, Empty, Field, Kpi, KpiRow, PageHeader, Pill, Select, Td, Th, inputCls, money, shift, today } from './kit';

const ROOM_AMENITIES = ['Attached bathroom', 'Hot shower', 'Balcony', 'Mountain view', 'Lake view', 'TV', 'Heater', 'Air conditioning', 'Kettle', 'Desk', 'Wardrobe', 'Wi-Fi'];
const EMPTY: RoomInput = { name: '', description: '', max_guests: 2, beds: '1 double bed', units: 1, price_npr: 3000, breakfast_included: false, amenities: [], images: [] };

export default function Inventory() {
  const { rooms, cal, listing } = useWs();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [edit, setEdit] = useState<{ id?: string; r: RoomInput } | null>(null);
  const t = today();

  const info = useMemo(() => (rooms ?? []).map((r) => {
    const days = cal.get(r.id) ?? [];
    const tonight = days.find((d) => d.day === t);
    let b = 0, u = 0;
    for (const d of days) if (d.day >= t && d.day <= shift(t, 29) && !d.closed) { b += Math.min(d.booked, d.units); u += d.units; }
    const freeTonight = tonight ? (tonight.closed ? 0 : Math.max(0, tonight.units - tonight.booked)) : r.units;
    const state = tonight?.closed ? 'closed' : freeTonight === 0 ? 'sold' : freeTonight <= 1 && r.units > 1 ? 'low' : 'active';
    return { r, booked30: b, units30: u, pct: u ? Math.round((b / u) * 100) : 0, occTonight: tonight ? Math.min(tonight.booked, tonight.units) : 0, freeTonight, closedTonight: !!tonight?.closed, state };
  }), [rooms, cal, t]);
  const total = info.reduce((s, x) => s + x.r.units, 0);
  const free = info.reduce((s, x) => s + x.freeTonight, 0);
  const occ = info.reduce((s, x) => s + x.occTonight, 0);
  const closed = info.filter((x) => x.closedTonight).reduce((s, x) => s + x.r.units, 0);
  const list = info.filter((x) => (status === 'all' || x.state === status) && (!q.trim() || x.r.name.toLowerCase().includes(q.trim().toLowerCase())));

  return (
    <div>
      <PageHeader title="Room Inventory" sub="Manage room categories, unit availability and room status." actions={<Btn primary icon={Plus} onClick={() => setEdit({ r: { ...EMPTY } })}>Add room type</Btn>} />
      <KpiRow>
        <Kpi I={Building2} label="Total rooms" value={total} note={`${info.length} room categor${info.length === 1 ? 'y' : 'ies'}`} />
        <Kpi I={CircleCheck} tone="text-emerald-600" label="Available tonight" value={free} note="Ready for check-in" />
        <Kpi I={BedDouble} label="Occupied tonight" value={occ} note={`${total ? ((occ / total) * 100).toFixed(1) : '0.0'}% current occupancy`} />
        <Kpi I={Ban} tone="text-amber-600" label="Closed tonight" value={closed} note="Stop-sell / out of service" />
      </KpiRow>
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 px-5 py-5 sm:px-6">
          <span className="rounded-lg bg-[#F1F4F8] px-3.5 py-1.5 text-[14.5px] font-medium text-[#2563EB]">All room types ({info.length})</span>
          <label className="relative ml-auto min-w-[220px]"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search room type…" className={`${inputCls} pl-9`} /></label>
          <Select label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'low', label: 'Low stock' }, { value: 'sold', label: 'Sold out' }, { value: 'closed', label: 'Closed' }]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px]">
            <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Room type</Th><Th>Capacity</Th><Th>Base rate</Th><Th>Availability (next 30 days)</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
            <tbody>
              {list.map(({ r, booked30, units30, pct, freeTonight, state }) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <Td><div className="flex items-center gap-4"><img src={r.images?.[0] || listing.images?.[0] || '/img/pokhara.jpg'} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover" /><span><b className="block text-[15.5px] font-semibold text-ink">{r.name}</b><span className="text-muted">{r.beds || 'Beds not set'} · Max {r.max_guests} guest{r.max_guests === 1 ? '' : 's'}{r.breakfast_included ? ' · Breakfast' : ''}</span></span></div></Td>
                  <Td className="text-ink">{r.max_guests} Guests</Td>
                  <Td className="whitespace-nowrap text-ink">{money(r.price_npr)} / night</Td>
                  <Td><div className="w-56"><div className="mb-1.5 flex justify-between text-sm"><b className="font-semibold text-ink">{booked30}/{units30} booked</b><span className={state === 'low' ? 'font-semibold text-amber-600' : 'text-ink-soft'}>{pct}%</span></div><Bar value={pct} tone={state === 'low' ? 'amber' : state === 'sold' ? 'red' : 'blue'} /><span className="mt-1 block text-sm text-muted">{r.units} room{r.units === 1 ? '' : 's'} · {freeTonight} free tonight</span></div></Td>
                  <Td>{state === 'active' ? <Pill tone="green">Active</Pill> : state === 'low' ? <Pill tone="amber">Low stock</Pill> : state === 'sold' ? <Pill tone="red">Sold out</Pill> : <Pill tone="slate">Closed</Pill>}</Td>
                  <Td right><button type="button" onClick={() => setEdit({ id: r.id, r: { name: r.name, description: r.description, max_guests: r.max_guests, beds: r.beds, units: r.units, price_npr: r.price_npr, breakfast_included: r.breakfast_included, amenities: r.amenities ?? [], images: r.images ?? [] } })} className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4FD8]">Edit</button></Td>
                </tr>
              ))}
            </tbody>
          </table>
          {rooms && list.length === 0 && <Empty>{info.length ? 'No room types match.' : 'No room types yet. Add your first room type.'}</Empty>}
          {!rooms && <Empty>Loading…</Empty>}
        </div>
      </Card>
      <RoomDrawer edit={edit} onClose={() => setEdit(null)} />
    </div>
  );
}

function RoomDrawer({ edit, onClose }: { edit: { id?: string; r: RoomInput } | null; onClose: () => void }) {
  const { listing, rooms, reloadRooms, reloadListing } = useWs();
  const [r, setR] = useState<RoomInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const cur = r ?? edit?.r ?? null;
  if (!edit || !cur) return null;
  const set = <K extends keyof RoomInput>(k: K, v: RoomInput[K]) => setR({ ...cur, [k]: v });
  const close = () => { setR(null); setError(''); onClose(); };
  const addPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 10 - cur.images.length);
    e.target.value = '';
    if (!files.length) return;
    setUploading(true); setError('');
    try {
      const urls: string[] = [];
      for (const f of files) urls.push(await uploadListingPhoto(f));
      setR({ ...cur, images: [...cur.images, ...urls].slice(0, 10) });
    } catch (x) { setError(errorText(x)); } finally { setUploading(false); }
  };
  const save = async () => {
    if (cur.name.trim().length < 2) return setError('Please give the room a name.');
    if (cur.price_npr < 100) return setError('Price must be at least NPR 100.');
    setBusy(true); setError('');
    try {
      const row = { ...cur, name: cur.name.trim(), description: cur.description?.trim() || null, beds: cur.beds?.trim() || null };
      if (edit.id) await updateRoom(edit.id, row); else await addRoom(listing.slug, row, rooms?.length ?? 0);
      await Promise.all([reloadRooms(), reloadListing()]); close();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!edit.id || !window.confirm('Delete this room type? Existing bookings stay.')) return;
    setBusy(true);
    try { await deleteRoom(edit.id); await Promise.all([reloadRooms(), reloadListing()]); close(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Drawer open title={edit.id ? 'Edit room type' : 'Add room type'} onClose={close}
      footer={<div className="flex flex-wrap items-center gap-2">{error && <p className="w-full text-sm font-semibold text-red-700">{error}</p>}<Btn primary onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save room type'}</Btn><Btn onClick={close}>Cancel</Btn>{edit.id && <span className="ml-auto"><Btn danger icon={Trash2} onClick={del} disabled={busy}>Delete</Btn></span>}</div>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Room name" wide><input className={inputCls} value={cur.name} onChange={(e) => set('name', e.target.value)} maxLength={80} placeholder="e.g. Deluxe Mountain View" /></Field>
        <Field label="Beds"><input className={inputCls} value={cur.beds ?? ''} onChange={(e) => set('beds', e.target.value)} maxLength={80} /></Field>
        <Field label="Max guests per room"><input type="number" min={1} max={20} className={inputCls} value={cur.max_guests} onChange={(e) => set('max_guests', Number(e.target.value))} /></Field>
        <Field label="Base rate per night (NPR)"><input type="number" min={100} className={inputCls} value={cur.price_npr} onChange={(e) => set('price_npr', Number(e.target.value))} /></Field>
        <Field label="Rooms of this type"><input type="number" min={1} max={500} className={inputCls} value={cur.units} onChange={(e) => set('units', Number(e.target.value))} /></Field>
        <label className="flex items-center gap-2 text-sm font-medium text-ink sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-[#2563EB]" checked={cur.breakfast_included} onChange={(e) => set('breakfast_included', e.target.checked)} /> Breakfast included</label>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-[13.5px] font-medium text-ink-soft">Room photos ({cur.images.length}/10) · the first photo is the main one</span>
          <div className="grid grid-cols-3 gap-2.5">
            {cur.images.map((src, i) => (
              <div key={src} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-[#EEF2F7]">
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-ink">Main</span>}
                <span className="absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                  {i > 0 && <button type="button" onClick={() => set('images', [src, ...cur.images.filter((_, k) => k !== i)])} className="rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-ink">Make main</button>}
                  <button type="button" onClick={() => set('images', cur.images.filter((_, k) => k !== i))} aria-label="Remove photo" className="rounded bg-white/95 p-1 text-red-700"><Trash2 className="h-3 w-3" /></button>
                </span>
              </div>
            ))}
            {cur.images.length < 10 && (
              <label className={`grid aspect-[4/3] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-center text-xs font-semibold text-ink-soft hover:border-[#2563EB] hover:text-[#2563EB] ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
                <span className="flex flex-col items-center gap-1">{uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}{uploading ? 'Uploading…' : 'Add photos'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={addPhotos} disabled={uploading} />
              </label>
            )}
          </div>
          <span className="mt-1.5 block text-xs text-muted">JPG, PNG or WebP, up to 5 MB each. Photos are saved with the room when you press Save.</span>
        </div>
        <Field label="Description (optional)" wide><textarea rows={3} className={`${inputCls} h-auto py-2`} value={cur.description ?? ''} onChange={(e) => set('description', e.target.value)} maxLength={1000} /></Field>
        <div className="sm:col-span-2"><span className="mb-1.5 block text-[13.5px] font-medium text-ink-soft">Room amenities</span><div className="flex flex-wrap gap-2">{ROOM_AMENITIES.map((a) => { const on = cur.amenities.includes(a); return <button key={a} type="button" onClick={() => set('amenities', on ? cur.amenities.filter((x) => x !== a) : [...cur.amenities, a])} className={`rounded-full px-3 py-1.5 text-sm ring-1 ${on ? 'bg-[#2563EB] text-white ring-[#2563EB]' : 'bg-white text-ink ring-line'}`}>{a}</button>; })}</div></div>
      </div>
      <p className="mt-5 text-xs text-muted">Change prices or close single dates in Rates & Availability.</p>
    </Drawer>
  );
}

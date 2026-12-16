import { useMemo, useState } from 'react';
import { Tag, CircleDot, DollarSign, Lock, ChevronLeft, ChevronRight, CalendarDays, Plus, Info } from 'lucide-react';
import { setRoomDays } from '../../../lib/partner';
import { errorText } from '../../../lib/supabase';
import { useWs } from './data';
import { Btn, Card, Drawer, Field, Kpi, KpiRow, PageHeader, Select, at, diff, fmt, fmtY, inputCls, money, pct, shift, today } from './kit';

const monday = (s: string) => shift(s, -((at(s).getDay() + 6) % 7));

export default function Rates() {
  const { rooms, cal, reloadRooms, reloadListing } = useWs();
  const t = today();
  const [start, setStart] = useState(() => monday(t));
  const [len, setLen] = useState(7);
  const [roomFilter, setRoomFilter] = useState('all');
  const [sel, setSel] = useState<{ room: string; day: string }[]>([]);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [bulk, setBulk] = useState(false);
  const days = Array.from({ length: len }, (_, i) => shift(start, i));
  const byRoom = useMemo(() => new Map([...cal.entries()].map(([id, d]) => [id, new Map(d.map((x) => [x.day, x]))])), [cal]);
  const shown = (rooms ?? []).filter((r) => roomFilter === 'all' || r.id === roomFilter);

  // KPIs
  const todayFree = (rooms ?? []).reduce((s, r) => { const d = byRoom.get(r.id)?.get(t); return s + (d ? (d.closed ? 0 : Math.max(0, d.units - d.booked)) : r.units); }, 0);
  const totalUnits = (rooms ?? []).reduce((s, r) => s + r.units, 0);
  const avgRate = (from: string) => { let sum = 0, n = 0; for (const r of rooms ?? []) for (let i = 0; i < 7; i++) { const d = byRoom.get(r.id)?.get(shift(from, i)); if (d && !d.closed) { sum += d.price_npr; n++; } } return n ? sum / n : 0; };
  const adr7 = avgRate(t), adrPrev = avgRate(shift(t, -7));
  const weekCells = shown.flatMap((r) => days.map((d) => byRoom.get(r.id)?.get(d))).filter(Boolean);
  const closedCount = weekCells.filter((d) => d!.closed).length;
  const specialCount = weekCells.filter((d) => d!.special && !d!.closed).length;

  const isSel = (room: string, day: string) => sel.some((x) => x.room === room && x.day === day);
  const toggle = (room: string, day: string) => { if (day < t) return; setSel((s) => (isSel(room, day) ? s.filter((x) => !(x.room === room && x.day === day)) : [...s, { room, day }])); };
  const apply = async (change: { closed?: boolean; price?: number; resetPrice?: boolean }, cells = sel) => {
    if (!cells.length) return;
    setBusy(true); setError('');
    try {
      const groups = new Map<string, string[]>();
      for (const c of cells) groups.set(c.room, [...(groups.get(c.room) ?? []), c.day]);
      for (const [room, ds] of groups) await setRoomDays(room, ds, change);
      setSel([]); setPrice(''); await Promise.all([reloadRooms(), reloadListing()]);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Rates & Availability" sub="Manage daily prices and room availability for every room category."
        actions={<>
          <div className="inline-flex h-10 items-center rounded-lg border border-line bg-white">
            <button type="button" aria-label="Previous" onClick={() => setStart(shift(start, -len))} disabled={shift(start, len) <= t} className="px-2.5 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
            <span className="inline-flex items-center gap-2 px-2 text-sm font-semibold text-ink"><CalendarDays className="h-4 w-4 text-muted" />{fmt(days[0])} – {fmtY(days[days.length - 1])}</span>
            <button type="button" aria-label="Next" onClick={() => setStart(shift(start, len))} className="px-2.5"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <Select label="View" value={String(len)} onChange={(v) => setLen(Number(v))} options={[{ value: '7', label: '7 days / weekly' }, { value: '14', label: '14 days' }]} />
          <Btn primary icon={Plus} onClick={() => setBulk(true)}>Bulk update rates & availability</Btn>
        </>} />
      <KpiRow>
        <Kpi I={Tag} label="Base rates" value={rooms?.length ? money(Math.min(...rooms.map((r) => r.price_npr))) : '–'} valueSize="text-[24px]" note={`from · ${rooms?.length ?? 0} room categor${rooms?.length === 1 ? 'y' : 'ies'}`} />
        <Kpi I={CircleDot} tone="text-emerald-600" label="Available rooms today" value={`${todayFree} rooms`} valueSize="text-[24px]" note={`${totalUnits - todayFree} of ${totalUnits} rooms booked or closed`} />
        <Kpi I={DollarSign} label="Avg. daily rate (next 7 days)" value={money(adr7)} valueSize="text-[24px]" delta={adrPrev ? pct(adr7, adrPrev) : null} deltaLabel="vs previous week" />
        <Kpi I={Lock} tone="text-amber-600" label="This view" value={`${closedCount} closed`} valueSize="text-[24px]" note={`${specialCount} day(s) with a special price`} />
      </KpiRow>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-5 text-sm text-ink-soft sm:px-6">
          <span className="rounded-lg bg-[#F1F4F8] px-3.5 py-1.5 text-[14.5px] font-medium text-[#2563EB]">Calendar grid</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-emerald-500" /> Available</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-amber-500" /> Low inventory (1–2)</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-red-500" /> Sold out / closed</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-violet-500" /> Special price</span>
          <span className="ml-auto"><Select label="Room" value={roomFilter} onChange={setRoomFilter} options={[{ value: 'all', label: 'All room categories' }, ...(rooms ?? []).map((r) => ({ value: r.id, label: r.name }))]} /></span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse">
            <thead><tr className="border-y border-line bg-[#F9FAFC]">
              <th className="w-64 px-5 py-3 text-left text-[14px] font-medium text-ink-soft sm:px-6">Room type & rates</th>
              {days.map((d) => { const we = [5, 6].includes(at(d).getDay()); return <th key={d} className={`border-l border-line px-2 py-3 text-center text-[13.5px] font-semibold ${we ? 'bg-amber-50 text-amber-800' : 'text-ink'} ${d === t ? 'ring-2 ring-inset ring-[#2563EB]/40' : ''}`}>{at(d).toLocaleDateString('en-GB', { weekday: 'short' })}<br /><span className="font-medium">{fmt(d)}</span></th>; })}
            </tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-line">
                  <td className="px-5 py-3 align-top sm:px-6"><div className="flex justify-between gap-2"><b className="text-[15px] text-ink">{r.name}</b><span className="whitespace-nowrap text-xs font-semibold text-ink-soft">{r.units} room{r.units === 1 ? '' : 's'}</span></div><p className="mt-1 text-[13px] leading-6 text-muted">Rooms available<br />Price per night<br />Base rate {money(r.price_npr)}</p></td>
                  {days.map((d) => {
                    const x = byRoom.get(r.id)?.get(d);
                    const past = d < t;
                    if (!x) return <td key={d} className="border-l border-line bg-slate-50 text-center text-xs text-muted">–</td>;
                    const free = Math.max(0, x.units - x.booked);
                    const state = x.closed ? 'closed' : free === 0 ? 'sold' : free <= 2 && x.units > 2 ? 'low' : 'ok';
                    const bg = past ? 'bg-slate-50 text-slate-400' : isSel(r.id, d) ? 'bg-[#2563EB] text-white' : state === 'ok' ? 'bg-emerald-50/70 text-emerald-800' : state === 'low' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700';
                    return (
                      <td key={d} className={`border-l border-line p-0 ${bg}`}>
                        <button type="button" disabled={past} onClick={() => toggle(r.id, d)} className="flex h-full min-h-[92px] w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-[13.5px]">
                          <span className="font-semibold">{x.closed ? 'Closed' : free === 0 ? '0 sold out' : `${free} available`}{state === 'low' && !isSel(r.id, d) ? ' ●' : ''}</span>
                          <span className={x.special && !isSel(r.id, d) ? 'font-bold text-violet-700' : ''}>{money(x.price_npr).replace('NPR ', 'NPR ')}</span>
                          <span className="text-xs opacity-80">{x.booked} booked</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!rooms && <p className="px-6 py-8 text-sm text-muted">Loading…</p>}
          {rooms && !rooms.length && <p className="px-6 py-8 text-sm text-muted">Add a room type in Room Inventory first.</p>}
        </div>
        {sel.length > 0 && (
          <div className="flex flex-wrap items-end gap-2 border-t border-line bg-[#F5F8FF] px-5 py-4 sm:px-6">
            <b className="w-full text-sm text-ink">{sel.length} cell(s) selected</b>
            <Btn danger onClick={() => apply({ closed: true })} disabled={busy}>Close (stop sell)</Btn>
            <Btn onClick={() => apply({ closed: false })} disabled={busy}>Open</Btn>
            <label className="text-sm"><span className="mb-1 block text-ink-soft">Price (NPR)</span><input type="number" min={100} value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputCls} w-36`} /></label>
            <Btn primary onClick={() => apply({ price: Number(price) })} disabled={busy || Number(price) < 100}>Set price</Btn>
            <Btn onClick={() => apply({ resetPrice: true })} disabled={busy}>Back to base rate</Btn>
            <button type="button" onClick={() => setSel([])} className="ml-auto text-sm font-semibold text-muted underline">Clear</button>
          </div>
        )}
        {error && <p className="border-t border-line px-6 py-3 text-sm font-semibold text-red-700">{error}</p>}
        <p className="flex items-center gap-2 border-t border-line bg-[#F5F8FF] px-5 py-3.5 text-sm text-[#1A4FA0] sm:px-6"><Info className="h-4 w-4" /> Prices and availability update live on the Mountain Planet website and app. Tap cells to select them.</p>
      </Card>
      <BulkDrawer open={bulk} onClose={() => setBulk(false)} apply={async (cells, change) => { await apply(change, cells); setBulk(false); }} busy={busy} />
    </div>
  );
}

function BulkDrawer({ open, onClose, apply, busy }: { open: boolean; onClose: () => void; apply: (cells: { room: string; day: string }[], change: { closed?: boolean; price?: number; resetPrice?: boolean }) => Promise<void>; busy: boolean }) {
  const { rooms } = useWs();
  const t = today();
  const [picked, setPicked] = useState<string[]>([]);
  const [from, setFrom] = useState(t);
  const [to, setTo] = useState(shift(t, 6));
  const [action, setAction] = useState<'price' | 'close' | 'open' | 'reset'>('price');
  const [price, setPrice] = useState('');
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [err, setErr] = useState('');
  const ids = picked.length ? picked : (rooms ?? []).map((r) => r.id);
  const go = async () => {
    if (from < t || to < from) return setErr('Choose a date range from today onwards.');
    if (diff(from, to) > 365) return setErr('Choose up to one year at a time.');
    if (action === 'price' && Number(price) < 100) return setErr('Price must be at least NPR 100.');
    setErr('');
    const days = Array.from({ length: diff(from, to) + 1 }, (_, i) => shift(from, i)).filter((d) => weekdays.includes(at(d).getDay()));
    await apply(ids.flatMap((room) => days.map((day) => ({ room, day }))), action === 'price' ? { price: Number(price) } : action === 'close' ? { closed: true } : action === 'open' ? { closed: false } : { resetPrice: true });
  };
  const W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <Drawer open={open} title="Bulk update rates & availability" onClose={onClose} footer={<div className="flex gap-2">{err && <p className="w-full text-sm font-semibold text-red-700">{err}</p>}<Btn primary onClick={go} disabled={busy}>{busy ? 'Updating…' : 'Apply update'}</Btn><Btn onClick={onClose}>Cancel</Btn></div>}>
      <div className="space-y-5">
        <div><span className="mb-1.5 block text-[13.5px] font-medium text-ink-soft">Room types (none ticked = all)</span><div className="space-y-2">{(rooms ?? []).map((r) => <label key={r.id} className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-[#2563EB]" checked={picked.includes(r.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r.id] : p.filter((x) => x !== r.id)))} />{r.name}</label>)}</div></div>
        <div className="grid grid-cols-2 gap-3"><Field label="From"><input type="date" min={t} value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} /></Field><Field label="To"><input type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} /></Field></div>
        <div><span className="mb-1.5 block text-[13.5px] font-medium text-ink-soft">Days of the week</span><div className="flex flex-wrap gap-1.5">{W.map((w, i) => { const on = weekdays.includes(i); return <button key={w} type="button" onClick={() => setWeekdays((x) => (on ? x.filter((y) => y !== i) : [...x, i]))} className={`h-9 w-12 rounded-lg text-sm font-semibold ring-1 ${on ? 'bg-[#2563EB] text-white ring-[#2563EB]' : 'bg-white text-ink ring-line'}`}>{w}</button>; })}</div></div>
        <div><span className="mb-1.5 block text-[13.5px] font-medium text-ink-soft">Change</span><div className="grid grid-cols-2 gap-2">{([['price', 'Set price'], ['reset', 'Back to base rate'], ['close', 'Close (stop sell)'], ['open', 'Open dates']] as const).map(([k, l]) => <button key={k} type="button" onClick={() => setAction(k)} className={`rounded-lg px-3 py-2.5 text-sm font-semibold ring-1 ${action === k ? 'bg-[#EAF2FC] text-[#2563EB] ring-[#2563EB]' : 'bg-white text-ink ring-line'}`}>{l}</button>)}</div></div>
        {action === 'price' && <Field label="Price per night (NPR)"><input type="number" min={100} value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} /></Field>}
      </div>
    </Drawer>
  );
}

import { useEffect, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { errorText } from '../../lib/supabase';

/** Loads a list and reloads it when `deps` change or `reload()` is called. */
export function useList<T>(load: () => Promise<T[]>, deps: unknown[]) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    load().then((r) => { if (alive) { setRows(r); setError(''); } }).catch((e) => { if (alive) { setError(errorText(e)); setRows([]); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { rows, error, setError, reload: () => setTick((n) => n + 1) };
}

export function Filters<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={value === o}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold capitalize ring-1 transition ${value === o ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : 'bg-white text-ink ring-line hover:ring-[#2A86D6]/50'}`}>{o}</button>
      ))}
    </div>
  );
}

export function Panel({ title, tools, error, loading, empty, children }: { title: string; tools?: ReactNode; error?: string; loading: boolean; empty: boolean; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold text-ink">{title}</h2>{tools}</div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      {loading ? <Loader2 className="h-7 w-7 animate-spin text-[#1A5FA8]" /> : empty ? <p className="text-muted">Nothing here.</p> : children}
    </section>
  );
}

const TONES: Record<string, string> = {
  requested: 'bg-amber-100 text-amber-800', new: 'bg-amber-100 text-amber-800', submitted: 'bg-amber-100 text-amber-800', pending: 'bg-amber-100 text-amber-800',
  quoted: 'bg-sky-100 text-sky-800', replied: 'bg-sky-100 text-sky-800', accepted: 'bg-indigo-100 text-indigo-800', draft: 'bg-slate-100 text-slate-700',
  paid: 'bg-emerald-100 text-emerald-800', confirmed: 'bg-emerald-100 text-emerald-800', approved: 'bg-emerald-100 text-emerald-800', live: 'bg-emerald-100 text-emerald-800', booked: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-slate-200 text-slate-800', closed: 'bg-slate-200 text-slate-800', paused: 'bg-slate-200 text-slate-800',
  cancelled: 'bg-red-100 text-red-800', rejected: 'bg-red-100 text-red-800', suspended: 'bg-red-100 text-red-800', declined: 'bg-red-100 text-red-800',
};
export const Badge = ({ s }: { s: string }) => <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold capitalize ${TONES[s] ?? 'bg-slate-100 text-slate-700'}`}>{s}</span>;

export const when = (d: string) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const day = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');

export const btn = {
  primary: 'inline-flex items-center gap-1.5 rounded-lg bg-[#1A5FA8] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#164f8d] disabled:opacity-60',
  ok: 'inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60',
  danger: 'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-bold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-60',
  plain: 'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-[#F5F8FB] disabled:opacity-60',
};

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid grid-cols-[130px_1fr] gap-2 py-1 text-sm"><span className="text-muted">{label}</span><span className="min-w-0 break-words text-ink">{children || '–'}</span></div>;
}

/* Admin dashboard building blocks: the partner-extranet kit in the Mountain Planet red (newdegine.md). */
import { useEffect, type ReactNode } from 'react';
import { ArrowUpRight, ArrowDownRight, X, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import type { PartnerBooking } from '../../../lib/partner';

/* ---------------------------------------------------------------- dates & money */
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const at = (s: string) => new Date(`${s}T00:00:00`);
export const today = () => iso(new Date());
export const shift = (s: string, n: number) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 864e5);
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => at(s).toLocaleDateString('en-GB', o);
export const fmtY = (s: string) => fmt(s, { day: 'numeric', month: 'short', year: 'numeric' });
export const money = (n: number) => `NPR ${Math.round(n).toLocaleString('en-IN')}`;
export const short = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));
export const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
export const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

/* ---------------------------------------------------------------- bookings */
export const confirmed = (b: PartnerBooking) => b.partner_status === 'accepted' && b.status !== 'cancelled';
export const payout = (b: PartnerBooking) => (b.total_npr ?? 0) - (b.commission_npr ?? 0);
export function nightsOf(b: PartnerBooking) {
  const n = Math.max(1, b.nights ?? diff(b.start_date, b.end_date));
  return Array.from({ length: n }, (_, i) => ({ day: shift(b.start_date, i), revenue: (b.total_npr ?? 0) / n, rooms: b.rooms_count || 1, b }));
}
export type StatusKey = 'pending' | 'confirmed' | 'checked-in' | 'checked-out' | 'declined' | 'cancelled';
export function statusOf(b: PartnerBooking): StatusKey {
  const t = today();
  if (b.status === 'cancelled') return 'cancelled';
  if (b.partner_status === 'pending') return 'pending';
  if (b.partner_status === 'declined') return 'declined';
  if (b.start_date <= t && b.end_date > t) return 'checked-in';
  if (b.end_date <= t) return 'checked-out';
  return 'confirmed';
}
const STATUS: Record<StatusKey, [string, string]> = {
  pending: ['Pending', 'bg-amber-50 text-amber-700 ring-amber-200'],
  confirmed: ['Confirmed', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  'checked-in': ['Checked in', 'bg-sky-50 text-sky-700 ring-sky-200'],
  'checked-out': ['Checked out', 'bg-slate-500 text-white ring-slate-500'],
  declined: ['Declined', 'bg-red-50 text-red-700 ring-red-200'],
  cancelled: ['Cancelled', 'bg-slate-100 text-slate-600 ring-slate-200'],
};
export function StatusPill({ b }: { b: PartnerBooking }) {
  const [label, cls] = STATUS[statusOf(b)];
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${cls}`}>{label}</span>;
}
export function Pill({ children, tone = 'slate' }: { children: ReactNode; tone?: 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'navy' }) {
  const cls = { green: 'bg-emerald-50 text-emerald-700 ring-emerald-200', amber: 'bg-amber-50 text-amber-700 ring-amber-200', red: 'bg-red-50 text-red-700 ring-red-200', blue: 'bg-[#FDECEF] text-[#1A5FA8] ring-[#CFE0F5]', slate: 'bg-slate-100 text-slate-700 ring-slate-200', navy: 'bg-[#13355F] text-white ring-[#13355F]' }[tone];
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${cls}`}>{children}</span>;
}

/* ---------------------------------------------------------------- layout */
export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-tight text-ink sm:text-[30px]">{title}</h1>
        {sub && <p className="mt-1.5 text-[15px] text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({ children, onClick, primary, icon: I, disabled, type = 'button', danger }: { children: ReactNode; onClick?: () => void; primary?: boolean; icon?: LucideIcon; disabled?: boolean; type?: 'button' | 'submit'; danger?: boolean }) {
  const cls = primary ? 'bg-[#dc354b] text-white hover:bg-[#c42a40] border-transparent' : danger ? 'bg-white text-red-700 border-red-200 hover:bg-red-50' : 'bg-white text-ink border-line hover:bg-slate-50';
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border px-4 text-sm font-semibold transition disabled:opacity-50 ${cls}`}>
      {I && <I className="h-4 w-4" />}{children}
    </button>
  );
}

export function Card({ title, right, children, className = '', pad = true }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-white ${pad ? 'p-5 sm:p-6' : ''} ${className}`}>
      {(title || right) && <div className={`flex flex-wrap items-center justify-between gap-3 ${pad ? 'mb-5' : 'px-5 pt-5 sm:px-6 sm:pt-6'}`}>{title && <h2 className="text-[17px] font-bold text-ink">{title}</h2>}{right}</div>}
      {children}
    </section>
  );
}

export function Kpi({ I, label, value, note, delta, deltaLabel, extra, tone = 'text-[#dc354b]', valueSize = 'text-[28px]' }: {
  I: LucideIcon; label: string; value: ReactNode; note?: ReactNode; delta?: number | null; deltaLabel?: string; extra?: ReactNode; tone?: string; valueSize?: string;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="rounded-xl border border-line bg-white p-5 sm:p-6">
      <p className="flex items-center gap-2 text-[15px] font-medium text-ink"><I className={`h-4 w-4 ${tone}`} /> {label}</p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <b className={`${valueSize} font-bold leading-none text-ink`}>{value}</b>
        {extra}
      </div>
      {(note || delta != null) && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[13.5px] text-muted">
          {delta != null && <span className={`inline-flex items-center gap-0.5 font-semibold ${up ? 'text-emerald-600' : 'text-red-600'}`}>{up ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}{up ? '+' : ''}{delta.toFixed(1)}%</span>}
          {delta != null && deltaLabel && <span>{deltaLabel}</span>}
          {note}
        </div>
      )}
    </div>
  );
}

export function KpiRow({ children }: { children: ReactNode }) {
  return <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function Tabs<T extends string>({ value, onChange, tabs, underline }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; count?: number }[]; underline?: boolean }) {
  if (underline) {
    return (
      <div className="flex gap-6 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => onChange(t.id)} className={`-mb-px whitespace-nowrap border-b-2 px-1 pb-3 text-[15px] font-medium transition ${value === t.id ? 'border-[#dc354b] text-[#dc354b]' : 'border-transparent text-ink-soft hover:text-ink'}`}>
            {t.label}{t.count != null && ` (${t.count})`}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-[#F1F4F8] p-1">
      {tabs.map((t) => (
        <button key={t.id} type="button" onClick={() => onChange(t.id)} className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-[14.5px] font-medium transition ${value === t.id ? 'bg-white text-[#dc354b] shadow-sm' : 'text-ink-soft hover:text-ink'}`}>
          {t.label}{t.count != null && ` (${t.count})`}
        </button>
      ))}
    </div>
  );
}

export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <label className="relative inline-flex h-10 items-center rounded-lg border border-line bg-white pl-3 text-sm text-ink">
      <span className="text-ink-soft">{label}:</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full appearance-none bg-transparent pl-1.5 pr-8 font-semibold outline-none">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <svg className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden><path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" /></svg>
    </label>
  );
}

export const inputCls = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-[#dc354b] focus:ring-4 focus:ring-[#dc354b]/10';

export function Bar({ value, tone }: { value: number; tone?: 'blue' | 'amber' | 'red' }) {
  const c = tone === 'amber' ? 'bg-amber-500' : tone === 'red' ? 'bg-red-500' : 'bg-[#dc354b]';
  return <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EEF6]"><div className={`h-full rounded-full ${c}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}

export function Spark({ values, color = '#22A06B' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 96 + 2},${30 - (v / max) * 26}`).join(' ');
  return <svg viewBox="0 0 100 32" className="h-10 w-28 shrink-0" aria-hidden><polyline points={pts} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

export function Th({ children, right }: { children?: ReactNode; right?: boolean }) {
  return <th className={`whitespace-nowrap px-4 py-3.5 text-[14px] font-medium text-ink-soft first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
}
export function Td({ children, right, className = '' }: { children?: ReactNode; right?: boolean; className?: string }) {
  return <td className={`px-4 py-4 align-middle text-[14.5px] first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 ${right ? 'text-right' : ''} ${className}`}>{children}</td>;
}

export function Pager({ page, pages, onPage, total, from, to, noun }: { page: number; pages: number; onPage: (p: number) => void; total: number; from: number; to: number; noun: string }) {
  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4 sm:px-6">
      <span className="text-sm text-muted">Showing {from}–{to} of {total} {noun}</span>
      {pages > 1 && (
        <div className="flex items-center gap-1.5">
          <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-line px-3 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Previous</button>
          {Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1).map((p, i, arr) => (
            <span key={p} className="flex items-center gap-1.5">
              {i > 0 && p - arr[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
              <button type="button" onClick={() => onPage(p)} className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${p === page ? 'bg-[#FDECEF] text-[#dc354b]' : 'text-ink hover:bg-slate-50'}`}>{p}</button>
            </span>
          ))}
          <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-line px-3 text-sm disabled:opacity-40">Next <ChevronRight className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
}

/** Slide-in panel from the right (details / edit forms). */
export function Drawer({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-slate-900/30" />
      <div role="dialog" aria-label={title} className="relative flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-4"><h2 className="text-lg font-bold text-ink">{title}</h2><button type="button" onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button></div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className="mb-1.5 block text-[13.5px] font-medium text-ink-soft">{label}</span>{children}</label>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-muted sm:px-6">{children}</p>;
}

export function downloadCsv(name: string, head: string[], rows: (string | number | null | undefined)[][]) {
  const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = name;
  a.click();
}

import type { ReactNode } from 'react';

export const inputCls = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] font-normal text-ink outline-none focus:border-[#2A86D6] focus:ring-4 focus:ring-[#2A86D6]/15';

export function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return <label className={`block text-sm font-semibold text-ink ${wide ? 'sm:col-span-2' : ''}`}>{label}{children}</label>;
}

export function Box({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="text-lg font-bold text-ink">{title}</h2>{sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}</div>
        {right}
      </div>
      {children}
    </section>
  );
}

export const npr = (n: number | null | undefined) => (n == null ? '–' : `NPR ${Math.round(n).toLocaleString()}`);

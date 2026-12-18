/* Partner Verification & Documents: who sent which documents, whether the required set is complete,
   how long reviews take — and Review & Approve in a side panel. */
import { useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Clock, Search } from 'lucide-react';
import { useAdmin, pid } from './data';
import { PartnerPill } from './bits';
import { PartnerDetail } from '../PartnerReview';
import { DOC_LABELS, requiredDocs } from '../../../lib/partner';
import { Card, Drawer, Empty, Kpi, KpiRow, PageHeader, Pager, Pill, Select, Tabs, Td, Th, fmtY, inputCls } from './kit';
import type { AdminPartner } from '../../../lib/admin';

type Tab = 'submitted' | 'approved' | 'rejected' | 'all';
const PER = 10;

export default function Documents() {
  const { partners, docs, listingOf, reload, loaded, query } = useAdmin();
  const [tab, setTab] = useState<Tab>('submitted');
  const [q, setQ] = useState(query);
  const [sort, setSort] = useState('date');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AdminPartner | null>(null);

  const docsOf = useMemo(() => {
    const m = new Map<string, typeof docs>();
    for (const d of docs) m.set(d.partner_id, [...(m.get(d.partner_id) ?? []), d]);
    return m;
  }, [docs]);
  const completeness = (p: AdminPartner) => {
    const groups = requiredDocs(p.kind);
    const have = new Set((docsOf.get(p.id) ?? []).map((d) => d.doc_type));
    const done = groups.filter((g) => g.types.some((t) => have.has(t))).length;
    return { done, total: groups.length };
  };
  const base = partners.filter((p) => p.status !== 'draft');
  const is: Record<Tab, (p: AdminPartner) => boolean> = { submitted: (p) => p.status === 'submitted', approved: (p) => p.status === 'approved', rejected: (p) => p.status === 'rejected' || p.status === 'suspended', all: () => true };
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = base.filter(is[tab]).filter((p) => !s || [p.business_name, p.owner_name, p.city, pid(p.id), ...(docsOf.get(p.id) ?? []).map((d) => DOC_LABELS[d.doc_type])].some((x) => (x ?? '').toLowerCase().includes(s)));
    if (sort === 'date') r.sort((a, b) => (b.submitted_at ?? '').localeCompare(a.submitted_at ?? ''));
    if (sort === 'missing') r.sort((a, b) => { const x = completeness(a), y = completeness(b); return (x.done - x.total) - (y.done - y.total); });
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, tab, q, sort, docsOf]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const rows = list.slice((page - 1) * PER, page * PER);

  const pending = base.filter(is.submitted);
  const reviewed = partners.filter((p) => p.submitted_at && p.reviewed_at && p.reviewed_at >= p.submitted_at);
  const avgHours = reviewed.length ? reviewed.reduce((s, p) => s + (new Date(p.reviewed_at!).getTime() - new Date(p.submitted_at!).getTime()) / 36e5, 0) / reviewed.length : null;
  const within24 = reviewed.filter((p) => new Date(p.reviewed_at!).getTime() - new Date(p.submitted_at!).getTime() <= 24 * 36e5).length;

  return (
    <>
      <PageHeader title="Partner Verification & Documents" sub="Check each partner’s ID, PAN/VAT, licences and bank proof before they can list a property." />
      <KpiRow>
        <Kpi I={CircleAlert} tone="text-amber-600" label="Pending document review" value={loaded ? `${pending.length} ${pending.length === 1 ? 'partner' : 'partners'}` : '…'} note={`${pending.reduce((s, p) => s + (docsOf.get(p.id)?.length ?? 0), 0)} files awaiting verification`} />
        <Kpi I={CircleCheck} tone="text-emerald-600" label="Verified partners" value={partners.filter((p) => p.status === 'approved').length} note={`${partners.filter((p) => listingOf(p.id)?.status === 'live').length} with a live property`} />
        <Kpi I={CircleX} tone="text-red-600" label="Changes requested" value={partners.filter(is.rejected).length} note="Missing or unclear documents" />
        <Kpi I={Clock} tone="text-[#dc354b]" label="Average review time" value={avgHours == null ? '—' : avgHours < 1 ? `${Math.round(avgHours * 60)} min` : `${avgHours.toFixed(1)} hours`} note={reviewed.length ? `Target under 24 hours · ${((within24 / reviewed.length) * 100).toFixed(0)}% on time` : 'Target under 24 hours'} />
      </KpiRow>

      <Card pad={false}>
        <div className="px-5 pt-5 sm:px-6"><Tabs underline value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[
          { id: 'submitted', label: 'Awaiting review', count: pending.length }, { id: 'approved', label: 'Approved', count: base.filter(is.approved).length },
          { id: 'rejected', label: 'Rejected & incomplete', count: base.filter(is.rejected).length }, { id: 'all', label: 'All documents', count: docs.length },
        ]} /></div>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
          <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search partner, ID, property or document type…" className={`${inputCls} pl-9`} /></label>
          <Select label="Sort by" value={sort} onChange={setSort} options={[{ value: 'date', label: 'Submission date' }, { value: 'missing', label: 'Most missing documents' }]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Partner & property</Th><Th>Primary contact</Th><Th>Submitted documents</Th><Th>Submitted</Th><Th>Checklist</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => {
                const ds = docsOf.get(p.id) ?? [];
                const c = completeness(p);
                const types = [...new Set(ds.map((d) => d.doc_type))];
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <Td><span className="block font-mono text-[12.5px] text-muted">{pid(p.id)}</span><b className="font-semibold text-ink">{p.business_name}</b>{p.city && <span className="text-[13px] text-muted"> · {p.city}</span>}</Td>
                    <Td><span className="block text-ink">{p.owner_name || '—'}</span><span className="text-[13px] capitalize text-muted">{p.kind} owner</span></Td>
                    <Td>
                      {types.length === 0 ? <span className="text-sm text-muted">No documents</span> : (
                        <div className="flex max-w-[420px] flex-wrap gap-1.5">{types.map((t) => <span key={t} className="rounded-md border border-line px-2 py-0.5 text-[12.5px] text-ink">{DOC_LABELS[t]}{ds.filter((d) => d.doc_type === t).length > 1 ? ` ×${ds.filter((d) => d.doc_type === t).length}` : ''}</span>)}</div>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap">{p.submitted_at ? fmtY(p.submitted_at.slice(0, 10)) : '—'}</Td>
                    <Td>{c.done === c.total ? <Pill tone="green">Complete {c.done}/{c.total}</Pill> : <Pill tone={c.done ? 'amber' : 'red'}>Missing {c.total - c.done} of {c.total}</Pill>}</Td>
                    <Td><PartnerPill p={p} listing={listingOf(p.id)} /></Td>
                    <Td right>
                      {p.status === 'submitted'
                        ? <button type="button" onClick={() => setOpen(p)} className="whitespace-nowrap rounded-lg bg-[#dc354b] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#c42a40]">Review & approve</button>
                        : <button type="button" onClick={() => setOpen(p)} className="whitespace-nowrap rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink hover:bg-slate-50">View details</button>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loaded && list.length === 0 && <Empty>{tab === 'submitted' ? 'No partners waiting for review.' : 'Nothing here.'}</Empty>}
        </div>
        <Pager page={page} pages={pages} onPage={setPage} total={list.length} from={(page - 1) * PER + 1} to={Math.min(page * PER, list.length)} noun="partners" />
      </Card>

      <Drawer open={!!open} title={open ? `${open.business_name} · ${pid(open.id)}` : ''} onClose={() => setOpen(null)}>
        {open && <PartnerDetail p={open} onDone={async () => { await reload(); setOpen(null); }} />}
      </Drawer>
    </>
  );
}

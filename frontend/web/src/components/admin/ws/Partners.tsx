/* Hotel Partners Directory: every partner with location, contact, rooms, commission, 30-day GMV, rating and
   status; review / approve / suspend in a side panel; verification queue, commission tiers and SLA metrics. */
import { useMemo, useState } from 'react';
import { Building2, CircleAlert, Wallet, TrendingUp, Download, Search, Star, ExternalLink } from 'lucide-react';
import { useAdmin, pid, daysAgo, live } from './data';
import { PartnerPill } from './bits';
import { PartnerDetail } from '../PartnerReview';
import { Btn, Card, Drawer, Empty, Kpi, KpiRow, PageHeader, Pager, Select, Spark, Tabs, Td, Th, downloadCsv, inputCls, money, pct, shift, today } from './kit';
import type { AdminPartner } from '../../../lib/admin';

type Tab = 'all' | 'submitted' | 'active' | 'hold' | 'draft';
const PER = 10;

export default function Partners() {
  const { partners, bookings, docs, listings, listingOf, ratingOf, reload, query, loaded } = useAdmin();
  const [tab, setTab] = useState<Tab>(query ? 'all' : partners.some((p) => p.status === 'submitted') ? 'submitted' : 'all');
  const [q, setQ] = useState(query);
  const [city, setCity] = useState('all');
  const [kind, setKind] = useState('all');
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AdminPartner | null>(null);

  const gmv30 = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of bookings) if (b.partner_id && live(b) && b.created_at >= daysAgo(30)) m.set(b.partner_id, (m.get(b.partner_id) ?? 0) + (b.total_npr ?? 0));
    return m;
  }, [bookings]);
  const is: Record<Tab, (p: AdminPartner) => boolean> = {
    all: () => true, submitted: (p) => p.status === 'submitted', active: (p) => p.status === 'approved',
    hold: (p) => p.status === 'suspended' || p.status === 'rejected', draft: (p) => p.status === 'draft',
  };
  const cities = [...new Set(partners.map((p) => p.city).filter(Boolean) as string[])].sort();
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = partners.filter(is[tab])
      .filter((p) => city === 'all' || p.city === city).filter((p) => kind === 'all' || p.kind === kind)
      .filter((p) => !s || [p.business_name, p.owner_name, p.city, p.email, p.phone, pid(p.id)].some((x) => (x ?? '').toLowerCase().includes(s)));
    if (sort === 'name') r.sort((a, b) => a.business_name.localeCompare(b.business_name));
    if (sort === 'gmv') r.sort((a, b) => (gmv30.get(b.id) ?? 0) - (gmv30.get(a.id) ?? 0));
    if (sort === 'latest') r.sort((a, b) => (b.submitted_at ?? b.created_at).localeCompare(a.submitted_at ?? a.created_at));
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partners, tab, q, city, kind, sort, gmv30]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const rows = list.slice((page - 1) * PER, page * PER);

  const approved = partners.filter((p) => p.status === 'approved');
  const pending = partners.filter((p) => p.status === 'submitted');
  const stay30 = bookings.filter((b) => b.partner_id && live(b) && b.created_at >= daysAgo(30));
  const stayPrev = bookings.filter((b) => b.partner_id && live(b) && b.created_at >= daysAgo(60) && b.created_at < daysAgo(30));
  const total30 = stay30.reduce((s, b) => s + (b.total_npr ?? 0), 0);
  const comm30 = stay30.reduce((s, b) => s + (b.commission_npr ?? 0), 0);
  const avgComm = approved.length ? approved.reduce((s, p) => s + Number(p.commission_pct), 0) / approved.length : 0;
  const t = today();
  const weekly = Array.from({ length: 8 }, (_, i) => stay30.concat(stayPrev).filter((b) => b.created_at.slice(0, 10) > shift(t, -7 * (8 - i)) && b.created_at.slice(0, 10) <= shift(t, -7 * (7 - i))).reduce((s, b) => s + (b.total_npr ?? 0), 0));
  const tiers = [...approved.reduce((m, p) => m.set(Number(p.commission_pct), (m.get(Number(p.commission_pct)) ?? 0) + 1), new Map<number, number>())].sort((a, b) => b[1] - a[1]);
  const replied = bookings.filter((b) => b.partner_id && b.partner_status && b.partner_status !== 'pending');
  const accepted = replied.filter((b) => b.partner_status === 'accepted').length;

  const exportCsv = () => downloadCsv('mountain-planet-partners.csv', ['Partner ID', 'Business', 'Type', 'Status', 'Owner', 'Phone', 'Email', 'City', 'Rooms', 'Commission %', 'GMV 30d (NPR)', 'Listing'],
    list.map((p) => [pid(p.id), p.business_name, p.kind, p.status, p.owner_name, p.phone, p.email, p.city, p.rooms_count, p.commission_pct, gmv30.get(p.id) ?? 0, listingOf(p.id)?.status ?? '']));

  return (
    <>
      <PageHeader title="Hotel Partners Directory" sub={`Verify hotel & homestay partners, approve their property listings and track performance across ${partners.length} partner${partners.length === 1 ? '' : 's'}.`} actions={<Btn icon={Download} onClick={exportCsv}>Export directory</Btn>} />
      <KpiRow>
        <Kpi I={Building2} tone="text-[#dc354b]" label="Total hotel partners" value={loaded ? partners.length : '…'} note={`${approved.length} active · ${partners.filter((p) => p.status === 'draft').length + pending.length} onboarding`} />
        <Kpi I={CircleAlert} tone="text-amber-600" label="Pending verification" value={`${pending.length} ${pending.length === 1 ? 'partner' : 'partners'}`} note={`${docs.filter((d) => pending.some((p) => p.id === d.partner_id)).length} documents · ${listings.filter((l) => l.status === 'pending').length} listing(s) to approve`} />
        <Kpi I={Wallet} tone="text-[#dc354b]" label="Partner GMV (30 days)" value={money(total30)} valueSize="text-[24px]" delta={pct(total30, stayPrev.reduce((s, b) => s + (b.total_npr ?? 0), 0))} deltaLabel="vs previous 30 days" extra={<Spark values={weekly} />} />
        <Kpi I={TrendingUp} tone="text-[#dc354b]" label="Average commission rate" value={`${avgComm.toFixed(1)}%`} note={`${money(comm30)} platform revenue (30 days)`} />
      </KpiRow>

      <div className="grid gap-6 2xl:grid-cols-[1fr_380px]">
        <Card pad={false}>
          <div className="px-5 pt-5 sm:px-6"><Tabs underline value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[
            { id: 'all', label: 'All partners', count: partners.length }, { id: 'submitted', label: 'Pending approval', count: pending.length },
            { id: 'active', label: 'Active', count: approved.length }, { id: 'hold', label: 'Suspended / changes', count: partners.filter(is.hold).length }, { id: 'draft', label: 'Onboarding drafts', count: partners.filter(is.draft).length },
          ]} /></div>
          <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
            <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search by hotel, partner ID, city or owner…" className={`${inputCls} pl-9`} /></label>
            <Select label="City" value={city} onChange={(v) => { setCity(v); setPage(1); }} options={[{ value: 'all', label: 'All' }, ...cities.map((c) => ({ value: c, label: c }))]} />
            <Select label="Type" value={kind} onChange={(v) => { setKind(v); setPage(1); }} options={[{ value: 'all', label: 'All' }, { value: 'hotel', label: 'Hotel' }, { value: 'homestay', label: 'Homestay' }]} />
            <Select label="Sort by" value={sort} onChange={setSort} options={[{ value: 'latest', label: 'Latest application' }, { value: 'name', label: 'Name' }, { value: 'gmv', label: 'GMV (30 days)' }]} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Partner ID & property</Th><Th>Location</Th><Th>Primary contact</Th><Th right>Rooms</Th><Th right>Comm. rate</Th><Th right>GMV (30d)</Th><Th>Rating</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
                  const l = listingOf(p.id);
                  const r = ratingOf(l?.slug);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <Td><span className="block font-mono text-[12.5px] text-muted">{pid(p.id)}</span><b className="font-semibold text-ink">{l?.name || p.business_name}</b></Td>
                      <Td>{[p.city, 'Nepal'].filter(Boolean).join(', ')}</Td>
                      <Td><span className="block text-ink">{p.owner_name || '—'}</span><span className="text-[13px] text-muted">{p.phone || p.email}</span></Td>
                      <Td right>{p.rooms_count ?? '—'}</Td>
                      <Td right>{Number(p.commission_pct).toFixed(1)}%</Td>
                      <Td right className="whitespace-nowrap">{gmv30.get(p.id) ? money(gmv30.get(p.id)!) : '—'}</Td>
                      <Td className="whitespace-nowrap">{r ? <span className="inline-flex items-center gap-1 font-semibold">{r.avg.toFixed(1)} <Star className="h-4 w-4 fill-amber-400 text-amber-400" /></span> : '—'}</Td>
                      <Td><PartnerPill p={p} listing={l} /></Td>
                      <Td right>
                        {p.status === 'submitted'
                          ? <button type="button" onClick={() => setOpen(p)} className="whitespace-nowrap rounded-lg bg-[#dc354b] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#c42a40]">Review application</button>
                          : <button type="button" onClick={() => setOpen(p)} className="rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink hover:bg-slate-50">Manage</button>}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {loaded && list.length === 0 && <Empty>No partners here.</Empty>}
          </div>
          <Pager page={page} pages={pages} onPage={setPage} total={list.length} from={(page - 1) * PER + 1} to={Math.min(page * PER, list.length)} noun="partners" />
        </Card>

        <div className="grid gap-6 md:grid-cols-3 2xl:block 2xl:space-y-6">
          <Card title={`Immediate verification queue (${pending.length})`}>
            {pending.length === 0 ? <p className="text-sm text-muted">Nothing waiting. 🎉</p> : (
              <ul className="-my-1 space-y-3">
                {pending.slice(0, 6).map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1"><b className="block truncate text-[15px] font-semibold text-ink">{p.business_name}{p.city ? ` · ${p.city}` : ''}</b><span className="text-[13px] text-muted">{p.owner_name} · {docs.filter((d) => d.partner_id === p.id).length} document(s)</span></span>
                    <button type="button" onClick={() => setOpen(p)} className="rounded-lg bg-[#dc354b] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#c42a40]">Review</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Commission tiers">
            {tiers.length === 0 ? <p className="text-sm text-muted">No active partners yet.</p> : (
              <ul className="space-y-3 text-[15px]">
                {tiers.map(([c, n]) => <li key={c} className="flex justify-between gap-3"><span className="text-ink">{c}% commission</span><span className="text-muted">{n} partner{n === 1 ? '' : 's'} ({((n / approved.length) * 100).toFixed(1)}%)</span></li>)}
                <li className="flex justify-between gap-3 border-t border-line pt-3"><span className="text-muted">Commission revenue</span><b className="text-ink">{money(comm30)} <span className="font-normal text-muted">(30d)</span></b></li>
              </ul>
            )}
          </Card>
          <Card title="Partner service metrics">
            <ul className="space-y-3 text-[15px] text-ink">
              <li><b>{replied.length ? `${((accepted / replied.length) * 100).toFixed(1)}%` : '—'}</b> booking acceptance rate <span className="block text-[13px] text-muted">{accepted} accepted of {replied.length} answered requests</span></li>
              <li><b>{bookings.filter((b) => b.partner_status === 'pending' && b.status !== 'cancelled').length}</b> requests waiting on hotels <span className="block text-[13px] text-muted">Hotels have 2 hours to reply</span></li>
              <li><b>{listings.filter((l) => l.status === 'live').length}</b> live properties · <b>{listings.filter((l) => l.status === 'paused').length}</b> delisted</li>
            </ul>
          </Card>
        </div>
      </div>

      <Drawer open={!!open} title={open ? `${open.business_name} · ${pid(open.id)}` : ''} onClose={() => setOpen(null)}>
        {open && (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2"><PartnerPill p={open} listing={listingOf(open.id)} /><span className="text-sm capitalize text-muted">{open.kind}</span>
              {listingOf(open.id)?.status === 'live' && <a href={`/stays/${listingOf(open.id)!.slug}`} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-[#dc354b] underline">Public page <ExternalLink className="h-3.5 w-3.5" /></a>}
            </div>
            <PartnerDetail p={open} onDone={async () => { await reload(); setOpen(null); }} />
          </>
        )}
      </Drawer>
    </>
  );
}

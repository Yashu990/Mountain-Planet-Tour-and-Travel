/* Property Listings: every partner hotel / homestay page — approve, delist (hide) or delete permanently. */
import { useMemo, useState } from 'react';
import { Hotel, CircleAlert, EyeOff, PencilLine, Search, Star, ExternalLink, ImageOff } from 'lucide-react';
import { useAdmin, pid } from './data';
import { ListingPill } from './bits';
import { ListingDetail } from '../PartnerReview';
import { Card, Drawer, Empty, Kpi, KpiRow, PageHeader, Pager, Select, Tabs, Td, Th, inputCls, money } from './kit';
import type { AdminListing } from '../../../lib/admin';

type Tab = AdminListing['status'] | 'all';
const PER = 10;

export default function Listings() {
  const { listings, bookings, ratingOf, reload, loaded, query } = useAdmin();
  const [tab, setTab] = useState<Tab>(listings.some((l) => l.status === 'pending') ? 'pending' : 'all');
  const [q, setQ] = useState(query);
  const [kind, setKind] = useState('all');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AdminListing | null>(null);
  const count = (s: Tab) => (s === 'all' ? listings.length : listings.filter((l) => l.status === s).length);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return listings.filter((l) => tab === 'all' || l.status === tab).filter((l) => kind === 'all' || l.kind === kind)
      .filter((l) => !s || [l.name, l.city, l.partners?.business_name, l.slug].some((x) => (x ?? '').toLowerCase().includes(s)))
      .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || a.name.localeCompare(b.name));
  }, [listings, tab, q, kind]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const rows = list.slice((page - 1) * PER, page * PER);
  const booked = (slug: string) => bookings.filter((b) => b.stay_slug === slug && b.status !== 'cancelled').length;

  return (
    <>
      <PageHeader title="Property Listings" sub="Every partner hotel and homestay page. Approve new listings, delist a property or delete it permanently." />
      <KpiRow>
        <Kpi I={Hotel} tone="text-emerald-600" label="Live on website & app" value={loaded ? count('live') : '…'} note={`${listings.length} listing(s) in total`} />
        <Kpi I={CircleAlert} tone="text-amber-600" label="Waiting for approval" value={count('pending')} note="Check photos, rooms and prices" />
        <Kpi I={EyeOff} tone="text-slate-500" label="Delisted" value={count('paused')} note="Hidden from travellers" />
        <Kpi I={PencilLine} tone="text-[#dc354b]" label="Drafts & changes" value={count('draft') + count('rejected')} note={`${count('draft')} draft · ${count('rejected')} sent back`} />
      </KpiRow>
      <Card pad={false}>
        <div className="px-5 pt-5 sm:px-6"><Tabs underline value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[
          { id: 'all', label: 'All', count: count('all') }, { id: 'pending', label: 'Waiting approval', count: count('pending') }, { id: 'live', label: 'Live', count: count('live') },
          { id: 'paused', label: 'Delisted', count: count('paused') }, { id: 'rejected', label: 'Changes requested', count: count('rejected') }, { id: 'draft', label: 'Drafts', count: count('draft') },
        ]} /></div>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
          <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search property, partner or city…" className={`${inputCls} pl-9`} /></label>
          <Select label="Type" value={kind} onChange={(v) => { setKind(v); setPage(1); }} options={[{ value: 'all', label: 'All' }, { value: 'hotel', label: 'Hotel' }, { value: 'homestay', label: 'Homestay' }]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Property</Th><Th>Partner</Th><Th>City</Th><Th right>Price from</Th><Th right>Photos</Th><Th right>Bookings</Th><Th>Rating</Th><Th>Status</Th><Th right>Action</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((l) => {
                const r = ratingOf(l.slug);
                return (
                  <tr key={l.slug} className="hover:bg-slate-50">
                    <Td>
                      <div className="flex items-center gap-3">
                        {l.images[0] ? <img src={l.images[0]} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><ImageOff className="h-5 w-5" /></span>}
                        <span className="min-w-0"><b className="block font-semibold text-ink">{l.name}</b><span className="text-[13px] capitalize text-muted">{l.kind}{l.star_rating ? ` · ${l.star_rating}★` : ''}</span></span>
                      </div>
                    </Td>
                    <Td><span className="block text-ink">{l.partners?.business_name ?? '—'}</span><span className="font-mono text-[12px] text-muted">{pid(l.partner_id)}</span></Td>
                    <Td>{l.city || '—'}</Td>
                    <Td right className="whitespace-nowrap">{l.price_from_npr ? money(l.price_from_npr) : '—'}</Td>
                    <Td right>{l.images.length}</Td>
                    <Td right>{booked(l.slug)}</Td>
                    <Td className="whitespace-nowrap">{r ? <span className="inline-flex items-center gap-1 font-semibold">{r.avg.toFixed(1)} <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> <span className="font-normal text-muted">({r.n})</span></span> : '—'}</Td>
                    <Td><ListingPill l={l} /></Td>
                    <Td right>
                      {l.status === 'pending' || l.status === 'draft'
                        ? <button type="button" onClick={() => setOpen(l)} className="whitespace-nowrap rounded-lg bg-[#dc354b] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#c42a40]">{l.status === 'draft' ? 'Review draft' : 'Review listing'}</button>
                        : <button type="button" onClick={() => setOpen(l)} className="rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink hover:bg-slate-50">Manage</button>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loaded && list.length === 0 && <Empty>No listings here.</Empty>}
        </div>
        <Pager page={page} pages={pages} onPage={setPage} total={list.length} from={(page - 1) * PER + 1} to={Math.min(page * PER, list.length)} noun="listings" />
      </Card>
      <Drawer open={!!open} title={open?.name ?? ''} onClose={() => setOpen(null)}>
        {open && (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2"><ListingPill l={open} /><span className="text-sm text-muted">by {open.partners?.business_name}</span>
              {open.status === 'live' && <a href={`/stays/${open.slug}`} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-[#dc354b] underline">Public page <ExternalLink className="h-3.5 w-3.5" /></a>}
            </div>
            <ListingDetail l={open} onDone={async () => { await reload(); setOpen(null); }} />
          </>
        )}
      </Drawer>
    </>
  );
}

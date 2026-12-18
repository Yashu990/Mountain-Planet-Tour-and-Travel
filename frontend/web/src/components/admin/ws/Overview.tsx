/* Admin overview: headline numbers, everything waiting for staff, recent bookings and new partners. */
import { CalendarCheck2, Building2, Wallet, CircleAlert, ChevronRight, Hotel, FileCheck2, Star, Camera } from 'lucide-react';
import { useAdmin, pid, daysAgo, live } from './data';
import { BookingPill, PartnerPill, nprOf } from './bits';
import { Card, Empty, Kpi, KpiRow, PageHeader, Spark, Td, Th, fmt, money, pct, shift, today } from './kit';

export default function Overview() {
  const { partners, listings, bookings, reviews, stories, docs, loaded, go, listingOf } = useAdmin();
  const t = today();
  const in7 = bookings.filter((b) => b.created_at >= daysAgo(7));
  const prev7 = bookings.filter((b) => b.created_at >= daysAgo(14) && b.created_at < daysAgo(7));
  const stay30 = bookings.filter((b) => b.partner_id && live(b) && b.created_at >= daysAgo(30));
  const stayPrev = bookings.filter((b) => b.partner_id && live(b) && b.created_at >= daysAgo(60) && b.created_at < daysAgo(30));
  const gmv = stay30.reduce((s, b) => s + nprOf(b), 0);
  const gmvPrev = stayPrev.reduce((s, b) => s + nprOf(b), 0);
  const comm = stay30.reduce((s, b) => s + (b.commission_npr ?? 0), 0);
  const daily = Array.from({ length: 14 }, (_, i) => bookings.filter((b) => b.created_at.slice(0, 10) === shift(t, i - 13)).length);
  const liveCount = listings.filter((l) => l.status === 'live').length;

  const queue = [
    { n: partners.filter((p) => p.status === 'submitted').length, label: 'Partner applications', sub: `${docs.filter((d) => partners.find((p) => p.id === d.partner_id)?.status === 'submitted').length} documents to check`, I: FileCheck2, page: 'documents' as const },
    { n: listings.filter((l) => l.status === 'pending').length, label: 'Listings to approve', sub: 'Approve to put them live', I: Hotel, page: 'listings' as const },
    { n: bookings.filter((b) => b.status === 'requested').length, label: 'Booking requests', sub: 'Send a price or confirm', I: CalendarCheck2, page: 'bookings' as const },
    { n: bookings.filter((b) => b.partner_status === 'pending' && b.status !== 'cancelled').length, label: 'Waiting on hotels', sub: 'Hotel has 2 hours to reply', I: Building2, page: 'bookings' as const },
    { n: reviews.filter((r) => !r.approved).length, label: 'Reviews to moderate', sub: 'Approve or remove', I: Star, page: 'reviews' as const },
    { n: stories.filter((s) => !s.approved).length, label: 'Traveller stories', sub: 'Approve to show on the site', I: Camera, page: 'reviews' as const },
  ];

  return (
    <>
      <PageHeader title="Admin Overview" sub={`Everything happening on Mountain Planet today — ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`} />
      <KpiRow>
        <Kpi I={CalendarCheck2} tone="text-[#dc354b]" label="Bookings (7 days)" value={loaded ? in7.length : '…'} delta={pct(in7.length, prev7.length)} deltaLabel="vs last week" extra={<Spark values={daily} />} />
        <Kpi I={Wallet} tone="text-[#dc354b]" label="Hotel GMV (30 days)" value={money(gmv)} delta={pct(gmv, gmvPrev)} deltaLabel="vs previous 30 days" valueSize="text-[24px]" />
        <Kpi I={Building2} tone="text-[#dc354b]" label="Live properties" value={liveCount} note={`${partners.filter((p) => p.status === 'approved').length} approved partners · ${partners.filter((p) => p.status === 'draft' || p.status === 'submitted').length} onboarding`} />
        <Kpi I={CircleAlert} tone="text-amber-600" label="Commission earned (30 days)" value={money(comm)} note={`${stay30.length} hotel booking(s)`} valueSize="text-[24px]" />
      </KpiRow>

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card title="Recent bookings" right={<button type="button" onClick={() => go('bookings')} className="text-sm font-semibold text-[#dc354b] hover:underline">View all</button>} pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>Booking</Th><Th>Guest</Th><Th>Property / trip</Th><Th right>Total</Th><Th>Status</Th></tr></thead>
              <tbody className="divide-y divide-line">
                {bookings.slice(0, 8).map((b) => (
                  <tr key={b.id} onClick={() => go('bookings', b.reference)} className="cursor-pointer hover:bg-slate-50">
                    <Td className="whitespace-nowrap font-mono text-[13px] font-semibold text-ink">{b.reference}</Td>
                    <Td><b className="block whitespace-nowrap font-semibold text-ink">{b.name}</b></Td>
                    <Td><span className="block max-w-[200px] truncate text-ink">{b.partner_id ? listings.find((l) => l.slug === b.stay_slug)?.name ?? b.stay_slug ?? 'Hotel' : b.destination || b.location || b.kind}</span><span className="whitespace-nowrap text-[13px] text-muted">{fmt(b.start_date.slice(0, 10))}{b.end_date ? ` – ${fmt(b.end_date.slice(0, 10))}` : ''}</span></Td>
                    <Td right className="whitespace-nowrap font-semibold">{b.total_npr != null ? money(b.total_npr) : b.quote_usd != null ? `$${b.quote_usd}` : '—'}</Td>
                    <Td><BookingPill b={b} /></Td>
                  </tr>
                ))}
              </tbody>
            </table>
            {loaded && bookings.length === 0 && <Empty>No bookings yet.</Empty>}
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Needs your attention">
            <ul className="-my-2 divide-y divide-line">
              {queue.map((x) => (
                <li key={x.label}>
                  <button type="button" onClick={() => go(x.page)} className="flex w-full items-center gap-3 py-3 text-left">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${x.n ? 'bg-[#FDECEF] text-[#dc354b]' : 'bg-slate-100 text-slate-500'}`}><x.I className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1"><b className="block text-[15px] font-semibold text-ink">{x.label}</b><span className="text-[13px] text-muted">{x.sub}</span></span>
                    <b className={`text-xl ${x.n ? 'text-[#dc354b]' : 'text-slate-400'}`}>{x.n}</b><ChevronRight className="h-4 w-4 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Newest partners" right={<button type="button" onClick={() => go('partners')} className="text-sm font-semibold text-[#dc354b] hover:underline">All partners</button>}>
            {partners.length === 0 ? <p className="text-sm text-muted">No partners yet.</p> : (
              <ul className="-my-2 divide-y divide-line">
                {partners.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1"><span className="block font-mono text-xs text-muted">{pid(p.id)}</span><b className="block truncate text-[15px] font-semibold text-ink">{p.business_name}</b><span className="text-[13px] text-muted">{[p.owner_name, p.city].filter(Boolean).join(' · ')}</span></span>
                    <PartnerPill p={p} listing={listingOf(p.id)} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

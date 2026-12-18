/* Users & Guests: every account on the website and app (from admin_users), with bookings and spend. */
import { useMemo, useState } from 'react';
import { Users as UsersIcon, UserPlus, Repeat2, Activity, Download, Search } from 'lucide-react';
import { useAdmin, daysAgo, type AdminUser } from './data';
import { Btn, Card, Empty, Kpi, KpiRow, PageHeader, Pager, Pill, Select, Tabs, Td, Th, downloadCsv, fmtY, initials, inputCls, money } from './kit';

type Tab = 'all' | 'new' | 'buyers' | 'partners' | 'admins';
const PER = 15;
const areaOf = (u: AdminUser) => (u.role === 'admin' ? 'admin' : u.is_partner ? 'partner' : 'customer');

function RolePill({ u }: { u: AdminUser }) {
  const a = areaOf(u);
  if (a === 'admin') return <Pill tone="navy">Admin</Pill>;
  if (a === 'partner') return <Pill tone="blue">Hotel partner</Pill>;
  return <Pill tone={u.bookings > 0 ? 'green' : 'slate'}>{u.bookings > 0 ? 'Customer' : 'Signed up'}</Pill>;
}

const ago = (s: string | null) => {
  if (!s) return 'Never';
  const d = Math.floor((Date.now() - new Date(s).getTime()) / 864e5);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? `${d} days ago` : fmtY(s.slice(0, 10));
};

export default function UsersPage() {
  const { users, loaded, query } = useAdmin();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState(query);
  const [country, setCountry] = useState('all');
  const [sort, setSort] = useState('joined');
  const [page, setPage] = useState(1);

  const is: Record<Tab, (u: AdminUser) => boolean> = {
    all: () => true, new: (u) => u.created_at >= daysAgo(30), buyers: (u) => u.bookings > 0 && areaOf(u) === 'customer',
    partners: (u) => areaOf(u) === 'partner', admins: (u) => areaOf(u) === 'admin',
  };
  const countries = [...new Set(users.map((u) => u.country).filter(Boolean) as string[])].sort();
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = users.filter(is[tab]).filter((u) => country === 'all' || u.country === country)
      .filter((u) => !s || [u.full_name, u.email, u.phone, u.country].some((x) => (x ?? '').toLowerCase().includes(s)));
    if (sort === 'joined') r.sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (sort === 'active') r.sort((a, b) => (b.last_sign_in_at ?? '').localeCompare(a.last_sign_in_at ?? ''));
    if (sort === 'bookings') r.sort((a, b) => b.bookings - a.bookings || b.spent_npr - a.spent_npr);
    if (sort === 'name') r.sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email));
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, tab, q, country, sort]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const rows = list.slice((page - 1) * PER, page * PER);

  const customers = users.filter((u) => areaOf(u) === 'customer');
  const buyers = customers.filter((u) => u.bookings > 0);
  const repeat = customers.filter((u) => u.bookings > 1).length;
  const new30 = users.filter((u) => u.created_at >= daysAgo(30)).length;
  const active7 = users.filter((u) => u.last_sign_in_at && u.last_sign_in_at >= daysAgo(7)).length;

  const exportCsv = () => downloadCsv('mountain-planet-users.csv', ['Name', 'Email', 'Phone', 'Country', 'Account', 'Bookings', 'Spent NPR', 'Spent US$', 'Joined', 'Last sign-in'],
    list.map((u) => [u.full_name, u.email, u.phone, u.country, areaOf(u), u.bookings, u.spent_npr, u.spent_usd, u.created_at.slice(0, 10), u.last_sign_in_at?.slice(0, 10)]));

  return (
    <>
      <PageHeader title="Users & Guests" sub="Every account on the website and app. One account opens one area only: customer, hotel partner or admin." actions={<Btn icon={Download} onClick={exportCsv}>Export CSV</Btn>} />
      <KpiRow>
        <Kpi I={UsersIcon} label="Total accounts" value={loaded ? users.length : '…'} note={`${customers.length} customers · ${users.length - customers.length} partner / admin`} />
        <Kpi I={UserPlus} tone="text-emerald-600" label="New sign-ups (30 days)" value={new30} note="Website and app" />
        <Kpi I={Repeat2} label="Customers who booked" value={buyers.length} note={`${repeat} booked more than once`} />
        <Kpi I={Activity} tone="text-amber-600" label="Active this week" value={active7} note="Signed in during the last 7 days" />
      </KpiRow>
      <Card pad={false}>
        <div className="px-5 pt-5 sm:px-6"><Tabs underline value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[
          { id: 'all', label: 'All', count: users.length }, { id: 'new', label: 'New (30 days)', count: new30 }, { id: 'buyers', label: 'With bookings', count: buyers.length },
          { id: 'partners', label: 'Hotel partners', count: users.filter(is.partners).length }, { id: 'admins', label: 'Admins', count: users.filter(is.admins).length },
        ]} /></div>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
          <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, email or phone…" className={`${inputCls} pl-9`} /></label>
          <Select label="Country" value={country} onChange={(v) => { setCountry(v); setPage(1); }} options={[{ value: 'all', label: 'All' }, ...countries.map((c) => ({ value: c, label: c }))]} />
          <Select label="Sort by" value={sort} onChange={setSort} options={[{ value: 'joined', label: 'Newest' }, { value: 'active', label: 'Last active' }, { value: 'bookings', label: 'Most bookings' }, { value: 'name', label: 'Name' }]} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead className="border-y border-line bg-[#F9FAFC]"><tr><Th>User</Th><Th>Phone</Th><Th>Country</Th><Th right>Bookings</Th><Th right>Spent</Th><Th>Joined</Th><Th>Last active</Th><Th>Account</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <Td>
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FDECEF] text-sm font-bold text-[#dc354b]">{initials(u.full_name || u.email)}</span>
                      <span className="min-w-0"><b className="block truncate font-semibold text-ink">{u.full_name || '—'}</b><a href={`mailto:${u.email}`} className="block truncate text-[13px] text-muted hover:underline">{u.email}</a></span>
                    </div>
                  </Td>
                  <Td>{u.phone || '—'}</Td>
                  <Td>{u.country || '—'}</Td>
                  <Td right>{u.bookings}</Td>
                  <Td right className="whitespace-nowrap">{u.spent_npr ? money(u.spent_npr) : ''}{u.spent_npr && u.spent_usd ? ' + ' : ''}{u.spent_usd ? `US$ ${Math.round(u.spent_usd).toLocaleString('en-US')}` : ''}{!u.spent_npr && !u.spent_usd && '—'}</Td>
                  <Td className="whitespace-nowrap">{fmtY(u.created_at.slice(0, 10))}</Td>
                  <Td className="whitespace-nowrap">{ago(u.last_sign_in_at)}</Td>
                  <Td><RolePill u={u} /></Td>
                </tr>
              ))}
            </tbody>
          </table>
          {loaded && list.length === 0 && <Empty>No accounts here.</Empty>}
        </div>
        <Pager page={page} pages={pages} onPage={setPage} total={list.length} from={(page - 1) * PER + 1} to={Math.min(page * PER, list.length)} noun="accounts" />
      </Card>
    </>
  );
}

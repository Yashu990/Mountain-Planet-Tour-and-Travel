// Admin: platform revenue and what is owed between Mountain Planet and each hotel partner.
// Paid online → Mountain Planet holds the money and pays the hotel (total − commission).
// Pay at property → the hotel holds the money and owes Mountain Planet the commission.
import { useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { colors } from '@/theme';
import { useAuth } from '@/lib/auth';
import { fmtDay, live, money, phaseOf, pid, shift, today, usd, usdOf, useAdminData, type AdminBooking } from '@/lib/adminData';
import { AdminScreen } from '@/components/AdminScreen';
import { Chips, Kpi, KpiGrid, Panel, Pill, Row, Tabs, k } from '@/components/partnerKit';
import { ArrowDownRightIcon, ArrowUpRightIcon, TrendUpIcon, WalletIcon } from '@/components/icons';

type Tab = 'payouts' | 'ledger' | 'monthly';
type Period = 'month' | 'last' | '90' | 'year' | 'all';
const net = (b: AdminBooking) => (b.total_npr ?? 0) - (b.commission_npr ?? 0);

export default function AdminFinance() {
  const { isAdmin, user } = useAuth();
  const d = useAdminData(!!user && isAdmin);
  const [tab, setTab] = useState<Tab>('payouts');
  const [period, setPeriod] = useState<Period>('month');

  const t = today();
  const from = period === 'month' ? `${t.slice(0, 8)}01` : period === 'last' ? `${shift(`${t.slice(0, 8)}01`, -1).slice(0, 8)}01` : period === '90' ? shift(t, -90) : period === 'year' ? `${t.slice(0, 4)}-01-01` : '0000';
  const to = period === 'last' ? `${t.slice(0, 8)}01` : '9999';

  const f = useMemo(() => {
    const inPeriod = (b: AdminBooking) => b.start_date >= from && b.start_date < to;
    // stays the hotel accepted and not cancelled; "earned" once the guest has checked out
    const stays = d.bookings.filter((b) => b.partner_id && live(b) && b.partner_status === 'accepted');
    const done = stays.filter((b) => phaseOf(b) === 'completed');
    const period$ = stays.filter(inPeriod);
    const rows = d.partners.filter((p) => p.status !== 'draft').map((p) => {
      const mine = done.filter((b) => b.partner_id === p.id);
      const owe = mine.filter((b) => b.paid_at).reduce((s, b) => s + net(b), 0);
      const due = mine.filter((b) => !b.paid_at).reduce((s, b) => s + (b.commission_npr ?? 0), 0);
      return { p, n: mine.length, gross: mine.reduce((s, b) => s + (b.total_npr ?? 0), 0), comm: mine.reduce((s, b) => s + (b.commission_npr ?? 0), 0), bal: owe - due };
    }).filter((r) => r.n > 0).sort((a, b) => Math.abs(b.bal) - Math.abs(a.bal));
    const months = new Map<string, { stays: number; gmv: number; comm: number; usd: number }>();
    for (const b of d.bookings.filter(live)) {
      const key = b.start_date.slice(0, 7);
      const x = months.get(key) ?? { stays: 0, gmv: 0, comm: 0, usd: 0 };
      if (b.partner_id) { if (b.partner_status === 'accepted') { x.stays++; x.gmv += b.total_npr ?? 0; x.comm += b.commission_npr ?? 0; } }
      else if (b.paid_at) x.usd += usdOf(b);
      months.set(key, x);
    }
    return {
      period$, rows,
      gmv: period$.reduce((s, b) => s + (b.total_npr ?? 0), 0),
      comm: period$.reduce((s, b) => s + (b.commission_npr ?? 0), 0),
      trips: d.bookings.filter((b) => !b.partner_id && live(b) && b.paid_at && inPeriod(b)).reduce((s, b) => s + usdOf(b), 0),
      payable: rows.reduce((s, r) => s + Math.max(0, r.bal), 0),
      receivable: rows.reduce((s, r) => s + Math.max(0, -r.bal), 0),
      months: [...months].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 18),
    };
  }, [d.bookings, d.partners, from, to]);
  const name = (id: string | null) => d.partners.find((p) => p.id === id)?.business_name ?? '—';

  return (
    <AdminScreen title="Financials & payouts" sub="Commission, and what is owed between Mountain Planet and each hotel." tab="more" back refreshing={d.refreshing} onRefresh={d.refresh}>
      {!d.loaded ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <>
          <Chips value={period} onChange={setPeriod} items={[{ id: 'month', label: 'This month' }, { id: 'last', label: 'Last month' }, { id: '90', label: 'Last 90 days' }, { id: 'year', label: 'This year' }, { id: 'all', label: 'All time' }]} />
          <View style={{ height: 12 }} />
          <KpiGrid>
            <Kpi icon={WalletIcon} label="Hotel GMV" value={money(f.gmv)} note={`${f.period$.length} accepted stay(s) by check-in`} />
            <Kpi icon={TrendUpIcon} label="Commission" value={money(f.comm)} note={f.trips ? `+ ${usd(f.trips)} tours & treks paid` : f.gmv ? `${((f.comm / f.gmv) * 100).toFixed(1)}% of GMV` : 'From partner stays'} tint="#15803D" />
            <Kpi icon={ArrowUpRightIcon} label="Payouts due" value={money(f.payable)} note="To hotels · paid-online stays" tint="#B45309" />
            <Kpi icon={ArrowDownRightIcon} label="To collect" value={money(f.receivable)} note="From hotels · paid at property" />
          </KpiGrid>
          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'payouts', label: 'Partner balances', count: f.rows.length }, { id: 'ledger', label: 'Commission ledger', count: f.period$.length }, { id: 'monthly', label: 'Monthly' }]} />
          <View style={{ height: 12 }} />
          <Panel>
            {tab === 'payouts' && (f.rows.length === 0 ? <Text style={k.meta}>No completed partner stays yet. Balances appear after guests check out.</Text> : f.rows.map((r, i) => (
              <Row key={r.p.id} first={i === 0}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={k.rowTitle} numberOfLines={1}>{r.p.business_name}</Text>
                  <Text style={k.meta} numberOfLines={1}>{pid(r.p.id)} · {r.n} stay(s) · gross {money(r.gross)}</Text>
                  <Text style={k.meta} numberOfLines={1}>{r.p.bank_name ? `${r.p.bank_name} · ${r.p.bank_account_name ?? ''} · ••••${(r.p.bank_account_number ?? '').slice(-4)}` : 'Bank not added'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[k.rowTitle, { color: r.bal > 0 ? '#B45309' : r.bal < 0 ? '#15803D' : colors.onSurface }]}>{money(Math.abs(r.bal))}</Text>
                  {r.bal > 0 ? <Pill label="Payout due" tone="amber" /> : r.bal < 0 ? <Pill label="Collect" tone="green" /> : <Pill label="Settled" />}
                </View>
              </Row>
            )))}
            {tab === 'ledger' && (f.period$.length === 0 ? <Text style={k.meta}>No accepted partner stays in this period.</Text> : f.period$.map((b, i) => (
              <Row key={b.id} first={i === 0}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={k.rowTitle} numberOfLines={1}>{name(b.partner_id)}</Text>
                  <Text style={k.meta} numberOfLines={1}>{b.reference} · {fmtDay(b.start_date)}{b.end_date ? ` – ${fmtDay(b.end_date)}` : ''} · {b.paid_at ? 'Paid online' : 'At property'}</Text>
                  <Text style={k.meta} numberOfLines={1}>Total {money(b.total_npr ?? 0)} · hotel share {money(net(b))}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[k.rowTitle, { color: '#15803D' }]}>{money(b.commission_npr ?? 0)}</Text>
                  {phaseOf(b) === 'completed' ? <Pill label="Earned" tone="green" /> : <Pill label="Upcoming" tone="blue" />}
                </View>
              </Row>
            )))}
            {tab === 'monthly' && (f.months.length === 0 ? <Text style={k.meta}>No revenue yet.</Text> : f.months.map(([key, x], i) => (
              <Row key={key} first={i === 0}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={k.rowTitle}>{new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</Text>
                  <Text style={k.meta}>{x.stays} stay(s) · GMV {money(x.gmv)}{x.usd ? ` · tours ${usd(x.usd)}` : ''}</Text>
                </View>
                <Text style={[k.rowTitle, { color: '#15803D' }]}>{money(x.comm)}</Text>
              </Row>
            )))}
          </Panel>
          <Text style={k.meta}>Balances count stays after check-out. Paid online: Mountain Planet pays the hotel its share. Pay at property: the hotel pays Mountain Planet the commission. Months are by check-in date.</Text>
        </>
      )}
    </AdminScreen>
  );
}

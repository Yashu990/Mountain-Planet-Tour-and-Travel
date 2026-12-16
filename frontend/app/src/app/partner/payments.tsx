// Partner: Invoices & payments — monthly statements (by check-out month), commission and payout account.
import { useMemo } from 'react';
import { Share, Text, View } from 'react-native';
import { usePartnerWs, confirmed, npr, payout, today } from '@/lib/partnerWs';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Btn, Kpi, KpiGrid, Panel, Pill, Row, k } from '@/components/partnerKit';
import { CalendarBlankIcon, CheckCircleIcon, TrendUpIcon, WarningCircleIcon } from '@/components/icons';

export default function PartnerPayments() {
  const { partner, bookings } = usePartnerWs();
  const t = today();
  const months = useMemo(() => {
    const m = new Map<string, { key: string; n: number; gross: number; commission: number; net: number; property: number; propertyCommission: number; onlineNet: number }>();
    for (const b of bookings.filter(confirmed)) {
      const key = b.end_date.slice(0, 7);
      const x = m.get(key) ?? { key, n: 0, gross: 0, commission: 0, net: 0, property: 0, propertyCommission: 0, onlineNet: 0 };
      x.n++; x.gross += b.total_npr ?? 0; x.commission += b.commission_npr ?? 0; x.net += payout(b);
      if (b.pay_at_property) { x.property += b.total_npr ?? 0; x.propertyCommission += b.commission_npr ?? 0; } else x.onlineNet += payout(b);
      m.set(key, x);
    }
    return [...m.values()].sort((a, b) => b.key.localeCompare(a.key));
  }, [bookings]);
  if (!partner) return <PartnerScreen title="Invoices & Payments" tab="menu" back>{null}</PartnerScreen>;
  const label = (key: string) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const closed = (key: string) => key < t.slice(0, 7);
  const thisMonth = months.find((x) => x.key === t.slice(0, 7));
  const ytd = months.filter((x) => x.key.startsWith(t.slice(0, 4)));
  const share = (x: (typeof months)[number]) => {
    const list = bookings.filter(confirmed).filter((b) => b.end_date.startsWith(x.key));
    Share.share({ title: `Statement ${label(x.key)}`, message: [`Mountain Planet statement — ${label(x.key)}`, `${partner.business_name} (#MP-${partner.id.slice(0, 6).toUpperCase()})`, '', ...list.map((b) => `${b.reference} · ${b.guest_name} · ${b.start_date}→${b.end_date} · ${npr(b.total_npr ?? 0)} − ${npr(b.commission_npr ?? 0)} = ${npr(payout(b))} (${b.pay_at_property ? 'at property' : 'online'})`), '', `Gross ${npr(x.gross)} · Commission ${npr(x.commission)} · Net ${npr(x.net)}`].join('\n') });
  };
  return (
    <PartnerScreen title="Invoices & Payments" tab="menu" back>
        <Text style={[k.meta, { marginBottom: 12 }]}>Monthly statements, commission and payouts.</Text>
        <KpiGrid>
          <Kpi icon={TrendUpIcon} label="Net this month" value={npr(thisMonth?.net ?? 0)} note={`Gross ${npr(thisMonth?.gross ?? 0)}`} />
          <Kpi icon={CheckCircleIcon} tint="#16A34A" label={`Earned in ${t.slice(0, 4)}`} value={npr(ytd.reduce((s, x) => s + x.net, 0))} note={`${ytd.reduce((s, x) => s + x.n, 0)} stays`} />
          <Kpi icon={WarningCircleIcon} tint="#D97706" label="Commission due" value={npr(months.filter((x) => closed(x.key)).reduce((s, x) => s + x.propertyCommission, 0))} note="From pay-at-property stays" />
          <Kpi icon={CalendarBlankIcon} label="Online payments to you" value={npr(months.reduce((s, x) => s + x.onlineNet, 0))} note="Paid weekly, after commission" />
        </KpiGrid>
        <Panel title="Statements">
          {months.length === 0 ? <Text style={k.meta}>No statements yet. A statement appears once guests stay with you.</Text> : months.map((x, i) => (
            <Row key={x.key} first={i === 0}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={k.rowTitle}>{label(x.key)}</Text>
                <Text style={k.meta}>{x.n} stay(s) · gross {npr(x.gross)} · commission −{npr(x.commission)}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>{closed(x.key) ? <Pill label="Closed" tone="green" /> : <Pill label="Open" tone="amber" />}</View>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}><Text style={k.rowTitle}>{npr(x.net)}</Text><Btn label="Share" onPress={() => share(x)} /></View>
            </Row>
          ))}
        </Panel>
        <Panel title="Payout account">
          {[['Bank', partner.bank_name], ['Account name', partner.bank_account_name], ['Account number', partner.bank_account_number ? `•••• ${partner.bank_account_number.slice(-4)}` : null], ['Branch', partner.bank_branch], ['Commission', `${partner.commission_pct}% · no sign-up or monthly fee`]].map(([a, v], i) => (
            <Row key={a as string} first={i === 0}><Text style={[k.meta, { flex: 1 }]}>{a}</Text><Text style={k.rowTitle}>{v || '—'}</Text></Row>
          ))}
          <Text style={[k.meta, { marginTop: 8 }]}>Online payments are paid out weekly, minus commission. For pay-at-property stays you collect the full amount and settle the commission monthly. To change bank details, contact Partner Support.</Text>
        </Panel>
    </PartnerScreen>
  );
}

// Partner: Property settings — profile completion, edit listing (photos, description, amenities, policies)
// and read-only business / bank / legal details (verified; changed through Partner Support).
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { usePartnerWs } from '@/lib/partnerWs';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Bar, Btn, Panel, Pill, Row, k } from '@/components/partnerKit';
import { CheckCircleIcon, CircleIcon, PencilSimpleIcon } from '@/components/icons';

export default function PartnerSettings() {
  const { partner, listing, rooms } = usePartnerWs();
  if (!partner || !listing) return <PartnerScreen title="Property Settings" tab="menu" back>{null}</PartnerScreen>;
  const checks = [
    { ok: !!listing.address && !!listing.city, text: 'Property details & address' },
    { ok: listing.images.length >= 5, text: `${listing.images.length} photos (5+ recommended)` },
    { ok: rooms.length > 0, text: 'Room inventory & pricing' },
    { ok: (listing.description ?? '').length >= 150, text: 'Detailed description (150+ characters)' },
    { ok: (listing.amenities ?? []).length >= 5, text: 'At least 5 amenities' },
    { ok: !!listing.house_rules, text: 'House rules' },
  ];
  const done = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const table = (rows: [string, string | null | undefined][]) => rows.map(([a, v], i) => <Row key={a} first={i === 0}><Text style={[k.meta, { flex: 1 }]}>{a}</Text><Text style={[k.rowTitle, { flexShrink: 1, textAlign: 'right' }]}>{v || '—'}</Text></Row>);
  return (
    <PartnerScreen title="Property Settings" tab="menu" back>
        <Text style={[k.meta, { marginBottom: 12 }]}>Your listing, policies and verified business details.</Text>
        <Panel title={`Profile completion · ${done}%`}>
          <Bar value={done} />
          <View style={{ marginTop: 10, gap: 8 }}>{checks.map((c) => <View key={c.text} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>{c.ok ? <CheckCircleIcon size={18} color="#16A34A" weight="fill" /> : <CircleIcon size={18} color="#CBD5E1" />}<Text style={k.meta}>{c.text}</Text></View>)}</View>
        </Panel>
        <Panel title="Property profile">
          {table([['Name', listing.name], ['Type', listing.kind === 'homestay' ? 'Homestay' : `Hotel${listing.star_rating ? ` · ${listing.star_rating}★` : ''}`], ['City', listing.city], ['Address', listing.address], ['Check-in / out', `${listing.check_in_time?.slice(0, 5) ?? '—'} / ${listing.check_out_time?.slice(0, 5) ?? '—'}`], ['Free cancellation', listing.free_cancellation ? 'Yes' : 'No']])}
          <Btn label="Edit listing, photos, amenities & policies" primary icon={PencilSimpleIcon} onPress={() => router.push('/partner/listing')} style={{ marginTop: 10 }} />
        </Panel>
        <Panel title="Business & contact">
          {table([['Business name', partner.business_name], ['Owner', partner.owner_name], ['Email', partner.email], ['Phone', partner.phone], ['WhatsApp', partner.whatsapp]])}
        </Panel>
        <Panel title="Billing & legal">
          {table([['PAN / VAT', partner.pan_vat], ['Commission', `${partner.commission_pct}%`], ['Bank', partner.bank_name], ['Account', partner.bank_account_number ? `•••• ${partner.bank_account_number.slice(-4)}` : null]])}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}><Text style={k.meta}>Verification</Text><Pill label="✓ Verified partner" tone="green" /></View>
          <Btn label="Request a change" onPress={() => router.push('/partner/support')} style={{ marginTop: 12 }} />
          <Text style={[k.meta, { marginTop: 8 }]}>Business, bank and legal details were verified when you joined; our team checks changes before they go live.</Text>
        </Panel>
    </PartnerScreen>
  );
}

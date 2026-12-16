// Partner: Support — send a request by WhatsApp or email (partner ID + property added), contact, partner guide.
import { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { colors } from '@/theme';
import { CONTACT } from '@/data/tours';
import { usePartnerWs } from '@/lib/partnerWs';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Btn, Panel, Row, Tabs, k } from '@/components/partnerKit';
import { CaretDownIcon, EnvelopeSimpleIcon, PhoneIcon, WhatsappLogoIcon } from '@/components/icons';

const WA = '9779717538293';
const WA_DISPLAY = '+977 971-7538293';
const ARTICLES: { q: string; a: string }[] = [
  { q: 'How do booking requests work?', a: 'When a guest books, you get a request under Reservations. Accept or decline within 2 hours. Once you accept, the guest is confirmed and you see their phone and email.' },
  { q: 'Why can’t I see the guest’s phone number?', a: 'Guest contact details are shared once you accept the booking, to protect guests’ privacy.' },
  { q: 'How do I close dates or change prices?', a: 'Open Rates & availability, tap the days for a room type and choose Close, Open or Set price. Use Bulk update to change many days at once.' },
  { q: 'How and when am I paid?', a: 'Guests either pay at your property (you collect the full amount and settle our commission monthly) or pay online (we pay you weekly, minus commission). See Invoices & payments.' },
  { q: 'How do I get more bookings?', a: 'Add at least 5 good photos, a detailed description, amenities and house rules, keep your calendar up to date, reply quickly and answer guest reviews.' },
  { q: 'How do I change bank or business details?', a: 'They are verified for your safety. Send a request here and our team updates them after a quick check.' },
];
const CATS = ['Bookings', 'Rates & availability', 'Billing & payouts', 'Business details', 'Listing & photos', 'Technical problem', 'Other'];

export default function PartnerSupport() {
  const { partner, listing } = usePartnerWs();
  const [cat, setCat] = useState('Bookings');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  if (!partner) return <PartnerScreen title="Partner Support" tab="menu" back>{null}</PartnerScreen>;
  const pid = `#MP-${partner.id.slice(0, 6).toUpperCase()}`;
  const body = `Partner: ${partner.business_name} (${pid})${listing ? `\nProperty: ${listing.name}` : ''}\nCategory: ${cat}\nSubject: ${subject}\n\n${text}`;
  const valid = subject.trim().length >= 3 && text.trim().length >= 10;
  return (
    <PartnerScreen title="Partner Support" tab="menu" back>
        <Text style={[k.meta, { marginBottom: 12 }]}>Our Kathmandu partner team usually replies within a few hours.</Text>
        <Panel title="Contact us directly">
          <Btn label="Start WhatsApp chat" primary icon={WhatsappLogoIcon} onPress={() => Linking.openURL(`https://wa.me/${WA}?text=${encodeURIComponent(`Namaste, I am from ${partner.business_name} (${pid}).`)}`)} />
          <Row><PhoneIcon size={18} color={colors.onSurfaceVariant} /><Pressable onPress={() => Linking.openURL(`tel:+${WA}`)} style={{ flex: 1 }}><Text style={k.rowTitle}>{WA_DISPLAY}</Text></Pressable></Row>
          <Row><EnvelopeSimpleIcon size={18} color={colors.onSurfaceVariant} /><Pressable onPress={() => Linking.openURL(`mailto:${CONTACT.email}`)} style={{ flex: 1 }}><Text style={k.rowTitle}>{CONTACT.email}</Text></Pressable></Row>
        </Panel>
        <Panel title="Send a support request">
          <Tabs value={cat} onChange={setCat} tabs={CATS.map((c) => ({ id: c, label: c }))} />
          <TextInput value={subject} onChangeText={setSubject} maxLength={120} placeholder="Subject (e.g. Change of bank account)" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginTop: 12 }]} />
          <TextInput value={text} onChangeText={setText} maxLength={3000} multiline placeholder="Tell us what you need…" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginTop: 10, minHeight: 110, textAlignVertical: 'top' }]} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn label="Send on WhatsApp" primary icon={WhatsappLogoIcon} disabled={!valid} onPress={() => Linking.openURL(`https://wa.me/${WA}?text=${encodeURIComponent(body)}`)} style={{ flex: 1 }} />
            <Btn label="Email" icon={EnvelopeSimpleIcon} disabled={!valid} onPress={() => Linking.openURL(`mailto:${CONTACT.email}?subject=${encodeURIComponent(`[Partner ${pid}] ${subject}`)}&body=${encodeURIComponent(body)}`)} />
          </View>
          <Text style={[k.meta, { marginTop: 8 }]}>Your partner ID and property are added automatically.</Text>
        </Panel>
        <Panel title="Partner guide">
          {ARTICLES.map((a, i) => (
            <View key={a.q}>
              <Row first={i === 0} onPress={() => setOpen(open === i ? null : i)}><Text style={[k.rowTitle, { flex: 1 }]}>{a.q}</Text><CaretDownIcon size={16} color={colors.onSurfaceVariant} /></Row>
              {open === i ? <Text style={[k.meta, { paddingBottom: 10, lineHeight: 19 }]}>{a.a}</Text> : null}
            </View>
          ))}
        </Panel>
    </PartnerScreen>
  );
}

// Partner: Reservations & bookings — numbers, status tabs, search, booking cards and a details sheet
// with accept / decline (2-hour window). Guest phone + email show once accepted.
import { useMemo, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { partnerRespond, timeLeft, type PartnerBooking } from '@/lib/partnerBookings';
import { usePartnerWs, confirmed, fmt, initials, npr, payout, shift, statusOf, today } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { Gutter, Screen } from '@/components/ui';
import { BackHeader } from '@/components/BackHeader';
import { Avatar, Btn, Kpi, KpiGrid, PageTitle, Panel, Pill, Row, StatusPill, Tabs, k } from '@/components/partnerKit';
import { BuildingsIcon, CalendarBlankIcon, CheckIcon, ClockIcon, EnvelopeSimpleIcon, MagnifyingGlassIcon, PhoneIcon, UsersIcon, WarningCircleIcon, XIcon } from '@/components/icons';

type Tab = 'all' | 'upcoming' | 'inhouse' | 'departing' | 'pending' | 'cancelled';

export default function PartnerBookings() {
  const params = useLocalSearchParams<{ q?: string }>();
  const { bookings, bookingsLoaded, refreshBookings } = usePartnerWs();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState(params.q ?? '');
  const [open, setOpen] = useState<PartnerBooking | null>(null);
  const t = today();
  const is: Record<Tab, (b: PartnerBooking) => boolean> = {
    all: () => true,
    upcoming: (b) => confirmed(b) && b.start_date > t,
    inhouse: (b) => statusOf(b) === 'checked-in',
    departing: (b) => confirmed(b) && (b.end_date === t || b.end_date === shift(t, 1)),
    pending: (b) => b.partner_status === 'pending',
    cancelled: (b) => b.status === 'cancelled' || b.partner_status === 'declined',
  };
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...bookings].filter(is[tab]).filter((b) => !s || b.guest_name.toLowerCase().includes(s) || b.reference.toLowerCase().includes(s) || (b.room_name ?? '').toLowerCase().includes(s))
      .sort((a, b) => (a.partner_status === 'pending' ? -1 : 0) - (b.partner_status === 'pending' ? -1 : 0) || b.start_date.localeCompare(a.start_date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, tab, q, t]);
  const arrivals48 = bookings.filter((b) => confirmed(b) && b.start_date >= t && b.start_date <= shift(t, 2));
  const inHouse = bookings.filter(is.inhouse);

  return (
    <Screen>
      <BackHeader />
      <Gutter>
        <PageTitle title="Reservations & Bookings" sub="Reply to new requests within 2 hours." />
        <KpiGrid>
          <Kpi icon={CalendarBlankIcon} label="Total bookings" value={String(bookings.length)} note={`${bookings.filter((b) => b.created_at.slice(0, 7) === t.slice(0, 7)).length} new this month`} />
          <Kpi icon={BuildingsIcon} label="Upcoming arrivals" value={String(arrivals48.length)} note="Next 48 hours" />
          <Kpi icon={UsersIcon} label="In-house guests" value={String(inHouse.reduce((s, b) => s + b.guests, 0))} note={`${inHouse.reduce((s, b) => s + b.rooms_count, 0)} room(s) now`} />
          <Kpi icon={WarningCircleIcon} tint="#D97706" label="Pending requests" value={String(bookings.filter(is.pending).length)} note="Awaiting your reply" />
        </KpiGrid>
        <Tabs value={tab} onChange={setTab} tabs={[
          { id: 'all', label: 'All', count: bookings.length }, { id: 'pending', label: 'Pending', count: bookings.filter(is.pending).length }, { id: 'upcoming', label: 'Upcoming', count: bookings.filter(is.upcoming).length },
          { id: 'inhouse', label: 'In-house', count: inHouse.length }, { id: 'departing', label: 'Departing', count: bookings.filter(is.departing).length }, { id: 'cancelled', label: 'Cancelled', count: bookings.filter(is.cancelled).length },
        ]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 12, ...k.input, paddingVertical: 0 }}>
          <MagnifyingGlassIcon size={18} color={colors.onSurfaceVariant} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search guest, booking ID or room" placeholderTextColor={colors.onSurfaceVariant} style={{ flex: 1, paddingVertical: 10, fontFamily: fonts.sans, fontSize: 14, color: colors.onSurface }} />
        </View>
        <Panel flush>
          {!bookingsLoaded ? <Text style={[k.meta, { padding: 14 }]}>Loading…</Text> : list.length === 0 ? <Text style={[k.meta, { padding: 14 }]}>No bookings here.</Text> : list.map((b, i) => (
            <View key={b.id} style={{ paddingHorizontal: 14 }}>
              <Row first={i === 0} onPress={() => setOpen(b)}>
                <Avatar text={initials(b.guest_name)} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={k.rowTitle} numberOfLines={1}>#{b.reference} · {b.guest_name}</Text>
                  <Text style={k.meta} numberOfLines={1}>{b.room_name || 'Room'} · {fmt(b.start_date)} – {fmt(b.end_date)} · {b.nights ?? '–'}n · {b.guests} guest(s)</Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}><StatusPill b={b} />{b.pay_at_property ? <Pill label="At property" tone="navy" /> : <Pill label="Paid online" tone="blue" />}</View>
                </View>
                <View style={{ alignItems: 'flex-end' }}><Text style={k.rowTitle}>{npr(payout(b))}</Text><Text style={k.meta}>your payout</Text></View>
              </Row>
            </View>
          ))}
        </Panel>
      </Gutter>
      <Details b={open} onClose={() => setOpen(null)} onDone={refreshBookings} />
    </Screen>
  );
}

function Details({ b, onClose, onDone }: { b: PartnerBooking | null; onClose: () => void; onDone: () => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const { toast } = useStore();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  if (!b) return null;
  const close = () => { setDeclining(false); setReason(''); onClose(); };
  const respond = async (accept: boolean) => {
    if (!accept && reason.trim().length < 3) return toast('Tell the guest why (for example: fully booked).');
    setBusy(true);
    try {
      const s = await partnerRespond(b.id, accept, accept ? undefined : reason.trim());
      toast(accept ? (s === 'confirmed' ? 'Confirmed — guest pays at your property' : 'Accepted — guest will pay in the app') : 'Declined — the guest has been told');
      await onDone(); close();
    } catch (e) { toast(e instanceof Error ? e.message : 'Could not update'); } finally { setBusy(false); }
  };
  const rows: [string, string][] = [
    ['Room', `${b.rooms_count} × ${b.room_name || 'Room'}`], ['Check-in', fmt(b.start_date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })], ['Check-out', fmt(b.end_date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })],
    ['Nights', String(b.nights ?? '–')], ['Guests', String(b.guests)], ['Payment', b.pay_at_property ? 'Guest pays at the property' : 'Paid online'],
    ['Booking value', npr(b.total_npr ?? 0)], ['Commission', `− ${npr(b.commission_npr ?? 0)}`], ['Your payout', npr(payout(b))],
  ];
  return (
    <Modal visible animationType="slide" transparent onRequestClose={close}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.35)' }} onPress={close} />
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%', paddingBottom: insets.bottom + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text style={[k.panelTitle]}>#{b.reference}</Text>
          <Pressable onPress={close} hitSlop={10} accessibilityLabel="Close"><XIcon size={22} color={colors.onSurface} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar text={initials(b.guest_name)} /><View style={{ flex: 1, gap: 4 }}><Text style={k.rowTitle}>{b.guest_name}</Text><StatusPill b={b} /></View></View>
          {b.partner_status === 'pending' ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF7E6', borderRadius: 8, padding: 10 }}><ClockIcon size={16} color="#B45309" /><Text style={{ fontFamily: fonts.sansSemi, fontSize: 13, color: '#B45309' }}>{timeLeft(b.partner_deadline)}</Text></View> : null}
          <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}>
            {rows.map(([a, v], i) => <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}><Text style={k.meta}>{a}</Text><Text style={k.rowTitle}>{v}</Text></View>)}
          </View>
          <Text style={k.rowTitle}>Guest contact</Text>
          {b.guest_phone || b.guest_email ? (
            <View style={{ gap: 8 }}>
              {b.guest_phone ? <Btn label={b.guest_phone} icon={PhoneIcon} onPress={() => Linking.openURL(`tel:${b.guest_phone}`)} /> : null}
              {b.guest_email ? <Btn label={b.guest_email} icon={EnvelopeSimpleIcon} onPress={() => Linking.openURL(`mailto:${b.guest_email}`)} /> : null}
            </View>
          ) : <Text style={k.meta}>Shown after you accept the booking.</Text>}
          {b.notes ? <Text style={[k.meta, { fontStyle: 'italic' }]}>“{b.notes}”</Text> : null}
          {b.partner_note ? <Text style={k.meta}>Your note: {b.partner_note}</Text> : null}
          {b.partner_status === 'pending' ? (
            <View style={{ gap: 8, marginTop: 4 }}>
              {declining ? <TextInput value={reason} onChangeText={setReason} placeholder="Reason for the guest" placeholderTextColor={colors.onSurfaceVariant} multiline style={[k.input, { minHeight: 70, textAlignVertical: 'top' }]} /> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {!declining ? <><Btn label="Accept booking" primary icon={CheckIcon} onPress={() => respond(true)} disabled={busy} style={{ flex: 1 }} /><Btn label="Decline" danger icon={XIcon} onPress={() => setDeclining(true)} disabled={busy} /></>
                  : <><Btn label="Send decline" danger onPress={() => respond(false)} disabled={busy} style={{ flex: 1 }} /><Btn label="Back" onPress={() => setDeclining(false)} /></>}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

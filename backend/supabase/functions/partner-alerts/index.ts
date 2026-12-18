// partner-alerts — automatic emails for the partner journey and partner-stay bookings. Called ONLY by database
// triggers (pg_net) with the shared secret kept in Supabase Vault (alerts_hook_secret); it always re-reads the current row, so it can only
// describe what really happened.
//
// POST { event, id }
//   partner_started   → team: someone started a partner application (their contact details, to help them)
//   partner_submitted → team: application sent for review (all details + documents)
//   listing_submitted → team: a listing was sent for review
//   booking_new       → hotel: new booking request (accept within 2 hours) · team: alert · guest: request received
//   booking_answered  → guest: the hotel accepted / declined · team: copy
import '@supabase/functions-js/edge-runtime.d.ts';
import { adminClient, cors, json } from '../_shared/supabase.ts';
import { TEAM_EMAIL, lastEmailError, sendEmail } from '../_shared/email.ts';
import { COMPANY_EMAIL, SITE, WHATSAPP, WHATSAPP_DISPLAY, renderEmail } from '../_shared/emailTemplate.ts';
import { pushToUser } from '../_shared/push.ts';

const first = (n: string | null | undefined) => (n ?? '').trim().split(/\s+/)[0] || 'there';
const npr = (n: number | null | undefined) => `NPR ${Math.round(Number(n ?? 0)).toLocaleString('en-IN')}`;
const day = (s: string | null) => (s ? new Date(`${s}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
const at = (s: string | null) => (s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kathmandu' }) + ' (Nepal time)' : '—');
const v = (x: unknown) => (x == null || x === '' ? '—' : String(x));
const KIND: Record<string, string> = { hotel: 'Hotel', homestay: 'Homestay' };
const DOCS: Record<string, string> = {
  owner_id: 'Owner ID', pan_vat: 'PAN / VAT', company_registration: 'Company registration', tourism_license: 'Tourism licence',
  homestay_registration: 'Homestay registration', bank_proof: 'Bank proof', property_photo: 'Property photo', other: 'Other',
};
const help = { label: 'WhatsApp us', href: `https://wa.me/${WHATSAPP}`, tone: 'whatsapp' as const };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  let b: { event?: string; id?: string };
  try { b = await req.json(); } catch { return json({ error: 'Send JSON.' }, 400); }
  const id = String(b.id ?? '');
  const admin = adminClient();
  const { data: secret } = await admin.rpc('alerts_hook_secret');
  if (!secret || req.headers.get('x-alerts-secret') !== secret) return json({ error: 'Not allowed.' }, 401);
  const sent: Record<string, boolean> = {};
  const send = async (key: string, to: string | null | undefined, subject: string, html: string, replyTo?: string) => {
    sent[key] = to ? await sendEmail(to, subject, html, replyTo) : false;
  };

  if (b.event === 'partner_started' || b.event === 'partner_submitted') {
    const { data: p } = await admin.from('partners').select('*').eq('id', id).maybeSingle();
    if (!p) return json({ error: 'Partner not found.' }, 404);
    const { data: u } = await admin.auth.admin.getUserById(p.owner_id);
    const { data: prof } = await admin.from('profiles').select('full_name, phone').eq('id', p.owner_id).maybeSingle();
    const signupEmail = u?.user?.email ?? '';
    const contact: [string, string][] = [
      ['Business', `${p.business_name} (${KIND[p.kind] ?? p.kind})`],
      ['Owner', v(p.owner_name || prof?.full_name)],
      ['Phone', v(p.phone || prof?.phone)],
      ['WhatsApp', v(p.whatsapp)],
      ['Email', v(p.email || signupEmail)],
      ...(signupEmail && signupEmail !== p.email ? [['Login email', signupEmail] as [string, string]] : []),
      ['City', v(p.city)],
      ['Partner ID', `#MP-${String(p.id).slice(0, 6).toUpperCase()}`],
    ];
    if (b.event === 'partner_started') {
      await send('team', TEAM_EMAIL, `New partner started onboarding · ${p.business_name}`, renderEmail({
        preheader: `${p.business_name} just started a partner application.`,
        title: 'A new partner started onboarding',
        intro: `${p.business_name} has just created a partner account and started the application. If they get stuck, you can reach them using the details below.`,
        rows: contact,
        buttons: [{ label: 'Open Hotel Partners', href: `${SITE}/admin?tab=partners` }],
        footerLine: 'Automatic alert from the Mountain Planet partner portal.',
      }), p.email || signupEmail || undefined);
    } else {
      if (p.status !== 'submitted') return json({ ok: true, skipped: `status ${p.status}` });
      const { data: docs } = await admin.from('partner_documents').select('doc_type').eq('partner_id', p.id);
      const docList = [...new Set((docs ?? []).map((d) => DOCS[d.doc_type] ?? d.doc_type))];
      await send('team', TEAM_EMAIL, `Partner application to review · ${p.business_name}`, renderEmail({
        preheader: `${p.business_name} sent their application. Please review and approve.`,
        title: 'Partner application ready for review',
        intro: `${p.business_name} has finished the application and is waiting for approval. Check the documents and approve them, or send it back with a note.`,
        rows: [
          ...contact,
          ['Address', v(p.address)],
          ['Rooms', v(p.rooms_count)],
          ['PAN / VAT no.', v(p.pan_vat)],
          ['Bank', p.bank_name ? `${p.bank_name} · ${v(p.bank_account_name)}` : '—'],
          ['Documents', docList.length ? `${docs!.length} file(s): ${docList.join(', ')}` : 'None uploaded'],
          ['Submitted', at(p.submitted_at)],
        ],
        buttons: [{ label: 'Review application', href: `${SITE}/admin?tab=partners` }],
        footerLine: 'Automatic alert from the Mountain Planet partner portal.',
      }), p.email || signupEmail || undefined);
    }
  } else if (b.event === 'listing_submitted') {
    const { data: s } = await admin.from('stays').select('slug, name, city, kind, status, images, price_from_npr, partner_id, partners(business_name, owner_name, phone, email)').eq('slug', id).maybeSingle();
    if (!s) return json({ error: 'Listing not found.' }, 404);
    if (s.status !== 'pending') return json({ ok: true, skipped: `status ${s.status}` });
    const p = (Array.isArray(s.partners) ? s.partners[0] : s.partners) as { business_name: string; owner_name: string | null; phone: string | null; email: string | null } | null;
    const { count: rooms } = await admin.from('stay_rooms').select('id', { count: 'exact', head: true }).eq('stay_slug', s.slug);
    await send('team', TEAM_EMAIL, `Listing to approve · ${s.name}`, renderEmail({
      preheader: `${s.name} was sent for review. Approve it to put it live.`,
      title: 'A listing is waiting for approval',
      intro: `${p?.business_name ?? 'A partner'} sent ${s.name} for review. Check the photos, rooms and prices, then approve it to put it live on the website and app.`,
      rows: [
        ['Property', `${s.name} (${KIND[s.kind] ?? s.kind})`], ['City', v(s.city)], ['Photos', String((s.images ?? []).length)],
        ['Room types', String(rooms ?? 0)], ['Price from', s.price_from_npr ? npr(s.price_from_npr) : '—'],
        ['Owner', v(p?.owner_name)], ['Phone', v(p?.phone)], ['Email', v(p?.email)],
      ],
      buttons: [{ label: 'Review listing', href: `${SITE}/admin?tab=listings` }],
      footerLine: 'Automatic alert from the Mountain Planet partner portal.',
    }), p?.email ?? undefined);
  } else if (b.event === 'booking_new' || b.event === 'booking_answered') {
    const { data: bk } = await admin.from('bookings').select('*').eq('id', id).maybeSingle();
    if (!bk || !bk.partner_id) return json({ error: 'Booking not found.' }, 404);
    const { data: p } = await admin.from('partners').select('business_name, owner_id, owner_name, email, phone').eq('id', bk.partner_id).maybeSingle();
    const { data: s } = await admin.from('stays').select('name, images, address, city').eq('slug', bk.stay_slug ?? '').maybeSingle();
    const stay = s?.name ?? (bk.details?.stay as string) ?? p?.business_name ?? 'your stay';
    const room = (bk.details?.room as string) ?? '';
    const stayRows: [string, string][] = [
      ['Reference', bk.reference], ['Property', stay], ...(room ? [['Room', `${room} × ${bk.rooms_count}`] as [string, string]] : []),
      ['Check-in', day(bk.start_date)], ['Check-out', day(bk.end_date)], ['Nights', v(bk.nights)], ['Guests', v(bk.guests)],
      ['Total', npr(bk.total_npr)], ['Payment', bk.pay_at_property ? 'Pay at property' : 'Paid online'],
    ];
    if (b.event === 'booking_new') {
      if (bk.partner_status !== 'pending') return json({ ok: true, skipped: `partner_status ${bk.partner_status}` });
      const hotelGets = Number(bk.total_npr ?? 0) - Number(bk.commission_npr ?? 0);
      await pushToUser(admin, p?.owner_id ?? null, `New booking request · ${bk.reference}`, `${day(bk.start_date)} → ${day(bk.end_date)} · ${bk.guests} guest(s). Accept within 2 hours.`, { url: '/partner/bookings' });
      await send('hotel', p?.email, `New booking request ${bk.reference} — please accept within 2 hours`, renderEmail({
        preheader: `${bk.guests} guest(s), ${day(bk.start_date)} → ${day(bk.end_date)}. Accept or decline within 2 hours.`,
        title: 'You have a new booking request',
        intro: `Namaste ${first(p?.owner_name)}, a guest wants to stay at ${stay}. Please accept or decline by ${at(bk.partner_deadline)}. If you don't answer in time, the request expires.`,
        rows: [...stayRows, ['You receive', `${npr(hotelGets)} (after ${npr(bk.commission_npr)} commission)`], ...(bk.notes ? [['Guest note', String(bk.notes)] as [string, string]] : [])],
        buttons: [{ label: 'Accept or decline', href: `${SITE}/partner` }, help],
        note: { label: 'Guest contact', text: 'The guest’s phone and email appear in your partner portal as soon as you accept.' },
        footerLine: `Questions? WhatsApp ${WHATSAPP_DISPLAY} or write to ${COMPANY_EMAIL}.`,
      }));
      await send('team', TEAM_EMAIL, `New hotel booking ${bk.reference} · ${stay}`, renderEmail({
        preheader: `${bk.name} booked ${stay}. The hotel has 2 hours to accept.`,
        title: 'New partner hotel booking',
        intro: `${bk.name} requested ${stay}. The hotel has until ${at(bk.partner_deadline)} to accept.`,
        rows: [...stayRows, ['Commission', npr(bk.commission_npr)], ['Guest', bk.name], ['Guest email', bk.email], ['Guest phone', v(bk.phone)],
          ['Hotel', `${p?.business_name ?? '—'} · ${v(p?.phone)}`], ...(bk.notes ? [['Guest note', String(bk.notes)] as [string, string]] : [])],
        buttons: [{ label: 'Open All Bookings', href: `${SITE}/admin?tab=bookings` }],
        footerLine: 'Automatic alert from Mountain Planet.',
      }), bk.email);
      await send('guest', bk.email, `Booking request sent · ${bk.reference}`, renderEmail({
        preheader: `${stay} will confirm within 2 hours.`,
        title: 'Your booking request is with the hotel',
        intro: `Namaste ${first(bk.name)}, thank you for booking with Mountain Planet. ${stay} will confirm your room within 2 hours, and we'll email you as soon as they do.`,
        rows: stayRows,
        buttons: [{ label: 'My bookings', href: `${SITE}/account` }, help],
        footerLine: `Questions? WhatsApp ${WHATSAPP_DISPLAY} or write to ${COMPANY_EMAIL}.`,
      }), COMPANY_EMAIL);
    } else {
      const ok = bk.partner_status === 'accepted';
      if (!ok && bk.partner_status !== 'declined') return json({ ok: true, skipped: `partner_status ${bk.partner_status}` });
      await send('guest', bk.email, ok ? `Confirmed · ${stay} · ${bk.reference}` : `Sorry, ${stay} couldn't confirm · ${bk.reference}`, renderEmail(ok ? {
        preheader: `${stay} confirmed your stay ${day(bk.start_date)} → ${day(bk.end_date)}.`,
        title: 'Your stay is confirmed 🎉',
        intro: `Namaste ${first(bk.name)}, ${stay} has confirmed your booking.${bk.pay_at_property ? ' You pay at the property when you arrive.' : ''}`,
        rows: [...stayRows, ...(s?.address || s?.city ? [['Address', [s?.address, s?.city].filter(Boolean).join(', ')] as [string, string]] : []), ...(p?.phone ? [['Hotel phone', p.phone] as [string, string]] : [])],
        ...(bk.partner_note ? { note: { label: 'Message from the hotel', text: String(bk.partner_note) } } : {}),
        buttons: [{ label: 'My bookings', href: `${SITE}/account` }, help],
        footerLine: `Questions? WhatsApp ${WHATSAPP_DISPLAY} or write to ${COMPANY_EMAIL}.`,
      } : {
        preheader: 'The hotel could not take this booking. We can help you find another stay.',
        title: 'The hotel couldn’t confirm your booking',
        intro: `Namaste ${first(bk.name)}, sorry — ${stay} couldn't accept your request for ${day(bk.start_date)} → ${day(bk.end_date)}. You have not been charged for this stay. Reply or WhatsApp us and we'll find you another great place.`,
        rows: stayRows,
        ...(bk.partner_note ? { note: { label: 'Reason', text: String(bk.partner_note) } } : {}),
        buttons: [help, { label: 'See other stays', href: `${SITE}/hotels`, tone: 'plain' }],
        footerLine: `Questions? WhatsApp ${WHATSAPP_DISPLAY} or write to ${COMPANY_EMAIL}.`,
      }), COMPANY_EMAIL);
      await send('team', TEAM_EMAIL, `${ok ? 'Hotel accepted' : 'Hotel DECLINED'} ${bk.reference} · ${stay}`, renderEmail({
        preheader: `${p?.business_name ?? 'The hotel'} ${ok ? 'accepted' : 'declined'} ${bk.reference}.`,
        title: ok ? 'Hotel accepted a booking' : 'Hotel declined a booking',
        intro: ok ? `${p?.business_name} accepted ${bk.name}'s booking.` : `${p?.business_name} declined ${bk.name}'s booking. You may want to help the guest find another stay.`,
        rows: [...stayRows, ['Guest', bk.name], ['Guest email', bk.email], ['Guest phone', v(bk.phone)], ...(bk.partner_note ? [['Hotel note', String(bk.partner_note)] as [string, string]] : [])],
        buttons: [{ label: 'Open All Bookings', href: `${SITE}/admin?tab=bookings` }],
        footerLine: 'Automatic alert from Mountain Planet.',
      }), bk.email);
    }
  } else {
    return json({ error: 'Unknown event.' }, 400);
  }

  const failed = Object.values(sent).some((x) => !x);
  if (failed) console.error('partner-alerts', b.event, id, sent, lastEmailError);
  return json({ ok: true, sent, ...(failed ? { error: lastEmailError } : {}) });
});

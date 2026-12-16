// The two emails sent for each booking request: one to the Mountain Planet team, one to the traveller.
// Same branded layout as the trip-enquiry emails (see emailTemplate.ts).
import { COMPANY_EMAIL, SITE, WHATSAPP, WHATSAPP_DISPLAY, renderEmail } from './emailTemplate.ts';

export interface BookingEmailInput {
  reference: string;
  kindLabel: string;
  kind: 'hotel' | 'homestay' | 'cab' | 'flight' | 'ticket';
  name: string;
  email: string;
  phone?: string;
  stayName?: string;
  stayImg?: string;
  when: string;
  /** label / value rows describing the booking (no personal details) */
  rows: [string, string][];
  notes?: string | null;
}

const KIND_IMG: Record<BookingEmailInput['kind'], string> = {
  hotel: '/img/pokhara.jpg',
  homestay: '/img/people.jpg',
  cab: '/img/kathmandu.jpg',
  flight: '/img/heli.jpg',
  ticket: '/img/paragliding.jpg',
};

export function bookingEmails(i: BookingEmailInput) {
  const first = i.name.split(/\s+/)[0];
  const digits = (i.phone ?? '').replace(/\D/g, '');
  const rawImg = i.stayImg || KIND_IMG[i.kind];
  const img = rawImg.startsWith('http') ? rawImg : `${SITE}${rawImg}`;
  const title = i.stayName || i.kindLabel;
  const callout = { img, title, lines: [`${i.kindLabel} · Ref ${i.reference}`, i.when] };
  // Customer contact first, so the team can call / WhatsApp / email straight away.
  const contact: [string, string][] = [
    ['Customer name', i.name],
    ['Phone / WhatsApp', i.phone || 'Not given'],
    ['Email', i.email],
  ];
  const received = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const teamHtml = renderEmail({
    preheader: `${i.name} · ${title} · ${i.when}`,
    title: `New ${i.kindLabel.toLowerCase()} booking from ${first}`,
    intro: 'A traveller just sent a booking request. Check availability and send the price, ideally within a few hours.',
    buttons: [
      { label: `Reply to ${first}`, href: `mailto:${i.email}?subject=${encodeURIComponent(`Your booking ${i.reference}`)}` },
      ...(digits.length >= 7 ? [{ label: 'WhatsApp', href: `https://wa.me/${digits}`, tone: 'whatsapp' as const }, { label: 'Call', href: `tel:+${digits}`, tone: 'plain' as const }] : []),
    ],
    rows: [...contact, ...i.rows],
    callout,
    columns: [
      { label: 'TRAVELLER', lines: [i.name, i.email, i.phone || 'No phone given'] },
      { label: 'BOOKING', lines: [`Ref ${i.reference}`, `Received ${received} (Nepal time)`, 'Update status and price in the staff panel'] },
    ],
    ...(i.notes ? { note: { label: 'THEIR NOTE', text: i.notes } } : {}),
    footerLine: 'Sent automatically by your website and app. Press Reply to answer the traveller directly.',
  });

  const guestHtml = renderEmail({
    preheader: `We have your booking request ${i.reference}. Our Kathmandu team will confirm the price soon.`,
    title: `Namaste ${first}, we have your booking request.`,
    intro: 'Thank you for booking with Mountain Planet Nepal. A real person in our Kathmandu office is now checking availability for you.',
    buttons: [
      { label: 'Message us on WhatsApp', href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Namaste, I am ${i.name}. About my booking ${i.reference}.`)}`, tone: 'whatsapp' },
      { label: 'See all trips', href: `${SITE}/explore`, tone: 'plain' },
    ],
    steps: [
      { done: true, text: `Request received: ${received}` },
      { done: false, text: 'We check availability and send you the final price, usually within 24 hours' },
      { done: false, text: 'You accept the price and pay, then your booking is confirmed' },
    ],
    callout,
    rows: [['Your name', i.name], ['Your phone', i.phone || 'Not given'], ['Your email', i.email], ...i.rows],
    faq: [
      { q: 'Do I pay now?', a: 'No. Nothing is charged until we confirm availability and you accept the price.' },
      { q: 'Can I change my booking?', a: 'Yes. Just reply to this email with the new dates or details.' },
      { q: 'Where can I see my booking?', a: 'In the Mountain Planet app under My Trips, or on the website under My Account, using this email address.' },
    ],
    highlight: { html: `Your reference is <b>${i.reference}</b>. Questions? Call or WhatsApp <a href="https://wa.me/${WHATSAPP}" style="color:#8A3A0B;font-weight:bold">${WHATSAPP_DISPLAY}</a> or email <a href="mailto:${COMPANY_EMAIL}" style="color:#8A3A0B;font-weight:bold">${COMPANY_EMAIL}</a>.` },
    footerLine: 'Just reply to this email: it goes straight to our team.',
  });

  return {
    team: { subject: `New booking ${i.reference}: ${title} · ${i.name}`, html: teamHtml },
    guest: { subject: `We have your booking request, ${first} (${i.reference})`, html: guestHtml },
  };
}

// The two emails sent for each trip enquiry: one to the Mountain Planet team, one to the traveller.
import { COMPANY_EMAIL, SITE, WHATSAPP, WHATSAPP_DISPLAY, renderEmail, splitMessage } from './emailTemplate.ts';

export interface EnquiryEmailInput {
  name: string;
  email: string;
  phone?: string;
  id: string;
  row: { start_date: string | null; travellers: string | null; country: string | null; budget: string | null; message: string | null };
  tourRows: { slug: string; title: string; img: string; days: number; price_usd: number }[];
}

export function enquiryEmails(i: EnquiryEmailInput) {
  const { name, email, row, tourRows, id } = i;
  const { rows: told, rest } = splitMessage(row.message ?? '');
  const pick = (k: string) => told.find(([key]) => key.toLowerCase() === k.toLowerCase())?.[1];
  const phone = i.phone || (pick('WhatsApp') && pick('WhatsApp') !== 'not given' ? pick('WhatsApp')! : '');
  const first = name.split(/\s+/)[0];
  const tour = tourRows[0];
  const tripName = tourRows.map((t) => t.title).join(', ') || pick('Asked about') || pick('Trip') || 'Custom trip';
  const img = tour ? (tour.img.startsWith('http') ? tour.img : `${SITE}${tour.img}`) : `${SITE}/img/annapurna.jpg`;
  const callout = {
    img,
    ...(tour ? { link: `${SITE}/tour/${tour.slug}` } : {}),
    title: tripName,
    lines: tour ? [`${tour.days} ${tour.days === 1 ? 'day' : 'days'} · from US$${tour.price_usd.toLocaleString('en-US')}`] : [pick('Trip') && pick('Trip') !== tripName ? pick('Trip')! : 'Tailor-made Nepal trip'],
  };
  // "Trip" is already the card title when no tour matched; otherwise show what they chose or typed.
  const skip = new Set(['whatsapp', 'asked about', 'group', 'when', ...(tour ? [] : ['trip'])]);
  const details: [string, string][] = [
    ['When', row.start_date ?? pick('When') ?? 'Flexible'],
    ['Travellers', row.travellers ?? pick('Group') ?? '-'],
    ...told.filter(([k]) => !skip.has(k.toLowerCase())),
    ...(row.country ? [['Country', row.country] as [string, string]] : []),
    ...(row.budget ? [['Budget / stay', row.budget] as [string, string]] : []),
  ];
  const received = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kathmandu', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const digits = phone.replace(/\D/g, '');

  const teamHtml = renderEmail({
    preheader: `${name} · ${tripName} · ${row.start_date ?? 'dates flexible'}`,
    title: `New trip enquiry from ${first}`,
    intro: 'A traveller just asked for a trip plan on the website. A reply within a few hours gives the best chance of a booking.',
    buttons: [
      { label: `Reply to ${first}`, href: `mailto:${email}?subject=${encodeURIComponent(`Your Nepal trip plan: ${tripName}`)}` },
      ...(digits.length >= 7 ? [{ label: 'WhatsApp', href: `https://wa.me/${digits}`, tone: 'whatsapp' as const }, { label: 'Call', href: `tel:+${digits}`, tone: 'plain' as const }] : []),
    ],
    rows: [['Customer name', name], ['Phone / WhatsApp', phone || 'Not given'], ['Email', email], ...details],
    callout,
    columns: [
      { label: 'TRAVELLER', lines: [name, email, phone || 'No phone given'] },
      { label: 'ENQUIRY', lines: [`Ref ${id.slice(0, 8).toUpperCase()}`, `Received ${received} (Nepal time)`, 'Not stored: this email is the record'] },
    ],
    ...(rest ? { note: { label: 'THEIR MESSAGE', text: rest } } : {}),
    footerLine: 'Sent automatically by your website. Press Reply to answer the traveller directly.',
  });

  const guestHtml = renderEmail({
    preheader: 'We have your trip request. Our Kathmandu team will send your free plan and price soon.',
    title: `Namaste ${first}, we have your trip request.`,
    intro: 'Thank you for planning your Nepal trip with us. A real person in our Kathmandu office is now looking at your answers.',
    buttons: [
      { label: 'Message us on WhatsApp', href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Namaste, I am ${name}. I just sent a trip request (${tripName}).`)}`, tone: 'whatsapp' },
      { label: 'See all trips', href: `${SITE}/explore`, tone: 'plain' },
    ],
    steps: [
      { done: true, text: `Request received: ${received}` },
      { done: false, text: 'Our team prepares your day-by-day plan and price, usually within a few hours' },
      { done: false, text: 'You change anything you like, then confirm when you are happy' },
    ],
    callout,
    rows: [['Your name', name], ['Your phone', phone || 'Not given'], ['Your email', email], ...details],
    faq: [
      { q: 'Does the plan cost anything?', a: 'No. Your plan and price are free, and nothing is charged until you confirm.' },
      { q: 'Can I change the trip?', a: 'Yes. Dates, days, hotels and pace can all be changed. Just reply to this email and tell us.' },
      { q: 'Who will I talk to?', a: 'Our own team in Kathmandu, the same people who arrange your guides, hotels and transport.' },
    ],
    highlight: { html: `Questions? Call or WhatsApp <a href="https://wa.me/${WHATSAPP}" style="color:#8A3A0B;font-weight:bold">${WHATSAPP_DISPLAY}</a> or email <a href="mailto:${COMPANY_EMAIL}" style="color:#8A3A0B;font-weight:bold">${COMPANY_EMAIL}</a>.` },
    footerLine: 'Just reply to this email: it goes straight to our team.',
  });

  return {
    team: { subject: `New enquiry: ${tripName} · ${name}`, html: teamHtml },
    guest: { subject: `We have your trip request, ${first}`, html: guestHtml },
  };
}

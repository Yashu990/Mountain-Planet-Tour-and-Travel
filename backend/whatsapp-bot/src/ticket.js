// "#ticket MP-2026-001 60000 20000" (total, paid) → the customer's booking voucher.
// "#sample …" makes the same PDF marked SAMPLE, without confirming anything.
import { rows } from './catalog.js';
import { endDate, longDate, readDate } from './dates.js';
import { SERVICES } from './flow.js';
import { printable } from './voucher.js';

export const TICKET_HELP = 'Please write it like this:\n#ticket MP-2026-001 60000 20000\n(total price, then amount paid)\n\nTo change the name on the ticket, add it at the end:\n#ticket MP-2026-001 60000 20000 Rahul Sharma';

/** → { sample, leadId, total, paid, name } or { error } */
export function parseTicket(text) {
  const m = text.trim().match(/^#(ticket|sample)\s+(MP-\S+)\s+([\d,]+)\s+([\d,]+)(?:\s+(\D.{1,79}))?$/i);
  if (!m) return { error: TICKET_HELP };
  const [total, paid] = [m[3], m[4]].map((n) => Number(n.replace(/,/g, '')));
  if (!(total > 0) || total > 1e9) return { error: `The total price does not look right.\n\n${TICKET_HELP}` };
  if (paid > total) return { error: 'The amount paid is more than the total price. Please check the numbers.' };
  const sample = m[1].toLowerCase() === 'sample';
  if (!paid && !sample) return { error: 'A ticket is sent only after a payment. Please write the amount paid, or use #sample for a demo.' };
  return { sample, leadId: m[2], total, paid, name: m[5]?.trim() };
}

/** "#date ID 20 January 2027", "#travellers ID 6", "#nochange ID": changes the saved trip. → message for the admin */
export function editTrip(trip, command, value) {
  if (command === 'date') {
    const d = readDate(value);
    if (!d) return `Please write the full date, like this:\n#date ${trip.leadId} 20 January 2027`;
    trip.answers.dates = longDate(d);
  } else if (command === 'travellers') {
    if (!/\d/.test(value)) return `Please write the number, like this:\n#travellers ${trip.leadId} 6`;
    trip.answers.travellers = value.trim().slice(0, 60);
  }
  trip.changes = [];
  return `✅ ${trip.leadId}: ${trip.answers.dates}, travellers: ${trip.answers.travellers}. The customer has not been told yet.`;
}

const plural = (n, w) => `${n} ${w}${Number(n) === 1 ? '' : 's'}`;

/** Everything printed on the voucher for one confirmed request. */
export async function ticketData(s, trip, { sample, total, paid, name }) {
  const a = trip.answers;
  const who = name ?? s.name;
  if (!printable(who)) throw new Error('This name cannot be printed. Please add the name in English letters at the end:\n#ticket ID total paid Rahul Sharma');
  if (!sample && !readDate(a.dates)) throw new Error(`the travel date is "${a.dates}". Please set the exact date first:\n#date ${trip.leadId} 20 January 2027`);
  if (!sample && trip.changes?.length) {
    throw new Error(`the customer asked for a change: "${trip.changes.at(-1)}".\nUpdate the trip first with one of these, then send the ticket again:\n#date ${trip.leadId} 20 January 2027\n#travellers ${trip.leadId} 6\n#nochange ${trip.leadId} (keep it as it is)`);
  }
  const hotel = trip.service === 'hotel';
  let tour = null;
  if (trip.service === 'nepal' && trip.selected?.id) {
    [tour] = await rows(`tours?select=days,region,includes,itinerary&slug=eq.${encodeURIComponent(trip.selected.id)}`);
  }
  const days = tour?.days ?? a.days; // for hotels these are nights
  const end = endDate(a.dates, hotel ? days : days - 1);
  const place = trip.service === 'cab' ? `${a.pickup} to ${a.drop}` : a.place;
  return {
    sample,
    bookingId: trip.leadId,
    bookedOn: longDate(new Date()),
    status: sample ? 'Sample' : paid < total ? 'Confirmed, part paid' : 'Confirmed, paid',
    title: trip.selected?.id ? trip.selected.title : `${SERVICES[trip.service]}${place ? `: ${place}` : ''}`,
    duration: [hotel ? plural(days, 'night') : plural(days, 'day'), tour?.region ?? (trip.selected?.id ? place : null)].filter(Boolean).join('  •  '),
    startLabel: hotel ? 'CHECK-IN' : 'TRIP STARTS',
    endLabel: hotel ? 'CHECK-OUT' : 'TRIP ENDS',
    start: a.dates, pickup: a.pickup ?? '',
    end, drop: a.drop ?? '',
    customer: { name: who, phone: s.phone },
    party: [['Lead traveller', who], ['Travellers', a.travellers], ...(a.notes ? [['Requirements', a.notes]] : [])],
    currency: 'INR',
    lines: [[hotel ? 'Hotel stay' : trip.service === 'cab' ? 'Cab' : 'Tour package', total]],
    total,
    paid,
    includes: tour?.includes,
    itinerary: tour?.itinerary,
    info: [
      'Please carry this voucher and a valid photo ID for every traveller.',
      'Please check the name, dates and details above and tell us about any mistake straight away.',
      'Our team will share the cancellation and refund policy for your booking.',
      'Need help? Message us on WhatsApp at +977 971-7538293 with your Booking ID.',
    ],
  };
}

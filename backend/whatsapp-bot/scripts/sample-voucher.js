// Makes samples/sample-booking-voucher.pdf with made-up customer, price and policy, and a real tour from the website.
import { fileURLToPath } from 'node:url';
import { writeVoucher } from '../src/voucher.js';
import { rows } from '../src/catalog.js';

const [tour] = await rows('tours?select=title,days,region,includes,itinerary&slug=eq.nepal-economy-tour');
const file = fileURLToPath(new URL('../samples/sample-booking-voucher.pdf', import.meta.url));
await writeVoucher({
  sample: true,
  bookingId: 'MP-2027-001',
  bookedOn: '2 January 2027',
  status: 'Confirmed (sample)',
  title: tour.title,
  duration: `${tour.days} days / ${tour.days - 1} nights  •  ${tour.region}`,
  start: '15 January 2027', pickup: 'Kathmandu Airport (arrival)',
  end: '21 January 2027', drop: 'Kathmandu Airport (departure)',
  customer: { name: 'Rahul Sharma', phone: '+91 98765 XXXXX', email: 'rahul@example.com' },
  travellers: [
    { name: 'Rahul Sharma', gender: 'Male', age: 34, type: 'Adult' },
    { name: 'Priya Sharma', gender: 'Female', age: 31, type: 'Adult' },
    { name: 'Suresh Sharma', gender: 'Male', age: 62, type: 'Adult' },
    { name: 'Aarav Sharma', gender: 'Male', age: 8, type: 'Child' },
  ],
  currency: 'INR',
  lines: [['Tour package', 60000]],
  total: 60000,
  paid: 20000,
  includes: tour.includes,
  itinerary: tour.itinerary,
  info: [
    'Please carry this voucher and a valid photo ID for every traveller.',
    'Please be at the pickup point on time. Your guide or driver will contact you on the number above.',
    'Pay the balance before the trip starts, as agreed with our team.',
    'Need help? Message us on WhatsApp at +977 971-7538293 with your Booking ID.',
  ],
  policy: [
    ['30 days or more before the trip', '90%'],
    ['15 to 29 days before the trip', '50%'],
    ['7 to 14 days before the trip', '25%'],
    ['Less than 7 days before the trip', 'No refund'],
  ],
  policyNote: 'Example policy for this sample only. The final policy will be set by Mountain Planet Nepal.',
  terms: [
    ['Your booking', 'This voucher is valid only for the travellers, dates and services listed here. Please check the names and dates and tell us about any mistake straight away.'],
    ['Changes', 'Changes to dates, travellers or hotels depend on availability and may change the price. A change is final only after our team confirms it.'],
    ['Weather and delays', 'Mountain flights, roads and treks can be affected by weather. We will help rearrange your plans, but we cannot control airlines, road closures or weather conditions.'],
    ['Travel documents', 'Travellers are responsible for carrying a valid ID, passport, visa or permit where one is needed.'],
    ['Safety and health', 'Please tell us before the trip about any medical condition. We recommend travel insurance that covers your activities and altitude.'],
    ['Your payments', 'Mountain Planet Nepal will never ask for your OTP, CVV, card PIN or UPI PIN.'],
  ],
}, file);
console.log(file);

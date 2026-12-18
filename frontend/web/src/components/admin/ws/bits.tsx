/* Status pills and booking helpers shared by the admin pages. */
import type { AdminBooking, AdminListing, AdminPartner } from '../../../lib/admin';
import { Pill, today } from './kit';

export type Phase = 'pending' | 'upcoming' | 'inhouse' | 'completed' | 'cancelled';

export function phaseOf(b: AdminBooking): Phase {
  const t = today();
  const end = b.end_date ?? b.start_date;
  if (b.status === 'cancelled' || b.partner_status === 'declined' || b.partner_status === 'expired') return 'cancelled';
  if (b.status === 'completed') return 'completed';
  if (b.partner_id ? b.partner_status === 'pending' : b.status === 'requested' || b.status === 'quoted') return 'pending';
  if (end < t || (b.end_date && end === t && b.start_date < t)) return 'completed';
  if (b.start_date <= t) return 'inhouse';
  return 'upcoming';
}

export function BookingPill({ b }: { b: AdminBooking }) {
  const ph = phaseOf(b);
  if (ph === 'cancelled') return <Pill tone="red">{b.partner_status === 'declined' ? 'Declined' : b.partner_status === 'expired' ? 'Expired' : 'Cancelled'}</Pill>;
  if (ph === 'completed') return <Pill tone="slate">{b.partner_id ? 'Checked out' : 'Completed'}</Pill>;
  if (ph === 'inhouse') return <Pill tone="blue">{b.partner_id ? 'Checked in' : 'On trip'}</Pill>;
  if (ph === 'pending') return <Pill tone="amber">{b.partner_id ? 'Awaiting hotel' : b.status === 'quoted' ? 'Price sent' : 'Pending review'}</Pill>;
  return <Pill tone="green">{b.status === 'paid' ? 'Paid' : 'Confirmed'}</Pill>;
}

export function PaymentDot({ b }: { b: AdminBooking }) {
  const [c, t] = b.paid_at ? ['bg-emerald-500', 'Paid online'] : b.status === 'cancelled' ? ['bg-slate-400', '—'] : b.pay_at_property ? ['bg-sky-500', 'At property'] : b.status === 'quoted' || b.status === 'accepted' ? ['bg-amber-500', 'Awaiting payment'] : ['bg-slate-400', 'Not paid'];
  return <span className="inline-flex items-center gap-2 whitespace-nowrap text-ink"><i className={`h-2 w-2 rounded-full ${c}`} />{t}</span>;
}

export const KIND: Record<string, string> = { stay: 'Hotel stay', hotel: 'Hotel stay', tour: 'Tour', trek: 'Trek', yatra: 'Yatra', ticket: 'Ticket', flight: 'Flight', cab: 'Cab', bike: 'Bike' };

export function ChannelPill({ b }: { b: AdminBooking }) {
  const k = b.partner_id ? 'Partner stay' : KIND[b.kind] ?? b.kind;
  const cls = b.partner_id ? 'bg-[#dc354b] text-white' : b.kind === 'trek' ? 'bg-emerald-600 text-white' : b.kind === 'yatra' ? 'bg-amber-500 text-white' : 'bg-[#1F2533] text-white';
  return <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold capitalize ${cls}`}>{k}</span>;
}

export function PartnerPill({ p, listing }: { p: AdminPartner; listing?: AdminListing }) {
  if (p.status === 'submitted') return <Pill tone="amber">Pending review</Pill>;
  if (p.status === 'draft') return <Pill tone="slate">Onboarding draft</Pill>;
  if (p.status === 'rejected') return <Pill tone="red">Changes requested</Pill>;
  if (p.status === 'suspended') return <Pill tone="red">Suspended</Pill>;
  if (listing?.status === 'live') return <Pill tone="green">Active</Pill>;
  if (listing?.status === 'pending') return <Pill tone="amber">Listing to approve</Pill>;
  if (listing?.status === 'paused') return <Pill tone="slate">Delisted</Pill>;
  return <Pill tone="blue">Approved · no listing</Pill>;
}

export function ListingPill({ l }: { l: AdminListing }) {
  const m = { live: ['green', 'Live'], pending: ['amber', 'Waiting approval'], paused: ['slate', 'Delisted'], rejected: ['red', 'Changes requested'], draft: ['slate', 'Draft'] } as const;
  const [tone, label] = m[l.status];
  return <Pill tone={tone}>{label}</Pill>;
}

export const nprOf = (b: AdminBooking) => (b.total_npr ?? 0);
export const usdOf = (b: AdminBooking) => (b.paid_at && /usd/i.test(b.amount_currency ?? '') ? Number(b.amount_paid ?? 0) : Number(b.quote_usd ?? 0));
export const guestsLine = (b: AdminBooking) => `${b.nights ? `${b.nights}n, ` : ''}${b.guests} guest${b.guests === 1 ? '' : 's'}`;

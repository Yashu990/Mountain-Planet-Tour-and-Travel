// Partner extranet data for the app: listing + rooms, booking requests, room calendars (−120…+90 days) and
// approved reviews — the same data the website partner portal uses. Refreshes when a screen comes into focus.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from './supabase';
import { useAuth } from './auth';
import { useMyPartner, type Partner } from './partners';
import { useMyListing, type Listing } from './listings';
import { fetchPartnerBookings, fetchRoomCalendar, type CalendarDay, type PartnerBooking } from './partnerBookings';
import type { StayRoom } from '@/data/stays';

export type Review = { id: string; name: string; country: string | null; rating: number; text: string; created_at: string; partner_reply: string | null; partner_reply_at: string | null };
export type BrandListing = Listing & { logo_url?: string | null; logo_wide_url?: string | null; logo_dark_url?: string | null; tagline?: string | null; short_bio?: string | null };

/* ---------------------------------------------------------------- helpers */
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const at = (s: string) => new Date(`${s}T00:00:00`);
export const shift = (s: string, n: number) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 864e5);
export const fmt = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => at(s).toLocaleDateString('en-GB', o);
export const npr = (n: number) => `NPR ${Math.round(n).toLocaleString('en-IN')}`;
export const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
export const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
export const confirmed = (b: PartnerBooking) => b.partner_status === 'accepted' && b.status !== 'cancelled';
export const payout = (b: PartnerBooking) => (b.total_npr ?? 0) - (b.commission_npr ?? 0);
export function nightsOf(b: PartnerBooking) {
  const n = Math.max(1, b.nights ?? diff(b.start_date, b.end_date));
  return Array.from({ length: n }, (_, i) => ({ day: shift(b.start_date, i), revenue: (b.total_npr ?? 0) / n, rooms: b.rooms_count || 1, b }));
}
export type StatusKey = 'pending' | 'confirmed' | 'checked-in' | 'checked-out' | 'declined' | 'cancelled';
export function statusOf(b: PartnerBooking): StatusKey {
  const t = today();
  if (b.status === 'cancelled') return 'cancelled';
  if (b.partner_status === 'pending') return 'pending';
  if (b.partner_status === 'declined') return 'declined';
  if (b.start_date <= t && b.end_date > t) return 'checked-in';
  if (b.end_date <= t) return 'checked-out';
  return 'confirmed';
}

/** Revenue / occupancy numbers for a date range (inclusive). */
export function stats(bookings: PartnerBooking[], cal: Map<string, CalendarDay[]>, from: string, to: string) {
  let revenue = 0, roomNights = 0, booked = 0, open = 0;
  for (const n of bookings.filter(confirmed).flatMap(nightsOf)) if (n.day >= from && n.day <= to) { revenue += n.revenue; roomNights += n.rooms; }
  for (const days of cal.values()) for (const d of days) if (d.day >= from && d.day <= to && !d.closed) { booked += Math.min(d.booked, d.units); open += d.units; }
  return { revenue, roomNights, booked, open, occ: open ? (booked / open) * 100 : 0, adr: roomNights ? revenue / roomNights : 0, revpar: open ? revenue / open : 0, created: bookings.filter((x) => x.created_at.slice(0, 10) >= from && x.created_at.slice(0, 10) <= to).length };
}

/* ---------------------------------------------------------------- hook */
export function usePartnerWs() {
  const { user } = useAuth();
  const { partner, loading: partnerLoading } = useMyPartner(user?.id);
  const { listing, rooms, refresh: refreshListing } = useMyListing(partner?.id);
  const [bookings, setBookings] = useState<PartnerBooking[] | null>(null);
  const [cal, setCal] = useState<Map<string, CalendarDay[]>>(new Map());
  const [reviews, setReviews] = useState<Review[] | null>(null);

  const refreshBookings = useCallback(async () => { try { setBookings(await fetchPartnerBookings()); } catch { setBookings([]); } }, []);
  const roomKey = rooms.map((r) => r.id).join(',');
  const refreshCal = useCallback(async (rs: StayRoom[] = rooms) => {
    const t = today();
    const all = await Promise.all(rs.map((r) => fetchRoomCalendar(r.id, shift(t, -120), shift(t, 90)).then((d) => [r.id, d] as const).catch(() => [r.id, [] as CalendarDay[]] as const)));
    setCal(new Map(all));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rooms is tracked through roomKey
  }, [roomKey]);
  const refreshReviews = useCallback(async () => {
    if (!supabase || !listing) return setReviews([]);
    const { data } = await supabase.from('reviews').select('id,name,country,rating,text,created_at,partner_reply,partner_reply_at').eq('stay_slug', listing.slug).eq('approved', true).order('created_at', { ascending: false }).limit(500);
    setReviews((data as Review[]) ?? []);
  }, [listing]);

  const refreshAll = useCallback(async () => { await Promise.all([refreshListing(), refreshBookings()]); }, [refreshListing, refreshBookings]);
  useFocusEffect(useCallback(() => { void refreshBookings(); void refreshListing(); }, [refreshBookings, refreshListing]));
  useFocusEffect(useCallback(() => { void refreshCal(); }, [refreshCal]));
  useFocusEffect(useCallback(() => { void refreshReviews(); }, [refreshReviews]));

  return {
    user, partner: partner as Partner | null, partnerLoading, listing: listing as BrandListing | null, rooms, bookings: bookings ?? [], bookingsLoaded: bookings !== null,
    cal, reviews, refreshAll, refreshBookings, refreshListing, refreshCal, refreshReviews,
  };
}

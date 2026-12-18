// Staff (admin) data for the app's admin screens: the same tables the website admin reads, loaded once and
// shared by every admin screen. Every read is checked by the database (is_admin()), so nothing here is trusted.
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import type { Partner, PartnerDoc } from '@/lib/partners';
import type { Listing } from '@/lib/listings';

export type AdminPartner = Partner & { created_at: string; reviewed_at?: string | null };
export type AdminListing = Listing & { created_at: string; partners: { business_name: string; phone: string | null; email: string | null } | null };
export type AdminDoc = PartnerDoc;
export interface AdminBooking {
  id: string; reference: string; created_at: string; kind: string; status: string;
  name: string; email: string; phone: string | null; start_date: string; end_date: string | null;
  location: string | null; destination: string | null; guests: number; quote_usd: number | null; stay_slug: string | null;
  paid_at: string | null; amount_paid: number | null; amount_currency: string | null;
  partner_id: string | null; rooms_count: number; nights: number | null; total_npr: number | null; commission_npr: number | null;
  pay_at_property: boolean; partner_status: string | null;
}
export interface AdminUser {
  id: string; email: string; full_name: string | null; phone: string | null; country: string | null; role: string;
  created_at: string; last_sign_in_at: string | null; is_partner: boolean; bookings: number; spent_npr: number; spent_usd: number;
}
export interface AdminReview { id: string; created_at: string; name: string; country: string | null; tour_slug: string | null; stay_slug: string | null; rating: number; text: string; approved: boolean }
export interface AdminStory { id: string; created_at: string; name: string; country: string | null; trip: string | null; rating: number; story: string; photos: string[]; approved: boolean }

export interface AdminData {
  partners: AdminPartner[]; listings: AdminListing[]; bookings: AdminBooking[]; docs: AdminDoc[]; users: AdminUser[];
  reviews: AdminReview[]; stories: AdminStory[];
}

const EMPTY: AdminData = { partners: [], listings: [], bookings: [], docs: [], users: [], reviews: [], stories: [] };

// Shared between screens so switching tabs is instant; refreshed when older than a minute or on pull-to-refresh.
let cache: { data: AdminData; at: number } | null = null;
let inflight: Promise<AdminData> | null = null;
const listeners = new Set<(d: AdminData) => void>();

async function fetchAll(): Promise<AdminData> {
  if (!supabase) return EMPTY;
  const sb = supabase;
  const [p, l, b, d, u, r, s] = await Promise.all([
    sb.from('partners').select('*').order('created_at', { ascending: false }).limit(1000),
    sb.from('stays').select('*, partners(business_name, phone, email)').not('partner_id', 'is', null).limit(1000),
    sb.from('bookings').select('*').order('created_at', { ascending: false }).limit(2000),
    sb.from('partner_documents').select('*').order('created_at').limit(3000),
    sb.rpc('admin_users'),
    sb.from('reviews').select('*').order('created_at', { ascending: false }).limit(2000),
    sb.from('stories').select('*').order('created_at', { ascending: false }).limit(500),
  ]);
  const bad = [p, l, b, d, u, r, s].find((x) => x.error);
  if (bad?.error) throw new Error(bad.error.message);
  return {
    partners: (p.data ?? []) as AdminPartner[], listings: (l.data ?? []) as AdminListing[], bookings: (b.data ?? []) as AdminBooking[],
    docs: (d.data ?? []) as AdminDoc[],
    users: ((u.data ?? []) as AdminUser[]).map((x) => ({ ...x, bookings: Number(x.bookings), spent_npr: Number(x.spent_npr), spent_usd: Number(x.spent_usd) })),
    reviews: (r.data ?? []) as AdminReview[], stories: (s.data ?? []) as AdminStory[],
  };
}

export async function reloadAdminData(): Promise<AdminData> {
  if (!inflight) {
    inflight = fetchAll()
      .then((data) => { cache = { data, at: Date.now() }; listeners.forEach((f) => f(data)); return data; })
      .finally(() => { inflight = null; });
  }
  return inflight;
}

/** Admin data for a screen. Loads on first use and again when the screen gets focus with data older than a minute. */
export function useAdminData(enabled: boolean) {
  const [data, setData] = useState<AdminData>(cache?.data ?? EMPTY);
  const [loaded, setLoaded] = useState(!!cache);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const f = (d: AdminData) => { setData(d); setLoaded(true); };
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);

  const run = useCallback(async (force: boolean) => {
    if (!enabled) return;
    if (!force && cache && Date.now() - cache.at < 60_000) return;
    try { await reloadAdminData(); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load.'); setLoaded(true); }
  }, [enabled]);

  useFocusEffect(useCallback(() => { void run(false); }, [run]));

  const refresh = useCallback(async () => { setRefreshing(true); await run(true); setRefreshing(false); }, [run]);
  return { ...data, loaded, error, refresh, refreshing };
}

/* ---------------------------------------------------------------- helpers shared by the admin screens */

export const pid = (id: string) => `#MP-${id.slice(0, 6).toUpperCase()}`;
export const live = (b: AdminBooking) => b.status !== 'cancelled';
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const shift = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** Local calendar day a booking was made. */
export const dayOf = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const money = (n: number) => `NPR ${Math.round(n).toLocaleString('en-US')}`;
export const usd = (n: number) => `US$ ${Math.round(n).toLocaleString('en-US')}`;
export const fmtDay = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const ago = (iso: string) => {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3600000);
  return h < 1 ? 'just now' : h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};
export const pct = (cur: number, old: number) => (old ? ((cur - old) / old) * 100 : cur ? 100 : null);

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
export function bookingLabel(b: AdminBooking): [string, 'green' | 'amber' | 'red' | 'blue' | 'slate'] {
  const ph = phaseOf(b);
  if (ph === 'cancelled') return [b.partner_status === 'declined' ? 'Declined' : b.partner_status === 'expired' ? 'Expired' : 'Cancelled', 'red'];
  if (ph === 'completed') return [b.partner_id ? 'Checked out' : 'Completed', 'slate'];
  if (ph === 'inhouse') return [b.partner_id ? 'Checked in' : 'On trip', 'blue'];
  if (ph === 'pending') return [b.partner_id ? 'Awaiting hotel' : b.status === 'quoted' ? 'Price sent' : 'Pending review', 'amber'];
  return [b.status === 'paid' ? 'Paid' : 'Confirmed', 'green'];
}
export const KIND_NAME: Record<string, string> = { stay: 'Hotel stay', hotel: 'Hotel stay', tour: 'Tour', trek: 'Trek', yatra: 'Yatra', ticket: 'Ticket', flight: 'Flight', cab: 'Cab', bike: 'Bike' };
export const channelOf = (b: AdminBooking) => (b.partner_id ? 'Partner stay' : KIND_NAME[b.kind] ?? b.kind);
export const usdOf = (b: AdminBooking) => (b.paid_at && /usd/i.test(b.amount_currency ?? '') ? Number(b.amount_paid ?? 0) : Number(b.quote_usd ?? 0));
export const confirmedish = (b: AdminBooking) => (b.partner_id ? b.partner_status === 'accepted' : ['accepted', 'paid', 'confirmed', 'completed'].includes(b.status));

/** Counts for the admin tab bar badges. */
export const badgesOf = (d: Pick<AdminData, 'partners' | 'listings' | 'bookings'>) => ({
  partners: d.partners.filter((p) => p.status === 'submitted').length + d.listings.filter((l) => l.status === 'pending').length,
  bookings: d.bookings.filter((b) => phaseOf(b) === 'pending').length,
});

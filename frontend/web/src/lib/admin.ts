/**
 * Staff panel data. Every call is checked by the database: only profiles with role = 'admin'
 * can read or change other people's rows (row-level security + is_admin()).
 */
import { supabase } from './supabase';
import type { Partner, PartnerDoc, Listing, Room } from './partner';

const sb = () => { if (!supabase) throw new Error('Accounts are not switched on.'); return supabase; };

/* ---------------------------------------------------------------- overview */

export interface Counts { partners: number; listings: number; bookings: number; enquiries: number; stories: number; reviews: number }

const head = (table: string) => sb().from(table).select('*', { count: 'exact', head: true });

export async function adminCounts(): Promise<Counts> {
  const rs = await Promise.all([
    head('partners').eq('status', 'submitted'),
    head('stays').eq('status', 'pending').not('partner_id', 'is', null),
    head('bookings').eq('status', 'requested'),
    head('enquiries').eq('status', 'new'),
    head('stories').eq('approved', false),
    head('reviews').eq('approved', false),
  ]);
  const bad = rs.find((r) => r.error);
  if (bad?.error) throw bad.error;
  const [partners, listings, bookings, enquiries, stories, reviews] = rs.map((r) => r.count ?? 0);
  return { partners, listings, bookings, enquiries, stories, reviews };
}

/* ---------------------------------------------------------------- partners */

export type AdminPartner = Partner & { created_at: string; reviewed_at: string | null };

export async function adminPartners(status: string): Promise<AdminPartner[]> {
  let q = sb().from('partners').select('*').order('submitted_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(200);
  if (status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw error;
  return data as AdminPartner[];
}

export async function partnerDocs(partnerId: string): Promise<PartnerDoc[]> {
  const { data, error } = await sb().from('partner_documents').select('*').eq('partner_id', partnerId).order('created_at');
  if (error) throw error;
  return data as PartnerDoc[];
}

export async function reviewPartner(id: string, decision: 'approved' | 'rejected' | 'suspended', note?: string) {
  const { error } = await sb().rpc('review_partner', { partner_id: id, decision, note: note?.trim() || null });
  if (error) throw error;
  // Email + push the partner what happens next (best effort — the decision is already saved).
  await sb().functions.invoke('partner-status-email', { body: { kind: 'partner', id } }).catch(() => undefined);
}

/* ---------------------------------------------------------------- listings */

export type AdminListing = Listing & { partner_id: string; created_at: string; partners: { business_name: string; phone: string | null; email: string | null } | null };

export async function adminListings(status: string): Promise<AdminListing[]> {
  let q = sb().from('stays').select('*, partners(business_name, phone, email)').not('partner_id', 'is', null).order('created_at', { ascending: false }).limit(200);
  if (status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw error;
  return data as AdminListing[];
}

export async function listingRooms(slug: string): Promise<Room[]> {
  const { data, error } = await sb().from('stay_rooms').select('*').eq('stay_slug', slug).order('sort_order');
  if (error) throw error;
  return data as Room[];
}

export async function reviewListing(slug: string, decision: 'live' | 'rejected' | 'paused', note?: string) {
  const { error } = await sb().rpc('review_listing', { stay: slug, decision, note: note?.trim() || null });
  if (error) throw error;
  await sb().functions.invoke('partner-status-email', { body: { kind: 'listing', slug } }).catch(() => undefined);
}

/** Permanently delete a partner listing (refused while it has upcoming bookings). */
export async function deleteListing(slug: string) {
  const { error } = await sb().rpc('admin_delete_listing', { stay: slug });
  if (error) throw error;
}

/* ---------------------------------------------------------------- bookings */

export const BOOKING_STATUSES = ['requested', 'quoted', 'accepted', 'paid', 'confirmed', 'cancelled', 'completed'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface AdminBooking {
  id: string; reference: string; created_at: string; kind: string; status: BookingStatus;
  name: string; email: string; phone: string | null; start_date: string; end_date: string | null; start_time: string | null;
  location: string | null; destination: string | null; guests: number; details: Record<string, unknown>; notes: string | null;
  quote_usd: number | null; team_note: string | null; stay_slug: string | null; promo_code: string | null;
  payment_provider: string | null; payment_ref: string | null; paid_at: string | null; amount_paid: number | null; amount_currency: string | null;
  partner_id: string | null; rooms_count: number; nights: number | null; total_npr: number | null; commission_npr: number | null;
  pay_at_property: boolean; partner_status: string | null; partner_deadline: string | null; partner_note: string | null;
}

export async function adminBookings(status: string, search: string): Promise<AdminBooking[]> {
  let q = sb().from('bookings').select('*').order('created_at', { ascending: false }).limit(200);
  if (status !== 'all') q = q.eq('status', status);
  const s = search.trim().replace(/[%,()]/g, '');
  if (s) q = q.or(`reference.ilike.%${s}%,name.ilike.%${s}%,email.ilike.%${s}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data as AdminBooking[];
}

/**
 * Update a booking through the admin-update-booking function, which also emails and notifies the customer.
 * If that function is not deployed yet, the change is saved directly (staff are allowed to) without the email.
 */
export async function updateBooking(id: string, change: { quoteUsd?: number; status?: BookingStatus; teamNote?: string }): Promise<{ notified: boolean }> {
  const { error } = await sb().functions.invoke('admin-update-booking', { body: { id, ...change } });
  if (!error) return { notified: true };
  const status = (error as { context?: { status?: number } }).context?.status;
  const unreachable = status === 404 || /Failed to send a request|Failed to fetch/i.test(error.message);
  if (!unreachable) {
    let msg = error.message;
    try { const body = await (error as { context?: Response }).context?.json(); if (body?.error) msg = body.error; } catch { /* keep message */ }
    throw new Error(msg);
  }
  const patch: Record<string, unknown> = {};
  if (change.quoteUsd !== undefined) { patch.quote_usd = Math.round(change.quoteUsd); patch.status = 'quoted'; }
  if (change.status) patch.status = change.status;
  if (change.teamNote !== undefined) patch.team_note = change.teamNote.slice(0, 2000) || null;
  const r = await sb().from('bookings').update(patch).eq('id', id);
  if (r.error) throw r.error;
  return { notified: false };
}

/* ---------------------------------------------------------------- enquiries */

export const ENQUIRY_STATUSES = ['new', 'replied', 'booked', 'closed'] as const;
export interface AdminEnquiry {
  id: string; created_at: string; name: string; email: string; country: string | null; start_date: string | null; travellers: string | null;
  budget: string | null; tour_slugs: string[]; message: string | null; source: string; status: (typeof ENQUIRY_STATUSES)[number];
}

export async function adminEnquiries(status: string): Promise<AdminEnquiry[]> {
  let q = sb().from('enquiries').select('*').order('created_at', { ascending: false }).limit(200);
  if (status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw error;
  return data as AdminEnquiry[];
}

export async function setEnquiryStatus(id: string, status: AdminEnquiry['status']) {
  const { error } = await sb().from('enquiries').update({ status }).eq('id', id);
  if (error) throw error;
}

/* ---------------------------------------------------------------- stories & reviews */

export interface AdminStory { id: string; created_at: string; name: string; country: string | null; trip: string | null; rating: number; story: string; photos: string[]; approved: boolean }
export interface AdminReview { id: string; created_at: string; name: string; country: string | null; tour_slug: string | null; stay_slug: string | null; rating: number; text: string; approved: boolean }

export async function adminStories(approved: boolean): Promise<AdminStory[]> {
  const { data, error } = await sb().from('stories').select('*').eq('approved', approved).order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return data as AdminStory[];
}
export async function setStoryApproved(id: string, approved: boolean) {
  const { error } = await sb().from('stories').update({ approved }).eq('id', id);
  if (error) throw error;
}
export async function deleteStory(id: string) {
  const { error } = await sb().from('stories').delete().eq('id', id);
  if (error) throw error;
}

export async function adminReviews(approved: boolean): Promise<AdminReview[]> {
  const { data, error } = await sb().from('reviews').select('*').eq('approved', approved).order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return data as AdminReview[];
}
export async function setReviewApproved(id: string, approved: boolean) {
  const { error } = await sb().from('reviews').update({ approved }).eq('id', id);
  if (error) throw error;
}
/** Staff add a review a customer sent them (WhatsApp, email, Facebook). Saved, then approved straight away. */
export async function addCustomerReview(input: { tourSlug: string; name: string; country: string; rating: number; text: string }) {
  const { data: auth } = await sb().auth.getUser();
  if (!auth.user) throw new Error('Please log in again.');
  const { data, error } = await sb().from('reviews').insert({
    user_id: auth.user.id, tour_slug: input.tourSlug, name: input.name.trim().slice(0, 60),
    country: input.country.trim().slice(0, 60) || null, rating: input.rating, text: input.text.trim(), approved: false,
  }).select('id').single();
  if (error) throw error;
  await setReviewApproved((data as { id: string }).id, true);
}
export async function deleteReview(id: string) {
  const { error } = await sb().from('reviews').delete().eq('id', id);
  if (error) throw error;
}

/** Story photos may be stored as full URLs or as paths in the public story-photos bucket. */
export const storyPhoto = (p: string) => (/^https?:/.test(p) ? p : sb().storage.from('story-photos').getPublicUrl(p).data.publicUrl);

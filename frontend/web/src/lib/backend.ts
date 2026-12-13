/**
 * Calls into the Supabase backend shared with the app: enquiries, bookings, payments, stays.
 * Edge Functions (submit-enquiry, create-booking, create-payment) must be deployed in the backend repo:
 *   npm run functions:deploy
 */
import { supabase } from './supabase';

export interface EnquiryInput {
  name: string;
  email: string;
  phone?: string;
  country?: string;
  startDate?: string;
  travellers?: string;
  budget?: string;
  tours?: string[];
  message?: string;
}

/** Plan-a-trip request → `enquiries` (+ email to the team). Fire-and-forget safe. */
export async function submitEnquiry(e: EnquiryInput) {
  if (!supabase) return null;
  const { data, error } = await supabase.functions.invoke('submit-enquiry', { body: e });
  if (error) throw error;
  return data as { ok: boolean; id: string | null; emailed: boolean };
}

export type BookingKind = 'hotel' | 'homestay' | 'cab' | 'flight' | 'ticket';
export interface BookingInput {
  kind: BookingKind;
  name: string;
  email: string;
  phone?: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  location?: string;
  destination?: string;
  guests?: number;
  details?: Record<string, unknown>;
  notes?: string;
  staySlug?: string;
}

/** Hotel / homestay / cab / flight / ticket request → `bookings` with a reference like MP-H-7K3Q9. */
export async function createBooking(b: BookingInput) {
  if (!supabase) return null;
  const { data, error } = await supabase.functions.invoke('create-booking', { body: b });
  if (error) throw error;
  return data as { ok: boolean; id: string | null; reference: string | null; emailed: boolean };
}

/** Fire-and-forget wrappers used by forms that also open WhatsApp / email: never block or throw. */
export const sendEnquiryQuietly = (e: EnquiryInput) => { void submitEnquiry(e).catch(() => {}); };
export const sendBookingQuietly = (b: BookingInput) => { void createBooking(b).catch(() => {}); };

/* ---------------------------------------------------------------- bookings (signed-in customer) */

export interface Booking {
  id: string;
  reference: string;
  created_at: string;
  kind: BookingKind;
  status: 'requested' | 'quoted' | 'accepted' | 'paid' | 'confirmed' | 'cancelled' | 'completed';
  start_date: string;
  end_date: string | null;
  location: string | null;
  destination: string | null;
  guests: number;
  details: Record<string, unknown>;
  notes: string | null;
  quote_usd: number | null;
  team_note: string | null;
  total_npr: number | null;
  pay_at_property: boolean;
  partner_status: 'pending' | 'accepted' | 'declined' | null;
  partner_note: string | null;
  paid_at: string | null;
}

export async function myBookings(): Promise<Booking[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return data as Booking[];
}

export async function acceptBooking(id: string) {
  const { error } = await supabase!.rpc('accept_booking', { booking_id: id });
  if (error) throw error;
}
export async function cancelBooking(id: string) {
  const { error } = await supabase!.rpc('cancel_booking', { booking_id: id });
  if (error) throw error;
}

/** Start paying an accepted booking; returns the provider page to open. */
export async function startPayment(bookingId: string, provider: 'khalti' | 'stripe') {
  const { data, error } = await supabase!.functions.invoke('create-payment', {
    body: { bookingId, provider, appReturnUrl: `${window.location.origin}/account?tab=bookings` },
  });
  if (error) throw error;
  return (data as { url: string }).url;
}

export interface MyEnquiry { id: string; created_at: string; status: string; start_date: string | null; travellers: string | null; budget: string | null; tour_slugs: string[]; message: string | null }

export async function myEnquiries(): Promise<MyEnquiry[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('enquiries').select('id, created_at, status, start_date, travellers, budget, tour_slugs, message').order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return data as MyEnquiry[];
}

/* ---------------------------------------------------------------- stays (live from the database) */

export interface Stay {
  slug: string; kind: 'hotel' | 'homestay'; name: string; city: string; address: string; images: string[];
  rating: number | null; reviews: number; max_guests: number; price_usd_night: number | null; price_from_npr: number | null;
  amenities: string[]; description: string; is_sample: boolean; star_rating: number | null; free_cancellation: boolean;
  breakfast_included: boolean; check_in_time: string | null; check_out_time: string | null; house_rules: string | null; partner_id: string | null;
}
export interface StayRoom { id: string; stay_slug: string; name: string; description: string | null; max_guests: number; beds: string | null; units: number; price_npr: number; breakfast_included: boolean; amenities: string[]; images: string[] }

export async function listStays(): Promise<Stay[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('stays').select('*').order('is_sample').order('sort_order');
  if (error) throw error;
  return data as Stay[];
}

export async function getStay(slug: string): Promise<{ stay: Stay | null; rooms: StayRoom[] }> {
  if (!supabase) return { stay: null, rooms: [] };
  const [s, r] = await Promise.all([
    supabase.from('stays').select('*').eq('slug', slug).maybeSingle(),
    supabase.from('stay_rooms').select('*').eq('stay_slug', slug).order('sort_order'),
  ]);
  if (s.error) throw s.error;
  return { stay: s.data as Stay | null, rooms: (r.data ?? []) as StayRoom[] };
}

export interface StayQuote { available: boolean; reason?: string; nights?: number; rooms?: number; total_npr?: number; nightly?: { day: string; price_npr: number }[] }

export async function quoteStay(room: string, checkIn: string, checkOut: string, rooms: number): Promise<StayQuote> {
  const { data, error } = await supabase!.rpc('quote_stay', { room, check_in: checkIn, check_out: checkOut, rooms });
  if (error) throw error;
  return data as StayQuote;
}

export async function requestStayBooking(p: { room: string; checkIn: string; checkOut: string; rooms: number; guests: number; payAtProperty: boolean; name: string; email: string; phone?: string; notes?: string }) {
  const { data, error } = await supabase!.rpc('request_stay_booking', {
    room: p.room, check_in: p.checkIn, check_out: p.checkOut, rooms: p.rooms, guests: p.guests, pay_at_property: p.payAtProperty,
    guest_name: p.name, guest_email: p.email, guest_phone: p.phone || null, notes: p.notes || null,
  });
  if (error) throw error;
  return data as { id: string; reference: string; total_npr: number; nights: number };
}

/** Image path from the database: bundled '/img/..' paths work as-is on the website, https:// URLs too. */
export const stayImage = (src?: string) => src || '/img/hero.jpg';

/* ---------------------------------------------------------------- saved trips (shared with the app) */

export async function fetchSavedTrips(): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('saved_trips').select('tour_slug').order('created_at');
  if (error) throw error;
  return (data ?? []).map((r) => r.tour_slug as string);
}

/** Bring the account's saved trips in line with `slugs` (only the differences are written). */
export async function syncSavedTrips(userId: string, slugs: string[], server: string[]) {
  if (!supabase) return;
  const add = slugs.filter((s) => !server.includes(s));
  const remove = server.filter((s) => !slugs.includes(s));
  if (add.length) {
    const { error } = await supabase.from('saved_trips').upsert(add.map((tour_slug) => ({ user_id: userId, tour_slug })), { onConflict: 'user_id,tour_slug', ignoreDuplicates: true });
    if (error) throw error;
  }
  if (remove.length) {
    const { error } = await supabase.from('saved_trips').delete().eq('user_id', userId).in('tour_slug', remove);
    if (error) throw error;
  }
}

/**
 * Partner portal data: the same tables, buckets and database functions the app's partner screens use.
 * Security is enforced in the database (row-level security + column grants), not here.
 */
import { supabase } from './supabase';

export type PartnerKind = 'hotel' | 'homestay' | 'cab' | 'trek';
export type PartnerStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'suspended';

export interface Partner {
  id: string; owner_id: string; kind: PartnerKind; status: PartnerStatus;
  business_name: string; owner_name: string | null; email: string | null; phone: string | null; whatsapp: string | null;
  city: string | null; address: string | null; pan_vat: string | null; rooms_count: number | null; about: string | null;
  bank_name: string | null; bank_account_name: string | null; bank_account_number: string | null; bank_branch: string | null;
  commission_pct: number; agreement_accepted_at: string | null; submitted_at: string | null; review_note: string | null;
}

/** Columns a partner may edit (matches the database's column grants). */
export const PARTNER_FIELDS = ['kind', 'business_name', 'owner_name', 'email', 'phone', 'whatsapp', 'city', 'address', 'pan_vat', 'rooms_count', 'about',
  'bank_name', 'bank_account_name', 'bank_account_number', 'bank_branch'] as const;
export type PartnerEdit = Partial<Pick<Partner, (typeof PARTNER_FIELDS)[number]>>;

export type DocType = 'owner_id' | 'pan_vat' | 'company_registration' | 'tourism_license' | 'homestay_registration' | 'bank_proof' | 'property_photo' | 'other';
export interface PartnerDoc { id: string; doc_type: DocType; path: string; file_name: string | null; mime: string | null; created_at: string }

export const DOC_LABELS: Record<DocType, string> = {
  owner_id: 'Owner’s citizenship or passport',
  pan_vat: 'PAN / VAT certificate',
  company_registration: 'Company registration',
  tourism_license: 'Tourism licence',
  homestay_registration: 'Homestay registration',
  bank_proof: 'Bank proof (cheque or statement)',
  property_photo: 'Photos of your property',
  other: 'Other documents',
};

/** Which documents the database requires before an application can be submitted. */
export function requiredDocs(kind: PartnerKind): { types: DocType[]; label: string }[] {
  const base = [{ types: ['owner_id'] as DocType[], label: DOC_LABELS.owner_id }, { types: ['pan_vat'] as DocType[], label: DOC_LABELS.pan_vat }];
  if (kind === 'hotel') base.push({ types: ['company_registration', 'tourism_license'], label: 'Company registration or tourism licence' });
  if (kind === 'homestay') base.push({ types: ['homestay_registration'], label: DOC_LABELS.homestay_registration });
  base.push({ types: ['property_photo'], label: 'At least one photo of your property' });
  return base;
}

const sb = () => { if (!supabase) throw new Error('Accounts are not switched on.'); return supabase; };
const uid = async () => { const { data } = await sb().auth.getUser(); if (!data.user) throw new Error('Please log in.'); return data.user.id; };
const safeName = (n: string) => n.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/-+/g, '-').slice(-60);

/* ---------------------------------------------------------------- application */

/** Set when an application was cancelled on a database that cannot delete it yet: the row is treated as gone. */
const CANCELLED_KEY = 'mp-partner-cancelled';
const cancelledId = () => { try { return localStorage.getItem(CANCELLED_KEY); } catch { return null; } };
const setCancelled = (id: string | null) => { try { if (id) localStorage.setItem(CANCELLED_KEY, id); else localStorage.removeItem(CANCELLED_KEY); } catch { /* storage off */ } };

export async function myPartner(): Promise<Partner | null> {
  const id = await uid();
  const { data, error } = await sb().from('partners').select('*').eq('owner_id', id).maybeSingle();
  if (error) throw error;
  const p = data as Partner | null;
  if (p && (p.status === 'draft' || p.status === 'rejected') && cancelledId() === p.id) return null;
  return p;
}

export async function startApplication(kind: PartnerKind, businessName: string, contact: { email?: string; phone?: string; owner?: string }) {
  const id = await uid();
  const row = { kind, business_name: businessName.trim(), email: contact.email || null, phone: contact.phone || null, owner_name: contact.owner || null };
  const { error } = await sb().from('partners').insert({ owner_id: id, ...row });
  if (error && error.code === '23505') {
    // an earlier cancelled draft still exists: reuse it for the new application
    const r = await sb().from('partners').update(row).eq('owner_id', id).in('status', ['draft', 'rejected']);
    if (r.error) throw r.error;
  } else if (error) throw error;
  setCancelled(null);
}

export async function saveApplication(partnerId: string, edit: PartnerEdit) {
  const row: Record<string, unknown> = {};
  for (const k of PARTNER_FIELDS) if (k in edit) row[k] = typeof edit[k] === 'string' ? (edit[k] as string).trim() || null : edit[k];
  const { error } = await sb().from('partners').update(row).eq('id', partnerId);
  if (error) throw error;
}

/** Agreement version recorded with the application (keep in step with the app's agreement). */
export const AGREEMENT_VERSION = 'partner-agreement-v1';

export async function submitApplication() {
  const { error } = await sb().rpc('submit_partner_application', { agreement: AGREEMENT_VERSION });
  if (error) throw error;
}

/**
 * Cancel the application so the person can start again.
 * Uses withdraw_partner_application() when the database has it (deletes everything, also after sending).
 * Older databases: clears a draft / rejected application and its documents instead.
 */
export async function cancelApplication(p: Partner): Promise<'deleted' | 'reset'> {
  const docs = await listDocs(p.id).catch(() => [] as PartnerDoc[]);
  const files = docs.map((d) => d.path);
  const { error } = await sb().rpc('withdraw_partner_application');
  if (!error) {
    if (files.length) await sb().storage.from('partner-docs').remove(files);
    return 'deleted';
  }
  const missing = error.code === 'PGRST202' || /could not find the function|schema cache/i.test(error.message);
  if (!missing) throw error;
  if (p.status !== 'draft' && p.status !== 'rejected') throw new Error('Your application is already with our team. Please contact us on WhatsApp to cancel it.');
  for (const d of docs) { const r = await sb().from('partner_documents').delete().eq('id', d.id); if (r.error) throw r.error; }
  if (files.length) await sb().storage.from('partner-docs').remove(files);
  const blank: Record<string, null> = {};
  for (const k of PARTNER_FIELDS) if (k !== 'kind' && k !== 'business_name') blank[k] = null;
  const r = await sb().from('partners').update(blank).eq('id', p.id);
  if (r.error) throw r.error;
  setCancelled(p.id);
  return 'reset';
}

/* ---------------------------------------------------------------- documents (private bucket) */

export async function listDocs(partnerId: string): Promise<PartnerDoc[]> {
  const { data, error } = await sb().from('partner_documents').select('*').eq('partner_id', partnerId).order('created_at');
  if (error) throw error;
  return data as PartnerDoc[];
}

export async function uploadDoc(partnerId: string, docType: DocType, file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Each file must be 10 MB or smaller.');
  if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) throw new Error('Please upload a JPG, PNG, WebP or PDF file.');
  const owner = await uid();
  const path = `${owner}/${Date.now()}-${safeName(file.name)}`;
  const up = await sb().storage.from('partner-docs').upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw up.error;
  const { error } = await sb().from('partner_documents').insert({ partner_id: partnerId, doc_type: docType, path, file_name: file.name.slice(0, 200), mime: file.type });
  if (error) { await sb().storage.from('partner-docs').remove([path]); throw error; }
}

export async function removeDoc(doc: PartnerDoc) {
  const { error } = await sb().from('partner_documents').delete().eq('id', doc.id);
  if (error) throw error;
  await sb().storage.from('partner-docs').remove([doc.path]);
}

/** Short-lived private link to view an uploaded document. */
export async function docLink(doc: PartnerDoc) {
  const { data, error } = await sb().storage.from('partner-docs').createSignedUrl(doc.path, 120);
  if (error) throw error;
  return data.signedUrl;
}

/* ---------------------------------------------------------------- listing */

export interface Listing {
  slug: string; kind: 'hotel' | 'homestay'; name: string; city: string; address: string; images: string[]; description: string; amenities: string[];
  star_rating: number | null; free_cancellation: boolean; breakfast_included: boolean; check_in_time: string | null; check_out_time: string | null;
  house_rules: string | null; status: 'draft' | 'pending' | 'live' | 'rejected' | 'paused'; review_note: string | null; price_from_npr: number | null;
}
export const LISTING_FIELDS = ['name', 'city', 'address', 'images', 'description', 'amenities', 'star_rating', 'free_cancellation', 'check_in_time', 'check_out_time', 'house_rules'] as const;

export async function myListing(partnerId: string): Promise<Listing | null> {
  const { data, error } = await sb().from('stays').select('*').eq('partner_id', partnerId).maybeSingle();
  if (error) throw error;
  return data as Listing | null;
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export async function createListing(p: Partner) {
  const slug = `${slugify(p.business_name) || 'stay'}-${Math.random().toString(36).slice(2, 6)}`;
  const { error } = await sb().from('stays').insert({
    slug, partner_id: p.id, kind: p.kind === 'homestay' ? 'homestay' : 'hotel', name: p.business_name, city: p.city || 'Kathmandu',
    address: p.address || '', description: p.about || '', status: 'draft', published: true, is_sample: false,
  });
  if (error) throw error;
  return slug;
}

export async function saveListing(slug: string, edit: Partial<Listing>) {
  const row: Record<string, unknown> = {};
  for (const k of LISTING_FIELDS) if (k in edit) row[k] = edit[k];
  const { error } = await sb().from('stays').update(row).eq('slug', slug);
  if (error) throw error;
}

export async function uploadListingPhoto(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) throw new Error('Each photo must be 5 MB or smaller.');
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Please upload JPG, PNG or WebP photos.');
  const owner = await uid();
  const path = `${owner}/${Date.now()}-${safeName(file.name)}`;
  const { error } = await sb().storage.from('listing-photos').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return sb().storage.from('listing-photos').getPublicUrl(path).data.publicUrl;
}

export async function submitListing(slug: string) {
  const { error } = await sb().rpc('submit_listing', { stay: slug });
  if (error) throw error;
}
export async function setListingPaused(slug: string, paused: boolean) {
  const { error } = await sb().rpc('set_listing_paused', { stay: slug, paused });
  if (error) throw error;
}

/* ---------------------------------------------------------------- rooms */

export interface Room { id: string; stay_slug: string; name: string; description: string | null; max_guests: number; beds: string | null; units: number; price_npr: number; breakfast_included: boolean; amenities: string[]; images: string[]; sort_order: number }
export type RoomInput = Omit<Room, 'id' | 'stay_slug' | 'sort_order'>;

export async function listRooms(slug: string): Promise<Room[]> {
  const { data, error } = await sb().from('stay_rooms').select('*').eq('stay_slug', slug).order('sort_order').order('created_at');
  if (error) throw error;
  return data as Room[];
}
export async function addRoom(slug: string, r: RoomInput, sort: number) {
  const { error } = await sb().from('stay_rooms').insert({ ...r, stay_slug: slug, sort_order: sort });
  if (error) throw error;
}
export async function updateRoom(id: string, r: Partial<RoomInput>) {
  const { error } = await sb().from('stay_rooms').update(r).eq('id', id);
  if (error) throw error;
}
export async function deleteRoom(id: string) {
  const { error } = await sb().from('stay_rooms').delete().eq('id', id);
  if (error) throw error;
}

/* ---------------------------------------------------------------- calendar */

export interface CalendarDay { day: string; price_npr: number; closed: boolean; booked: number; units: number; special: boolean }

export async function roomCalendar(room: string, from: string, to: string): Promise<CalendarDay[]> {
  const { data, error } = await sb().rpc('room_calendar_view', { room, from_day: from, to_day: to });
  if (error) throw error;
  return data as CalendarDay[];
}

export async function setRoomDays(room: string, days: string[], change: { closed?: boolean; price?: number; resetPrice?: boolean }) {
  const { error } = await sb().rpc('set_room_days', {
    room, days, set_closed: change.closed ?? null, set_price: change.price ?? null, reset_price: change.resetPrice ?? false,
  });
  if (error) throw error;
}

/* ---------------------------------------------------------------- booking requests */

export interface PartnerBooking {
  id: string; reference: string; status: string; partner_status: 'pending' | 'accepted' | 'declined'; partner_deadline: string | null; created_at: string;
  start_date: string; end_date: string; nights: number | null; rooms_count: number; guests: number; room_name: string | null;
  total_npr: number | null; commission_npr: number | null; pay_at_property: boolean; guest_name: string; guest_email: string | null; guest_phone: string | null;
  notes: string | null; partner_note: string | null;
}

export async function partnerBookings(): Promise<PartnerBooking[]> {
  const { data, error } = await sb().rpc('partner_bookings');
  if (error) throw error;
  return data as PartnerBooking[];
}

export async function respondToBooking(id: string, accept: boolean, note?: string) {
  const { error } = await sb().rpc('partner_respond', { booking: id, accept, note: note || null });
  if (error) throw error;
}

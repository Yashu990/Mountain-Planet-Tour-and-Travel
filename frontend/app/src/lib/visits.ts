/**
 * Anonymous visit tracking for the admin Sales & Analytics funnel (same table as the website).
 * Sends only a random id for this app session, the screen path and what kind of screen it is.
 * No name, email or user id. Staff, partner and account screens are not counted.
 */
import { supabase } from './supabase';

const SKIP = /^\/(admin|partner|account|auth|welcome|bookings)\b/;
// New id each time the app starts: one app session = one visit.
const visitId = `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
let last = '';

function kindOf(path: string): { kind: 'home' | 'browse' | 'property' | 'tour' | 'other'; slug?: string } {
  if (path === '/') return { kind: 'home' };
  const stay = path.match(/^\/stays\/([^/]+)$/);
  if (stay) return { kind: 'property', slug: stay[1] };
  const tour = path.match(/^\/tour\/([^/]+)$/);
  if (tour) return { kind: 'tour', slug: tour[1] };
  if (/^\/(stays|hotels|treks|explore|map|destinations)\b/.test(path)) return { kind: 'browse' };
  return { kind: 'other' };
}

export function trackVisit(path: string) {
  if (!supabase || !path || SKIP.test(path) || path === last) return;
  last = path;
  const { kind, slug } = kindOf(path);
  supabase.rpc('track_view', { visit: visitId, page: path, page_kind: kind, page_slug: slug ?? null, src: 'app', ref: null }).then(() => undefined, () => undefined);
}

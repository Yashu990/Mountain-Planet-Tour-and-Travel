/**
 * Anonymous visit tracking for the admin Sales & Analytics funnel.
 * Sends only: a random id for this visit (kept in sessionStorage, so it resets when the tab closes), the page path,
 * what kind of page it is, and the referring site's domain. No name, email, user id or IP is stored by us.
 * Staff, partner and account pages are not counted; automated browsers are skipped.
 */
import { supabase } from './supabase';

const SKIP = /^\/(admin|partner|account|login|register|forgot-password|reset-password)\b/;

function visitId() {
  try {
    let id = sessionStorage.getItem('mp-visit');
    if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('mp-visit', id); }
    return id;
  } catch {
    return null;
  }
}

function kindOf(path: string): { kind: 'home' | 'browse' | 'property' | 'tour' | 'other'; slug?: string } {
  if (path === '/') return { kind: 'home' };
  const book = path.match(/^\/book\/([^/]+)/);
  if (book) return { kind: 'property', slug: book[1] };
  const tour = path.match(/^\/(tour|yatra)\/([^/]+)/);
  if (tour) return { kind: 'tour', slug: tour[2] };
  if (/^\/(stays|homestays|explore|yatra|destinations|car-rentals|flights|activities|heritage)\b/.test(path)) return { kind: 'browse' };
  return { kind: 'other' };
}

let first = true;
let last = '';
export function trackPage(path: string) {
  if (!supabase || SKIP.test(path) || path === last || (typeof navigator !== 'undefined' && navigator.webdriver)) return;
  last = path;
  const id = visitId();
  if (!id) return;
  let ref: string | null = null;
  if (first && document.referrer) {
    try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) ref = h.replace(/^www\./, ''); } catch { /* ignore */ }
  }
  first = false;
  const { kind, slug } = kindOf(path);
  void supabase.rpc('track_view', { visit: id, page: path, page_kind: kind, page_slug: slug ?? null, src: 'web', ref }).then(() => undefined, () => undefined);
}

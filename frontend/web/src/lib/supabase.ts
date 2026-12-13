/**
 * The website talks to the same Supabase project as the Mountain Planet app (backend in a separate repo):
 * one set of customer accounts, saved trips, stories, enquiries, bookings, stays and partners.
 *
 * VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are the project URL and the publishable key. Both are public
 * by design; row-level security in the database decides what each visitor may read or write.
 * Never put the secret / service_role key in the website.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const supabaseEnabled = Boolean(url && key);

export const supabase: SupabaseClient | null = supabaseEnabled
  ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

/** Website address for links in confirmation / reset emails (must be listed in Supabase → Auth → Redirect URLs). */
export const siteUrl = () => window.location.origin;

/** Plain-English message from a Supabase or Edge Function error. */
export function errorText(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const m = (e as { message?: string } | null)?.message ?? '';
  if (/Invalid login credentials/i.test(m)) return 'Email or password is incorrect.';
  if (/Email not confirmed/i.test(m)) return 'Please confirm your email first. We sent you a link when you signed up.';
  if (/User already registered/i.test(m)) return 'An account with this email already exists. Please log in or reset your password.';
  if (/Password should be at least/i.test(m)) return 'Use at least 8 characters, with a letter and a number.';
  if (/rate limit|too many/i.test(m)) return 'Too many attempts. Please wait a few minutes and try again.';
  if (/Failed to fetch|NetworkError|Failed to send a request/i.test(m)) return 'We could not reach the server. Please check your connection and try again.';
  return m || fallback;
}

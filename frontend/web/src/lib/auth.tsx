/**
 * Customer accounts through Supabase Auth: the same accounts as the Mountain Planet app.
 * Profile details live in `profiles` (created automatically on sign-up by a database trigger).
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseEnabled, siteUrl, errorText } from './supabase';

export interface User { id: string; email: string; name: string; phone: string; country: string; createdAt: string; avatarUrl?: string; role?: 'customer' | 'admin'; /** Hotel / homestay partner account (kept out of the customer area). */ isPartner?: boolean; /** Number of customer bookings on this account. */ bookings?: number }

/** One account = one area: admin → /admin, partner → /partner, everyone else → the customer area. */
export const accountArea = (u: User | null | undefined): 'admin' | 'partner' | 'customer' => (u?.role === 'admin' ? 'admin' : u?.isPartner ? 'partner' : 'customer');

export class AuthError extends Error {}

interface AuthValue {
  /** false when the website runs without Supabase (login is hidden) */
  enabled: boolean;
  user: User | null;
  loading: boolean;
  /** true right after opening a password-reset link (the user may now choose a new password) */
  recovering: boolean;
  login: (email: string, password: string) => Promise<User>;
  /** Returns 'confirm' when the account needs email confirmation before first login. */
  register: (input: { name: string; email: string; password: string; phone?: string; next?: string }) => Promise<'signed-in' | 'confirm'>;
  logout: () => Promise<void>;
  forgot: (email: string) => Promise<void>;
  setNewPassword: (password: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  updateProfile: (p: { name?: string; phone?: string; country?: string }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

async function loadUser(session: Session | null): Promise<User | null> {
  if (!session?.user || !supabase) return null;
  const u = session.user;
  const [{ data: p }, { data: partner }, { count }] = await Promise.all([
    supabase.from('profiles').select('full_name, phone, country, avatar_url, role').eq('id', u.id).maybeSingle(),
    supabase.from('partners').select('id').eq('owner_id', u.id).maybeSingle(),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', u.id),
  ]);
  return {
    id: u.id,
    email: u.email ?? '',
    name: (p?.full_name as string) || (u.user_metadata?.full_name as string) || (u.email ?? '').split('@')[0],
    phone: (p?.phone as string) ?? '',
    country: (p?.country as string) ?? '',
    createdAt: u.created_at,
    avatarUrl: (p?.avatar_url as string) ?? undefined,
    role: (p?.role as 'customer' | 'admin') ?? 'customer',
    isPartner: !!partner,
    bookings: count ?? 0,
  };
}

const fail = (e: unknown): never => { throw new AuthError(errorText(e)); };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(supabaseEnabled);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const u = await loadUser(data.session);
      if (alive) { setUser(u); setLoading(false); }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      // load profile outside the callback (Supabase recommends not awaiting inside it)
      setTimeout(async () => { const u = await loadUser(session); if (alive) { setUser(u); setLoading(false); } }, 0);
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    setUser(await loadUser(data.session));
  }, []);

  const value: AuthValue = {
    enabled: supabaseEnabled,
    user,
    loading,
    recovering,
    async login(email, password) {
      const { data, error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
      if (error) fail(error);
      const u = await loadUser(data.session);
      setUser(u);
      return u!;
    },
    async register({ name, email, password, phone, next }) {
      const back = next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
      rememberNext(back);
      const { data, error } = await supabase!.auth.signUp({
        email: email.trim(),
        password,
        // the confirmation email brings them back to where they signed up (e.g. the partner application)
        options: { data: { full_name: name.trim() }, emailRedirectTo: `${siteUrl()}${back}` },
      });
      if (error) fail(error);
      // Supabase hides "already registered" by returning a user with no identities
      if (data.user && (data.user.identities?.length ?? 0) === 0) throw new AuthError('An account with this email already exists. Please log in or reset your password.');
      if (data.session) {
        if (phone) await supabase!.from('profiles').update({ phone }).eq('id', data.session.user.id);
        setUser(await loadUser(data.session));
        return 'signed-in';
      }
      return 'confirm';
    },
    async logout() {
      await supabase?.auth.signOut();
      setUser(null);
    },
    async forgot(email) {
      const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${siteUrl()}/reset-password` });
      if (error) fail(error);
    },
    async setNewPassword(password) {
      const { error } = await supabase!.auth.updateUser({ password });
      if (error) fail(error);
      setRecovering(false);
      await refresh();
    },
    async changePassword(current, next) {
      if (!user) throw new AuthError('Please log in.');
      // confirm the current password first
      const { error: e1 } = await supabase!.auth.signInWithPassword({ email: user.email, password: current });
      if (e1) throw new AuthError('Your current password is incorrect.');
      const { error } = await supabase!.auth.updateUser({ password: next });
      if (error) fail(error);
      // end sessions on other devices
      await supabase!.auth.signOut({ scope: 'others' });
    },
    async updateProfile(p) {
      if (!user) throw new AuthError('Please log in.');
      const row: Record<string, string> = {};
      if (p.name !== undefined) row.full_name = p.name.trim();
      if (p.phone !== undefined) row.phone = p.phone.trim();
      if (p.country !== undefined) row.country = p.country.trim();
      const { error } = await supabase!.from('profiles').update(row).eq('id', user.id);
      if (error) fail(error);
      await refresh();
    },
    async deleteAccount() {
      const { error } = await supabase!.functions.invoke('delete-account', { body: {} });
      if (error) throw new AuthError('We could not delete your account right now. Please contact us and we will do it for you.');
      await supabase!.auth.signOut();
      setUser(null);
    },
    refresh,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/* After the email confirmation link signs someone in, send them where they were going (backup for when
   Supabase falls back to the site's main URL). Kept for 3 days. */
const NEXT_KEY = 'mp-next-after-confirm';
function rememberNext(path: string) {
  try { if (path !== '/account') localStorage.setItem(NEXT_KEY, JSON.stringify({ path, at: Date.now() })); } catch { /* storage off */ }
}
export function takeRememberedNext(): string | null {
  try {
    const raw = localStorage.getItem(NEXT_KEY);
    if (!raw) return null;
    localStorage.removeItem(NEXT_KEY);
    const { path, at } = JSON.parse(raw) as { path: string; at: number };
    return Date.now() - at < 3 * 864e5 && typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : null;
  } catch { return null; }
}

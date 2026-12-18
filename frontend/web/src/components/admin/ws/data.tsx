/* Admin dashboard data: loads everything staff need once (partners, listings, bookings, documents, users,
   reviews, stories) and shares it with every page. Every read is checked by the database (is_admin()). */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, errorText } from '../../../lib/supabase';
import type { AdminBooking, AdminListing, AdminPartner, AdminReview, AdminStory } from '../../../lib/admin';
import type { PartnerDoc } from '../../../lib/partner';

export type AdminDoc = PartnerDoc & { partner_id: string };
export type Page = 'overview' | 'partners' | 'documents' | 'listings' | 'bookings' | 'users' | 'finance' | 'analytics' | 'reviews';

export interface AdminUser {
  id: string; email: string; full_name: string | null; phone: string | null; country: string | null; role: string;
  created_at: string; last_sign_in_at: string | null; is_partner: boolean; bookings: number; spent_npr: number; spent_usd: number;
}

interface Data {
  partners: AdminPartner[]; listings: AdminListing[]; bookings: AdminBooking[]; docs: AdminDoc[]; users: AdminUser[];
  reviews: AdminReview[]; stories: AdminStory[];
}

interface Ctx extends Data {
  loaded: boolean; error: string; reload: () => Promise<void>;
  go: (p: Page, q?: string) => void; query: string;
  /** Average approved rating per stay slug. */
  ratingOf: (slug: string | null | undefined) => { avg: number; n: number } | null;
  listingOf: (partnerId: string) => AdminListing | undefined;
  partnerOf: (id: string | null) => AdminPartner | undefined;
}

const C = createContext<Ctx | null>(null);
export const useAdmin = () => { const c = useContext(C); if (!c) throw new Error('useAdmin outside provider'); return c; };

const EMPTY: Data = { partners: [], listings: [], bookings: [], docs: [], users: [], reviews: [], stories: [] };

export function AdminProvider({ children, go, query }: { children: ReactNode; go: (p: Page, q?: string) => void; query: string }) {
  const [data, setData] = useState<Data>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!supabase) return;
    const sb = supabase;
    try {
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
      if (bad?.error) throw bad.error;
      setData({
        partners: p.data as AdminPartner[], listings: l.data as AdminListing[], bookings: b.data as AdminBooking[], docs: d.data as AdminDoc[],
        users: (u.data as AdminUser[]).map((x) => ({ ...x, bookings: Number(x.bookings), spent_npr: Number(x.spent_npr), spent_usd: Number(x.spent_usd) })),
        reviews: r.data as AdminReview[], stories: s.data as AdminStory[],
      });
      setError('');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load of the admin data
    void reload();
  }, [reload]);

  const value = useMemo<Ctx>(() => {
    const ratings = new Map<string, { sum: number; n: number }>();
    for (const r of data.reviews) if (r.approved && r.stay_slug) { const x = ratings.get(r.stay_slug) ?? { sum: 0, n: 0 }; x.sum += r.rating; x.n++; ratings.set(r.stay_slug, x); }
    const byPartner = new Map(data.listings.map((l) => [l.partner_id, l]));
    const partners = new Map(data.partners.map((p) => [p.id, p]));
    return {
      ...data, loaded, error, reload, go, query,
      ratingOf: (slug) => { const x = slug ? ratings.get(slug) : undefined; return x ? { avg: x.sum / x.n, n: x.n } : null; },
      listingOf: (id) => byPartner.get(id),
      partnerOf: (id) => (id ? partners.get(id) : undefined),
    };
  }, [data, loaded, error, reload, go, query]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

/* ---------------------------------------------------------------- helpers shared by pages */
export const pid = (id: string) => `#MP-${id.slice(0, 6).toUpperCase()}`;
export const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
/** Booking value in NPR for partner stays; tours/treks are priced in US$. */
export const isStay = (b: AdminBooking) => !!b.partner_id || b.total_npr != null;
export const live = (b: AdminBooking) => b.status !== 'cancelled';

/* One shared data source for every partner extranet page. */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../../../lib/supabase';
import { listRooms, roomCalendar, type Partner, type PartnerBooking, type Listing, type Room, type CalendarDay } from '../../../lib/partner';
import { shift, today } from './kit';

export type Review = { id: string; name: string; country: string | null; rating: number; text: string; created_at: string; partner_reply: string | null; partner_reply_at: string | null };
export type Page = 'dashboard' | 'reservations' | 'inventory' | 'rates' | 'revenue' | 'reviews' | 'payments' | 'settings' | 'profile' | 'support';

/** Room calendars are loaded for this window around today (analytics + rates grid use it). */
export const CAL_FROM = -120, CAL_TO = 90;

interface Ws {
  partner: Partner;
  listing: Listing;
  bookings: PartnerBooking[];
  loadingBookings: boolean;
  rooms: Room[] | null;
  cal: Map<string, CalendarDay[]>;
  reviews: Review[] | null;
  reloadBookings: () => Promise<void>;
  reloadListing: () => Promise<void>;
  reloadRooms: () => Promise<void>;
  reloadReviews: () => Promise<void>;
  go: (p: Page, query?: string) => void;
  query: string;
}
const Ctx = createContext<Ws | null>(null);
export const useWs = () => { const v = useContext(Ctx); if (!v) throw new Error('outside workspace'); return v; };

export function WsProvider({ partner, listing, bookings, reloadBookings, reloadListing, go, query, children }: {
  partner: Partner; listing: Listing; bookings: PartnerBooking[] | null; reloadBookings: () => Promise<void>; reloadListing: () => Promise<void>;
  go: (p: Page, query?: string) => void; query: string; children: ReactNode;
}) {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [cal, setCal] = useState<Map<string, CalendarDay[]>>(new Map());
  const [reviews, setReviews] = useState<Review[] | null>(null);

  const reloadRooms = useCallback(async () => {
    try {
      const r = await listRooms(listing.slug);
      setRooms(r);
      const t = today();
      const all = await Promise.all(r.map((x) => roomCalendar(x.id, shift(t, CAL_FROM), shift(t, CAL_TO)).then((d) => [x.id, d] as const).catch(() => [x.id, [] as CalendarDay[]] as const)));
      setCal(new Map(all));
    } catch { setRooms([]); }
  }, [listing.slug]);

  const reloadReviews = useCallback(async () => {
    if (!supabase) return setReviews([]);
    const { data } = await supabase.from('reviews').select('id,name,country,rating,text,created_at,partner_reply,partner_reply_at')
      .eq('stay_slug', listing.slug).eq('approved', true).order('created_at', { ascending: false }).limit(500);
    setReviews((data as Review[]) ?? []);
  }, [listing.slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading the workspace data once per listing
    void reloadRooms();
    void reloadReviews();
  }, [reloadRooms, reloadReviews]);

  return (
    <Ctx.Provider value={{ partner, listing, bookings: bookings ?? [], loadingBookings: !bookings, rooms, cal, reviews, reloadBookings, reloadListing, reloadRooms, reloadReviews, go, query }}>
      {children}
    </Ctx.Provider>
  );
}

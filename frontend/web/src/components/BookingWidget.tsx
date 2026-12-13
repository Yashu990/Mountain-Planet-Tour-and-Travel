import { useEffect, useMemo, useRef, useState } from 'react';
import { SlideBackdrop, SlideCaption, useAutoSlide, type HeroSlide } from './HeroSlides';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Plane, BedDouble, House, Luggage, Car, Mountain, MapPin, CalendarDays, Users, Search, Clock, Info, Mail, X, ArrowRight, CircleAlert, DoorOpen, Compass, Pencil, ArrowLeftRight, CheckCircle2, Loader2, PlaneTakeoff, Route } from 'lucide-react';
import { WHATSAPP_NUMBER, FLIGHT_ROUTES, STAY_CATEGORIES, HOMESTAY_REGIONS, VEHICLES, ROAD_ROUTES, type ServiceId } from '../data/services';
import { tours, CONTACT, type Tour, type Category } from '../data/tours';
import { destinations, slug } from '../data/destinations';
import { sendBookingQuietly, sendEnquiryQuietly } from '../lib/backend';
import { useAuth } from '../lib/auth';

/* ------------------------------------------------------------------ form definition */

type Base = { key: string; label: string; icon: typeof MapPin; required?: boolean };
type Field =
  | (Base & { type: 'text'; placeholder: string; list?: string })
  | (Base & { type: 'date'; after?: string })
  | (Base & { type: 'select'; options: string[] });

interface Tab {
  id: ServiceId;
  label: string;
  short: string;
  icon: typeof MapPin;
  submit: string;
  /** 'discover' shows real results from the site's tours; 'enquiry' turns the search into a request. */
  mode: 'discover' | 'enquiry';
  hint: string;
  fields: Field[];
}

const travellers = ['1 traveller', '2 travellers', '3 travellers', '4 travellers', '5–8 travellers', '9+ travellers'];
const guests = ['1 adult', '2 adults', '2 adults + 1 child', '2 adults + 2 children', '3 adults', '4 adults', '5+ guests'];
const VEHICLE_OPTIONS = ['Any vehicle', 'Private car', 'SUV', 'Jeep (4×4)', 'Tourist van', 'Tourist bus', 'Airport transfer'];
const VEHICLE_IDS: Record<string, string> = { 'Private car': 'car', SUV: 'suv', 'Jeep (4×4)': 'jeep', 'Tourist van': 'van', 'Tourist bus': 'bus', 'Airport transfer': 'airport' };

const ACTIVITIES: { label: string; cats: Category[] }[] = ([
  { label: 'Any activity', cats: [] },
  { label: 'Trekking', cats: ['Trekking'] },
  { label: 'Cultural tour & sightseeing', cats: ['Culture'] },
  { label: 'Pilgrimage (Kailash, Muktinath)', cats: ['Pilgrimage'] },
  { label: 'Peak climbing', cats: ['Peak Climbing'] },
  { label: 'Wildlife safari', cats: ['Wildlife'] },
  { label: 'Adventure (paragliding, rafting)', cats: ['Adventure'] },
  { label: 'Helicopter tour', cats: ['Heli Tours'] },
] as { label: string; cats: Category[] }[]).filter((a) => !a.cats.length || tours.some((t) => a.cats.includes(t.category)));

const DURATIONS: { label: string; f: (d: number) => boolean; param?: string }[] = [
  { label: 'Any length', f: () => true },
  { label: '1–5 days', f: (d) => d <= 5, param: 'short' },
  { label: '6–12 days', f: (d) => d >= 6 && d <= 12, param: 'mid' },
  { label: '13+ days', f: (d) => d >= 13, param: 'long' },
];

const TABS: Tab[] = [
  {
    id: 'flights', label: 'Flights', short: 'Flights', icon: Plane, submit: 'Search flights', mode: 'enquiry',
    hint: 'Domestic and international flight requests. We check schedules and fares with airlines and reply to you.',
    fields: [
      { key: 'From', label: 'From', type: 'text', placeholder: 'Kathmandu', icon: PlaneTakeoff, required: true, list: 'mp-airports' },
      { key: 'To', label: 'To', type: 'text', placeholder: 'Lukla, Pokhara, Jomsom…', icon: MapPin, required: true, list: 'mp-airports' },
      { key: 'Departure', label: 'Departure', type: 'date', icon: CalendarDays, required: true },
      { key: 'Return', label: 'Return (optional)', type: 'date', icon: CalendarDays, after: 'Departure' },
      { key: 'Travellers', label: 'Travellers', type: 'select', options: travellers, icon: Users },
    ],
  },
  {
    id: 'hotels', label: 'Hotels', short: 'Hotels', icon: BedDouble, submit: 'Search hotels', mode: 'enquiry',
    hint: 'Tell us where and when. Our team sends hand-picked hotels with current prices.',
    fields: [
      { key: 'Destination', label: 'Destination', type: 'text', placeholder: 'Kathmandu, Pokhara, Chitwan…', icon: MapPin, required: true, list: 'mp-places' },
      { key: 'Check-in', label: 'Check-in', type: 'date', icon: CalendarDays, required: true },
      { key: 'Check-out', label: 'Check-out', type: 'date', icon: CalendarDays, required: true, after: 'Check-in' },
      { key: 'Guests', label: 'Guests', type: 'select', options: guests, icon: Users },
      { key: 'Rooms', label: 'Rooms', type: 'select', options: ['1 room', '2 rooms', '3 rooms', '4 rooms', '5+ rooms'], icon: DoorOpen },
    ],
  },
  {
    id: 'homestays', label: 'Homestays', short: 'Homestays', icon: House, submit: 'Find homestays', mode: 'enquiry',
    hint: 'Stay with a local family. We match you with a homestay that suits your route and dates.',
    fields: [
      { key: 'Location', label: 'Location', type: 'text', placeholder: 'Ghandruk, Bandipur, Chitwan…', icon: MapPin, required: true, list: 'mp-places' },
      { key: 'Check-in', label: 'Check-in', type: 'date', icon: CalendarDays, required: true },
      { key: 'Check-out', label: 'Check-out', type: 'date', icon: CalendarDays, required: true, after: 'Check-in' },
      { key: 'Guests', label: 'Guests', type: 'select', options: guests, icon: Users },
    ],
  },
  {
    id: 'packages', label: 'Holiday Packages', short: 'Packages', icon: Luggage, submit: 'Search packages', mode: 'discover',
    hint: 'Search our published holiday packages.',
    fields: [
      { key: 'Destination', label: 'Destination', type: 'text', placeholder: 'Everest, Annapurna, Pokhara…', icon: MapPin, list: 'mp-places' },
      { key: 'Travel date', label: 'Travel date', type: 'date', icon: CalendarDays },
      { key: 'Travellers', label: 'Travellers', type: 'select', options: travellers, icon: Users },
      { key: 'Duration', label: 'Duration', type: 'select', options: DURATIONS.map((d) => d.label), icon: Clock },
    ],
  },
  {
    id: 'cars', label: 'Car Rentals', short: 'Cars', icon: Car, submit: 'Find a vehicle', mode: 'enquiry',
    hint: 'Every vehicle comes with a driver. We confirm the right vehicle, availability and price.',
    fields: [
      { key: 'Pickup location', label: 'Pickup', type: 'text', placeholder: 'Kathmandu airport, Thamel…', icon: MapPin, required: true, list: 'mp-places' },
      { key: 'Drop-off location', label: 'Drop-off', type: 'text', placeholder: 'Pokhara, Chitwan, same place…', icon: MapPin, list: 'mp-places' },
      { key: 'Pickup date', label: 'Pickup date', type: 'date', icon: CalendarDays, required: true },
      { key: 'Return date', label: 'Return date', type: 'date', icon: CalendarDays, after: 'Pickup date' },
      { key: 'Vehicle type', label: 'Vehicle', type: 'select', options: VEHICLE_OPTIONS, icon: Car },
    ],
  },
  {
    id: 'tours', label: 'Tours & Activities', short: 'Activities', icon: Mountain, submit: 'Search activities', mode: 'discover',
    hint: 'Search our published tours and activities.',
    fields: [
      { key: 'Destination', label: 'Destination', type: 'text', placeholder: 'Pokhara, Chitwan, Everest…', icon: MapPin, list: 'mp-places' },
      { key: 'Activity type', label: 'Activity', type: 'select', options: ACTIVITIES.map((a) => a.label), icon: Compass },
      { key: 'Travel date', label: 'Travel date', type: 'date', icon: CalendarDays },
      { key: 'Travellers', label: 'Travellers', type: 'select', options: travellers, icon: Users },
    ],
  },
];

const PLACES = ['Kathmandu', 'Pokhara', 'Chitwan', 'Everest', 'Annapurna', 'Langtang', 'Mustang', 'Janakpur', 'Lumbini', 'Bhaktapur', 'Nagarkot', 'Bandipur', 'Ghandruk', 'Lukla'];
const AIRPORTS = ['Kathmandu', 'Pokhara', 'Lukla', 'Ramechhap', 'Jomsom', 'Bharatpur (Chitwan)', 'Bhairahawa (Lumbini)', 'Janakpur', 'Biratnagar', 'Bhadrapur', 'Tumlingtar', 'Nepalgunj', 'Dhangadhi', 'Simara', 'Simikot', 'Jumla', 'Delhi', 'Dubai', 'Doha', 'Bangkok'];


/* ------------------------------------------------------------------ portal search bar helpers */

const AIRPORT_INFO: Record<string, string> = {
  kathmandu: '[KTM] Tribhuvan International Airport',
  pokhara: '[PKR] Pokhara International Airport',
  ramechhap: '[RHP] Ramechhap (Manthali) Airport',
  tumlingtar: '[TMI] Tumlingtar Airport',
  bhadrapur: '[BDP] Bhadrapur Airport',
  dhangadhi: '[DHI] Dhangadhi Airport',
  simara: '[SIF] Simara Airport',
  simikot: '[IMK] Simikot Airport',
  jumla: '[JUM] Jumla Airport',
  delhi: '[DEL] Indira Gandhi International Airport',
  dubai: '[DXB] Dubai International Airport',
  doha: '[DOH] Hamad International Airport',
  bangkok: '[BKK] Suvarnabhumi Airport',
  lukla: '[LUA] Tenzing-Hillary Airport',
  jomsom: '[JMO] Jomsom Airport',
  bharatpur: '[BHR] Bharatpur Airport, for Chitwan',
  bhairahawa: '[BWA] Gautam Buddha International Airport',
  janakpur: '[JKR] Janakpur Airport',
  biratnagar: '[BIR] Biratnagar Airport',
  nepalgunj: '[KEP] Nepalgunj Airport',
};

/** "2026-11-30" → { day: '30', month: "Nov'2026", weekday: 'Monday' } for the big date display. */
function bigDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return { day: iso, month: '', weekday: '' };
  return {
    day: String(d.getDate()),
    month: `${d.toLocaleDateString('en-GB', { month: 'short' })}'${d.getFullYear()}`,
    weekday: d.toLocaleDateString('en-GB', { weekday: 'long' }),
  };
}

/** The small line under each value in the search bar. */
function subLine(tab: ServiceId, f: Field, val: string): string {
  if (f.type === 'date') return val ? bigDate(val).weekday : f.required ? 'Tap to choose' : 'Optional';
  if (f.type === 'select') {
    const subs: Record<string, string> = { Travellers: 'Adults & children', Guests: 'Who is staying', Rooms: 'Rooms needed', Duration: 'Trip length', 'Vehicle type': 'With a local driver', 'Activity type': 'What you’d like to do' };
    return subs[f.key] ?? '';
  }
  const v = norm(val);
  if (tab === 'flights') return AIRPORT_INFO[v.split(' ')[0]] ?? 'City or airport in Nepal';
  const d = destinations.find((x) => norm(x.name) === v || norm(x.name).startsWith(v) && v.length > 3);
  if (d && v) return d.tagline ?? d.fact;
  const hints: Record<string, string> = { Destination: 'Region, trek or city', Location: 'Village or region', 'Pickup location': 'Airport, hotel or town', 'Drop-off location': 'Town, trailhead or same place' };
  return hints[f.key] ?? '';
}

type QuickPick = { title: string; sub: string; set: Record<string, string> };
const QUICK_PICKS: Record<ServiceId, QuickPick[]> = {
  packages: [
    { title: 'Everest', sub: 'Everest Base Camp trek', set: { Destination: 'Everest' } },
    { title: 'Annapurna', sub: 'Circuit, Poon Hill, Mardi Himal', set: { Destination: 'Annapurna' } },
    { title: 'Pokhara', sub: 'Lakes & easy escapes', set: { Destination: 'Pokhara' } },
    { title: 'Chitwan', sub: 'Jungle safari', set: { Destination: 'Chitwan' } },
    { title: 'Kathmandu', sub: 'Heritage & culture', set: { Destination: 'Kathmandu' } },
  ],
  tours: [
    { title: 'Pokhara', sub: 'Paragliding & lakes', set: { Destination: 'Pokhara' } },
    { title: 'Chitwan', sub: 'Rhinos & jungle', set: { Destination: 'Chitwan' } },
    { title: 'Kathmandu', sub: 'Temples & old towns', set: { Destination: 'Kathmandu' } },
    { title: 'Everest', sub: 'Heli & treks', set: { Destination: 'Everest' } },
  ],
  flights: [
    { title: 'Kathmandu → Lukla', sub: 'Gateway to Everest', set: { From: 'Kathmandu', To: 'Lukla' } },
    { title: 'Kathmandu → Pokhara', sub: 'Lakes & Annapurna', set: { From: 'Kathmandu', To: 'Pokhara' } },
    { title: 'Pokhara → Jomsom', sub: 'Towards Mustang', set: { From: 'Pokhara', To: 'Jomsom' } },
    { title: 'Kathmandu → Bharatpur', sub: 'For Chitwan', set: { From: 'Kathmandu', To: 'Bharatpur (Chitwan)' } },
  ],
  hotels: [
    { title: 'Kathmandu', sub: 'Thamel & heritage hotels', set: { Destination: 'Kathmandu' } },
    { title: 'Pokhara', sub: 'Lakeside resorts', set: { Destination: 'Pokhara' } },
    { title: 'Chitwan', sub: 'Jungle lodges', set: { Destination: 'Chitwan' } },
    { title: 'Nagarkot', sub: 'Himalayan sunrise views', set: { Destination: 'Nagarkot' } },
  ],
  homestays: [
    { title: 'Ghandruk', sub: 'Gurung village', set: { Location: 'Ghandruk' } },
    { title: 'Bandipur', sub: 'Newar hill town', set: { Location: 'Bandipur' } },
    { title: 'Chitwan', sub: 'Tharu communities', set: { Location: 'Chitwan' } },
    { title: 'Langtang', sub: 'Tamang villages', set: { Location: 'Langtang' } },
  ],
  cars: [
    { title: 'Airport transfer', sub: 'Kathmandu airport pickup', set: { 'Pickup location': 'Kathmandu airport', 'Vehicle type': 'Airport transfer' } },
    { title: 'Kathmandu → Pokhara', sub: 'Scenic highway drive', set: { 'Pickup location': 'Kathmandu', 'Drop-off location': 'Pokhara' } },
    { title: 'Kathmandu → Chitwan', sub: 'For the safari', set: { 'Pickup location': 'Kathmandu', 'Drop-off location': 'Chitwan' } },
    { title: 'Pokhara → Nayapul', sub: 'Annapurna trailhead', set: { 'Pickup location': 'Pokhara', 'Drop-off location': 'Nayapul' } },
  ],
};

/* ------------------------------------------------------------------ helpers */

const today = () => {
  const d = new Date(); // the visitor's local date, not UTC
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const niceDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').trim();
const fuzzy = (a: string, b: string) => { const x = norm(a), y = norm(b); return x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x)); };

function matchTours(text: string, cats: Category[], dur: (d: number) => boolean): Tour[] {
  const words = text.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 1);
  return tours.filter((t) => {
    if (cats.length && !cats.includes(t.category)) return false;
    if (!dur(t.days)) return false;
    if (!words.length) return true;
    const hay = `${t.title} ${t.region} ${t.tags.join(' ')} ${t.summary}`.toLowerCase();
    return words.some((w) => hay.includes(w));
  });
}

const findDestination = (text: string) => destinations.find((d) => fuzzy(text, d.name) || (d.name === 'Upper Mustang' && fuzzy(text, 'Mustang')));

/* ------------------------------------------------------------------ component */

const fieldCls = (bad: boolean) =>
  `peer h-[52px] w-full rounded-2xl border bg-white pl-10 pr-2.5 text-[15px] font-medium lg:text-[14px] text-ink outline-none transition placeholder:font-normal placeholder:text-muted/80 focus:ring-4 ${bad ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-line hover:border-forest/40 focus:border-forest focus:ring-forest/10'}`;
const inputCls = (bad = false) => `mt-1.5 h-12 w-full rounded-2xl border bg-white px-4 font-normal outline-none transition focus:ring-4 ${bad ? 'border-red-400 focus:ring-red-100' : 'border-line focus:border-forest focus:ring-forest/10'}`;

type Phase = 'form' | 'searching' | 'results' | 'request';

export default function BookingWidget({ initial = 'packages', overlap = true, prefill, title, portal = false, heading, bg, bare = false, slides }: { initial?: ServiceId; overlap?: boolean; prefill?: Record<string, string>; title?: string; /** Compact travel-portal look used on the home page. */ portal?: boolean; /** Kept for older callers: the band never shows service pills now. */ fixed?: boolean; /** Portal only: faded title on the right of the band. */ heading?: string; /** Portal only: background photo behind the band. */ bg?: string; /** Portal only: no band of its own (it sits inside a page header that has one). */ bare?: boolean; /** Portal only: changing photos with a title, behind the search bar. */ slides?: HeroSlide[] }) {
  const [heroPaused, setHeroPaused] = useState(false);
  const [slide] = useAutoSlide(slides?.length ?? 0, heroPaused);
  // home hero: a slimmer, pill-shaped search bar
  const pill = !!slides?.length;
  const pinRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<ServiceId>(initial);
  const auth = useAuth();
  // flights: one way or round trip (Return date only shows for round trips)
  const [trip, setTrip] = useState<'oneway' | 'round'>(prefill?.Return ? 'round' : 'oneway');
  const [values, setValues] = useState<Record<string, string>>(() =>
    ({ 'flights:From': 'Kathmandu', ...Object.fromEntries(Object.entries(prefill ?? {}).map(([k, val]) => [`${initial}:${k}`, val])) }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>('form');
  const [contact, setContact] = useState({ name: '', reach: '', notes: '' });
  const [contactError, setContactError] = useState<{ name?: string; reach?: string }>({});
  const [sent, setSent] = useState<null | 'WhatsApp' | 'email'>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const t = TABS.find((x) => x.id === tab)!;

  const v = (k: string) => values[`${tab}:${k}`] ?? '';
  const set = (k: string, val: string) => {
    setValues((s) => ({ ...s, [`${tab}:${k}`]: val }));
    if (errors[k]) setErrors((e) => { const n = { ...e }; delete n[k]; return n; });
  };
  const selectVal = (f: Field) => (f.type === 'select' ? v(f.key) || f.options[0] : v(f.key));

  const switchTab = (id: ServiceId) => { setTab(id); setErrors({}); setPhase('form'); setContactError({}); setSent(null); };

  const validate = () => {
    const e: Record<string, string> = {};
    const now = today();
    for (const f of t.fields) {
      const val = v(f.key).trim();
      if (f.required && !val) {
        const special: Record<string, string> = { From: 'Please enter where you are flying from.', To: 'Please enter where you are flying to.', 'Pickup location': 'Please enter a pickup location.' };
        e[f.key] = special[f.key] ?? (f.type === 'date' ? `Please choose a ${f.label.toLowerCase().replace(/ date$/, '')} date.` : `Please enter a ${f.label.toLowerCase()}.`);
      }
      if (f.type === 'date' && val) {
        if (val < now) e[f.key] = 'Please choose today or a later date.';
        else if (f.key === 'Check-out' && v('Check-in') && val <= v('Check-in')) e[f.key] = 'Check-out must be after check-in.';
        else if (f.after && v(f.after) && val < v(f.after)) e[f.key] = `Must be on or after the ${f.after.toLowerCase()}.`;
      }
    }
    if (tab === 'flights' && v('From').trim() && norm(v('From')) === norm(v('To'))) e.To = 'Departure and arrival must be different.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) { setPhase('form'); return; }
    setSent(null);
    setPhase('searching');
  };

  // Short, honest "searching" state while we filter the site's own data, then reveal results.
  useEffect(() => {
    if (phase !== 'searching') return;
    const id = window.setTimeout(() => {
      setPhase(t.mode === 'discover' ? 'results' : 'request');
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    }, 450);
    return () => window.clearTimeout(id);
  }, [phase, t.mode]);

  // Real results from the site's own tours (Holiday Packages / Tours & Activities)
  const results = useMemo(() => {
    if (t.mode !== 'discover') return [];
    const text = v('Destination');
    const cats = tab === 'tours' ? ACTIVITIES.find((a) => a.label === selectVal(t.fields[1]))?.cats ?? [] : [];
    const dur = tab === 'packages' ? DURATIONS.find((d) => d.label === v('Duration'))?.f ?? (() => true) : () => true;
    return matchTours(text, cats, dur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, values, phase]);

  const exploreLink = () => {
    const p = new URLSearchParams();
    if (v('Destination').trim()) p.set('q', v('Destination').trim());
    const d = DURATIONS.find((x) => x.label === v('Duration'));
    if (tab === 'packages' && d?.param) p.set('dur', d.param);
    const a = ACTIVITIES.find((x) => x.label === v('Activity type'));
    if (tab === 'tours' && a?.cats.length === 1) p.set('cat', a.cats[0]);
    return `/explore${p.toString() ? `?${p}` : ''}`;
  };

  // The customer's search, kept exactly as entered, for the request message
  const summary = t.fields
    .map((f) => [f.label.replace(' (optional)', ''), f.type === 'date' && v(f.key) ? niceDate(v(f.key)) : selectVal(f)] as const)
    .filter(([, val]) => val && val.trim());

  const buildMessage = () => {
    const lines = [
      `Hello Mountain Planet Nepal, I would like to request: ${t.label}.`,
      '',
      ...summary.map(([k, val]) => `${k}: ${val}`),
      '',
      `Name: ${contact.name.trim()}`,
      ...(contact.reach.trim() ? [`Contact: ${contact.reach.trim()}`] : []),
      ...(contact.notes.trim() ? [`Notes: ${contact.notes.trim()}`] : []),
    ];
    return lines.join('\n');
  };
  const waHref = () => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage())}`;
  const mailHref = () => `mailto:${CONTACT.email}?subject=${encodeURIComponent(`${t.label} request – ${summary[0]?.[1] ?? 'Nepal'}`)}&body=${encodeURIComponent(buildMessage())}`;
  const guardSend = (via: 'WhatsApp' | 'email') => (e: React.MouseEvent) => {
    const errs: { name?: string; reach?: string } = {};
    if (!contact.name.trim()) errs.name = 'Please add your name so our team knows who to reply to.';
    const r = contact.reach.trim();
    if (r && !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r) || /^[+\d][\d\s()-]{6,}$/.test(r))) errs.reach = 'Please enter a valid email address or phone number.';
    if (errs.name || errs.reach) { e.preventDefault(); setContactError(errs); return; }
    saveToBackend();
    setSent(via);
  };

  /**
   * Also save the request in Supabase (shared with the app) when we have an email to reply to:
   * hotels / homestays / cars / flights become bookings (with a reference shown in My bookings),
   * packages and activities become trip enquiries. Never blocks the WhatsApp / email hand-off.
   */
  const saveToBackend = () => {
    const reach = contact.reach.trim();
    const email = /@/.test(reach) ? reach : auth.user?.email;
    if (!email) return;
    const phone = /@/.test(reach) ? auth.user?.phone || undefined : reach || undefined;
    const num = (s: string) => Math.max(1, parseInt(s, 10) || 1);
    const base = { name: contact.name.trim(), email, phone, notes: contact.notes.trim() || undefined, details: Object.fromEntries(summary) };
    if (tab === 'flights' && v('Departure')) sendBookingQuietly({ ...base, kind: 'flight', startDate: v('Departure'), endDate: v('Return') || undefined, location: v('From'), destination: v('To'), guests: num(selectVal(t.fields[4])) });
    else if (tab === 'hotels' && v('Check-in')) sendBookingQuietly({ ...base, kind: 'hotel', startDate: v('Check-in'), endDate: v('Check-out') || undefined, location: v('Destination'), guests: num(selectVal(t.fields[3])) });
    else if (tab === 'homestays' && v('Check-in')) sendBookingQuietly({ ...base, kind: 'homestay', startDate: v('Check-in'), endDate: v('Check-out') || undefined, location: v('Location'), guests: num(selectVal(t.fields[3])) });
    else if (tab === 'cars' && v('Pickup date')) sendBookingQuietly({ ...base, kind: 'cab', startDate: v('Pickup date'), endDate: v('Return date') || undefined, location: v('Pickup location'), destination: v('Drop-off location') || v('Pickup location') });
    else sendEnquiryQuietly({
      name: base.name, email,
      startDate: v('Travel date') || undefined,
      travellers: selectVal(t.fields.find((f) => f.key === 'Travellers') ?? t.fields[0]) || undefined,
      message: [`${t.label} request`, ...summary.map(([k, val]) => `${k}: ${val}`), base.notes].filter(Boolean).join('\n'),
    });
  };

  const errorList = Object.values(errors);
  const swapFlight = () => { const a = v('From'), b = v('To'); setValues((s) => ({ ...s, 'flights:From': b, 'flights:To': a })); };


  const panels = (
    <>
            <div aria-live="polite">
              {errorList.length > 0 && (
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> Please fix {errorList.length === 1 ? 'the highlighted field' : `the ${errorList.length} highlighted fields`} to continue.
                </p>
              )}
            </div>

            <div ref={resultsRef} aria-live="polite" className="scroll-mt-28">
              {/* ---------------- searching */}
              {phase === 'searching' && (
                <div className="mt-5 grid gap-3 sm:grid-cols-3" aria-label="Searching">
                  {[0, 1, 2].map((k) => <div key={k} className="shimmer h-[76px] rounded-2xl" />)}
                  <span className="sr-only">Searching…</span>
                </div>
              )}

              {/* ---------------- results (real tours) */}
              {phase === 'results' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-[22px] bg-canvas p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-semibold text-ink">
                      {results.length > 0 ? `${results.length} ${tab === 'tours' ? (results.length === 1 ? 'tour or activity' : 'tours & activities') : results.length === 1 ? 'holiday package' : 'holiday packages'} found` : 'No exact match yet'}
                      {v('Destination').trim() && <span className="font-normal text-muted"> for “{v('Destination').trim()}”</span>}
                    </p>
                    <button type="button" onClick={() => setPhase('form')} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-muted hover:text-ink"><X className="h-4 w-4" /> Close</button>
                  </div>
                  {results.length > 0 ? (
                    <>
                      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {results.slice(0, 6).map((r) => (
                          <li key={r.slug}>
                            <Link to={`/tour/${r.slug}`} className="group flex items-center gap-3 rounded-2xl bg-white p-2 pr-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card hover:ring-forest/40">
                              <img src={r.img} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                              <span className="min-w-0">
                                <b className="block truncate text-sm text-ink group-hover:text-forest-deep">{r.title}</b>
                                <span className="block truncate text-xs text-muted">{r.region} · {r.days === 1 ? '1 day' : `${r.days} days`} · {r.difficulty}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link to={exploreLink()} className="inline-flex items-center gap-1.5 rounded-full bg-forest-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest">{results.length > 6 ? `See all ${results.length} results` : 'Open in Explore'} <ArrowRight className="h-4 w-4" /></Link>
                        <button type="button" onClick={() => setPhase('request')} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">Ask us to tailor it for you</button>
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 text-sm text-ink-soft">
                      We don’t have a published {tab === 'tours' ? 'activity' : 'package'} for this search yet, but our team can create one around your dates.
                      <button type="button" onClick={() => setPhase('request')} className="ml-2 font-semibold text-forest-deep underline">Send us a request</button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ---------------- request form (no live inventory) */}
              {phase === 'request' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 overflow-hidden rounded-[24px] bg-sage/70 ring-1 ring-soft-green/60">
                  <RelatedOnSite tab={tab} v={v} />
                  <div className="p-4 sm:p-6">
                    <AnimatePresence mode="wait" initial={false}>
                      {sent ? (
                        <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-forest shadow-card"><CheckCircle2 className="h-8 w-8" /></span>
                          <div className="flex-1">
                            <p className="font-display text-2xl text-ink">Thank you, {contact.name.trim().split(' ')[0]}! Your request is ready.</p>
                            <p className="mt-1 text-sm leading-relaxed text-ink-soft">We opened {sent === 'WhatsApp' ? 'WhatsApp' : 'your email app'} with your {t.label.toLowerCase()} details filled in. <b>Press send there</b> and our Kathmandu team will reply with options and prices. Nothing is booked until you confirm.</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <a href={sent === 'WhatsApp' ? mailHref() : waHref()} target={sent === 'WhatsApp' ? undefined : '_blank'} rel="noreferrer" onClick={() => setSent(sent === 'WhatsApp' ? 'email' : 'WhatsApp')} className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">Send by {sent === 'WhatsApp' ? 'email' : 'WhatsApp'} instead</a>
                            <button type="button" onClick={() => { setSent(null); setPhase('form'); }} className="rounded-full px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink">New search</button>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-display text-2xl text-ink">Send your {t.label.toLowerCase()} request</p>
                              <p className="mt-1 flex max-w-2xl items-start gap-2 text-sm text-ink-soft"><Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> We don’t show live availability or prices online. Our team checks real options and replies to you directly.</p>
                            </div>
                            <button type="button" onClick={() => setPhase('form')} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:text-ink"><Pencil className="h-3.5 w-3.5" /> Edit search</button>
                          </div>
                          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Your search">
                            {summary.map(([k, val]) => (
                              <li key={k} className="rounded-full bg-white px-3 py-1.5 text-xs text-ink-soft ring-1 ring-line"><span className="font-semibold text-ink">{k}:</span> {val}</li>
                            ))}
                          </ul>
                          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_1.4fr]">
                            <label className="block text-sm font-semibold text-ink">Your name <span className="text-red-600">*</span>
                              <input value={contact.name} onChange={(e) => { const val = e.target.value; setContact((c) => ({ ...c, name: val })); setContactError((c) => ({ ...c, name: undefined })); }} maxLength={80} autoComplete="name" aria-invalid={!!contactError.name}
                                className={inputCls(!!contactError.name)} placeholder="e.g. Anita Sharma" />
                            </label>
                            <label className="block text-sm font-semibold text-ink">Phone or email <span className="font-normal text-muted">(optional)</span>
                              <input value={contact.reach} onChange={(e) => { const val = e.target.value; setContact((c) => ({ ...c, reach: val })); setContactError((c) => ({ ...c, reach: undefined })); }} maxLength={120} aria-invalid={!!contactError.reach} className={inputCls(!!contactError.reach)} placeholder="So we can reply" />
                            </label>
                            <label className="block text-sm font-semibold text-ink">Anything else? <span className="font-normal text-muted">(optional)</span>
                              <input value={contact.notes} onChange={(e) => { const val = e.target.value; setContact((c) => ({ ...c, notes: val })); }} maxLength={400} className={inputCls()} placeholder="Budget, preferences, special requests…" />
                            </label>
                          </div>
                          {(contactError.name || contactError.reach) && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{contactError.name ?? contactError.reach}</p>}
                          <div className="mt-5 flex flex-wrap gap-3">
                            <a href={waHref()} onClick={guardSend('WhatsApp')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-6 py-3.5 font-semibold text-[#073B1C] transition hover:-translate-y-0.5 hover:brightness-95">
                              <WhatsAppIcon className="h-5 w-5" /> Send on WhatsApp
                            </a>
                            <a href={mailHref()} onClick={guardSend('email')} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink ring-1 ring-line transition hover:-translate-y-0.5 hover:text-accent-deep">
                              <Mail className="h-5 w-5 text-accent" /> Send by email
                            </a>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </div>
    </>
  );

  if (portal) {
    const picks = QUICK_PICKS[tab];
    const shownFields = t.fields.filter((f) => !(tab === 'flights' && trip === 'oneway' && f.key === 'Return'));
    const isPicked = (p: QuickPick) => Object.entries(p.set).every(([k, val]) => v(k) === val);
    return (
      <section aria-label={title ?? 'Search and enquire'} className="relative z-20">
        <datalist id="mp-places">{PLACES.map((p) => <option key={p} value={p} />)}</datalist>
        <datalist id="mp-airports">{AIRPORTS.map((p) => <option key={p} value={p} />)}</datalist>
        {/* home hero on desktop: the photo is held on screen while it zooms, then the page scrolls on */}
        <div ref={pinRef} className={pill ? 'lg:h-[175svh]' : ''}>
        <div className={`relative overflow-hidden ${bare ? 'pb-8 pt-1 sm:pb-10' : slides?.length ? 'bg-[#0E3350] pb-10 pt-16 sm:pb-14 sm:pt-24 lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:pb-16 lg:pt-[110px]' : bg ? 'bg-[#0E3350] pb-10 pt-14 sm:pb-12 sm:pt-20' : 'bg-gradient-to-r from-[#1A5FA8] via-[#2A7FCC] to-[#45AFE6] pb-6 pt-4 sm:pb-7 sm:pt-5'}`}>
          {slides?.length ? <SlideBackdrop slides={slides} index={slide} pinRef={pinRef} /> : bg && (
            <>
              <img src={bg} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
              {/* blue tint keeps the portal look and the white text readable */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#0F4C8A]/85 via-[#1A5FA8]/55 to-[#2A86D6]/25" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0E3350]/60 to-transparent" aria-hidden />
            </>
          )}
          <div className="relative mx-auto w-full max-w-[1220px] px-3 sm:px-6">
            {slides?.length ? <SlideCaption slides={slides} index={slide} /> : null}
            {(slides?.length ? tab === 'flights' : (bg || heading || tab === 'flights')) && <div className="flex items-center justify-between gap-4">
              {/* the header already has the service tabs, so the band only shows the flights trip type */}
              {tab === 'flights' ? (
                  <div role="radiogroup" aria-label="Trip type" className="flex gap-1.5 py-0.5">
                    {([['oneway', 'One Way'], ['round', 'Round Trip']] as const).map(([id, label]) => (
                      <button key={id} type="button" role="radio" aria-checked={trip === id}
                        onClick={() => { setTrip(id); if (id === 'oneway') set('Return', ''); }}
                        className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${trip === id ? 'bg-white text-[#1A5FA8] shadow-sm' : 'text-white/90 hover:bg-white/15'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
              ) : <span />}
              {!slides?.length && <p className={`hidden shrink-0 font-bold md:block ${bg ? 'text-[26px] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.45)]' : 'text-[20px] text-white/55'}`}>{heading ?? 'Plan Nepal with locals'}</p>}
            </div>}

            {/* one white search bar: segments split by thin lines, big bold values, orange button on the end */}
            <form id="booking-panel" role="search" aria-label={title ?? t.label} noValidate onSubmit={submit}
              onFocusCapture={() => setHeroPaused(true)} onBlurCapture={() => setHeroPaused(false)} onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)}
              className={`flex flex-col overflow-hidden rounded-xl bg-white ${bg || heading || tab === 'flights' ? 'mt-3.5' : 'mt-1'} shadow-[0_14px_34px_-12px_rgba(10,40,80,.55)] lg:flex-row ${pill ? 'hero-rise lg:mx-auto lg:max-w-[940px] lg:rounded-full lg:p-1.5 lg:pl-3' : ''}`}>
              <div className="grid flex-1 grid-cols-2 lg:flex lg:divide-x lg:divide-line">
                {shownFields.map((f, i) => {
                  const err = errors[f.key];
                  const id = `bw-${tab}-${f.key.replace(/\W+/g, '-')}`;
                  const halves = shownFields.filter((x) => x.type !== 'text');
                  const wide = f.type === 'text' || (halves.length % 2 === 1 && halves[halves.length - 1] === f);
                  const grow = f.type === 'text' ? 1.5 : f.type === 'date' ? 1 : 1.05;
                  const val = v(f.key);
                  return (
                    <div key={id} style={{ flex: `${grow} 1 0` }}
                      className={`relative min-w-0 border-b border-line px-4 py-3 transition focus-within:bg-sky/50 lg:border-b-0 ${pill ? 'lg:px-5 lg:py-1.5' : 'lg:px-4 lg:py-3.5'} ${wide ? 'col-span-2' : i % 2 === 1 || shownFields[i - 1]?.type === 'text' ? '' : 'border-r lg:border-r-0'} ${err ? 'bg-red-50' : ''}`}>
                      <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {f.label.replace(' (optional)', '')}{f.required && <span className="text-red-600" aria-hidden> *</span>}
                      </label>
                      {f.type === 'text' && (
                        <input id={id} value={val} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder.split(/[,…]/)[0].trim()} list={f.list} autoComplete="off" maxLength={80}
                          required={f.required} aria-invalid={!!err} aria-describedby={`${id}-sub`}
                          className={`mt-0.5 block w-full truncate bg-transparent font-bold leading-tight text-ink outline-none placeholder:text-ink/25 ${pill ? 'text-[22px] lg:text-[17px]' : 'text-[22px]'}`} />
                      )}
                      {f.type === 'date' && (
                        <>
                          <span className="mt-0.5 block whitespace-nowrap leading-tight text-ink" aria-hidden>
                            {val ? <><b className={`font-bold ${pill ? 'text-[24px] lg:text-[17px]' : 'text-[24px]'}`}>{bigDate(val).day}</b> <span className="text-[15px] font-semibold lg:text-[14px]">{bigDate(val).month}</span></> : <b className={`font-bold text-ink/30 ${pill ? 'text-[18px] lg:text-[16px]' : 'text-[18px]'}`}>Add date</b>}
                          </span>
                          {/* the real date input covers the segment, so a click anywhere opens the calendar */}
                          <input id={id} type="date" value={val} min={(f.after && v(f.after)) || today()} onChange={(e) => set(f.key, e.target.value)}
                            onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* older browsers open it themselves */ } }}
                            required={f.required} aria-invalid={!!err} aria-describedby={`${id}-sub`}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                        </>
                      )}
                      {f.type === 'select' && (
                        <select id={id} value={selectVal(f)} onChange={(e) => set(f.key, e.target.value)} aria-describedby={`${id}-sub`}
                          className={`mt-0.5 block w-full cursor-pointer truncate bg-transparent !pr-6 font-bold leading-tight text-ink outline-none [background-position:right_0_center] ${pill ? 'text-[18px] lg:text-[16px]' : 'text-[18px]'}`}>
                          {f.options.map((o) => <option key={o}>{o}</option>)}
                        </select>
                      )}
                      <p id={`${id}-sub`} className={`mt-0.5 truncate text-[12px] ${pill ? 'lg:text-[11.5px]' : ''} ${err ? 'font-semibold text-red-700' : 'text-muted'}`}>{err ?? subLine(tab, f, val)}</p>
                      {tab === 'flights' && f.key === 'From' && (
                        <button type="button" onClick={swapFlight} aria-label="Swap departure and arrival"
                          className="absolute bottom-0 right-5 z-10 grid h-8 w-8 translate-y-1/2 place-items-center rounded-full bg-white text-accent-deep shadow-card ring-1 ring-line transition hover:text-accent lg:bottom-auto lg:right-0 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-1/2">
                          <ArrowLeftRight className="h-3.5 w-3.5 rotate-90 lg:rotate-0" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <button type="submit" disabled={phase === 'searching'}
                className={`flex h-14 shrink-0 items-center justify-center gap-2 bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-8 text-[20px] font-bold uppercase tracking-wide text-white transition hover:brightness-105 active:brightness-95 disabled:opacity-80 lg:h-auto lg:px-4 ${pill ? 'lg:w-[136px] lg:rounded-full lg:text-[16px] lg:shadow-[0_8px_18px_-8px_rgba(238,106,18,.8)]' : 'lg:w-[170px]'}`}>
                {phase === 'searching' ? <Loader2 className="h-5 w-5 animate-spin" /> : null} {phase === 'searching' ? 'Searching' : 'Search'}
              </button>
            </form>

            {/* popular searches, styled like a travel portal's optional fare cards */}
            {picks.length > 0 && !slides?.length && (
              <div className="mt-4 flex items-center gap-3">
                <p className="hidden shrink-0 text-[15px] font-bold leading-tight text-white sm:block">Popular<br /><span className="text-[13px] font-semibold text-white/80">(Optional):</span></p>
                <div className="no-scrollbar -mx-3 flex gap-2.5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
                  {picks.map((p) => {
                    const on = isPicked(p);
                    return (
                      <button key={p.title} type="button" aria-pressed={on} onClick={() => { setValues((s) => ({ ...s, ...Object.fromEntries(Object.entries(p.set).map(([k, val]) => [`${tab}:${k}`, val])) })); setErrors({}); }}
                        className={`flex shrink-0 items-start gap-2 rounded-lg border px-3 py-2 text-left transition ${on ? 'border-white bg-white text-[#1A5FA8]' : 'border-white/45 bg-white/10 text-white hover:bg-white/20'}`}>
                        <span className={`mt-1 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border ${on ? 'border-[#1A5FA8]' : 'border-white/80'}`}>{on && <span className="h-1.5 w-1.5 rounded-full bg-[#1A5FA8]" />}</span>
                        <span><b className="block text-[14px] font-semibold leading-tight">{p.title}</b><span className={`block text-[12px] ${on ? 'text-[#1A5FA8]/80' : 'text-white/80'}`}>{p.sub}</span></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {t.mode === 'enquiry' && phase === 'form' && (
              <p className="mt-3 flex items-start gap-1.5 text-[12.5px] text-white/85"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t.hint} Nothing is booked until you confirm.</p>
            )}
          </div>
        </div>
        </div>

        {(phase !== 'form' || errorList.length > 0) && (
          <div className="mx-auto mt-4 w-full max-w-[1220px] px-3 sm:px-6">
            <div className="rounded-2xl bg-white px-4 pb-4 shadow-card ring-1 ring-line sm:px-6 sm:pb-6 [&>*:first-child]:pt-0">{panels}</div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section aria-label={title ?? 'Search and enquire'} className={`relative z-20 mx-auto max-w-[1220px] px-3 sm:px-6 ${overlap ? '-mt-24 sm:-mt-32' : portal ? 'mt-6' : 'mt-10'}`}>
      <datalist id="mp-places">{PLACES.map((p) => <option key={p} value={p} />)}</datalist>
      <datalist id="mp-airports">{AIRPORTS.map((p) => <option key={p} value={p} />)}</datalist>
      <motion.div initial={portal ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6 }} className={`overflow-hidden bg-white shadow-float ring-1 ring-line ${portal ? 'rounded-2xl' : 'rounded-[30px]'}`}>
        {/* tabs */}
        <div role="tablist" aria-label="What would you like to plan?" className={portal ? 'no-scrollbar flex gap-1 overflow-x-auto border-b border-line px-2 sm:px-4' : 'no-scrollbar flex gap-1 overflow-x-auto border-b border-line bg-canvas/70 px-2 pt-2 sm:grid sm:grid-cols-6 sm:gap-0 sm:px-3 sm:pt-3'}>
          {TABS.map(({ id, label, short, icon: Icon }) => {
            const on = tab === id;
            return (
              portal ? (
                <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={on} aria-controls="booking-panel" onClick={() => switchTab(id)}
                  className={`relative flex shrink-0 items-center gap-2 px-3.5 py-4 text-[14px] font-semibold transition sm:px-4 ${on ? 'text-accent-deep' : 'text-ink-soft hover:text-ink'}`}>
                  <Icon className={`h-5 w-5 ${on ? 'text-accent-deep' : 'text-muted'}`} />
                  <span className="whitespace-nowrap"><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{label}</span></span>
                  {on && <motion.span layoutId="tab-line-portal" className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-accent-deep" />}
                </button>
              ) : (
              <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={on} aria-controls="booking-panel" onClick={() => switchTab(id)}
                className={`relative flex shrink-0 items-center gap-2 rounded-t-2xl px-4 py-3 text-sm font-semibold transition sm:flex-col sm:gap-1.5 sm:px-2 sm:py-3.5 ${on ? 'bg-white text-forest-deep' : 'text-ink-soft hover:bg-white/60 hover:text-ink'}`}>
                <span className={`grid h-9 w-9 place-items-center rounded-xl transition ${on ? 'bg-forest-deep text-white shadow-[0_8px_18px_-8px_rgba(44,107,72,.8)]' : 'bg-white text-forest ring-1 ring-line'}`}><Icon className="h-[18px] w-[18px]" /></span>
                <span className="whitespace-nowrap"><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{label}</span></span>
                {on && <motion.span layoutId="tab-line" className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-forest" />}
              </button>
              )
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          <form id="booking-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} noValidate onSubmit={submit}
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[var(--tpl)] lg:gap-3"
            style={{ ['--tpl' as string]: `${t.fields.map((f) => (f.type === 'text' ? 'minmax(0,1.45fr)' : f.type === 'date' ? 'minmax(0,1.15fr)' : 'minmax(0,1fr)')).join(' ')} auto` }}>
            {t.fields.map((f) => {
              const Icon = f.icon;
              const err = errors[f.key];
              const id = `bw-${tab}-${f.key.replace(/\W+/g, '-')}`;
              // Text fields take a full row on phones; if the short fields don't pair up, the last one does too.
              const halves = t.fields.filter((x) => x.type !== 'text');
              const wide = f.type === 'text' || (halves.length % 2 === 1 && halves[halves.length - 1] === f);
              return (
                <div key={id} className={`relative min-w-0 ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
                  <label htmlFor={id} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                    {f.label}{f.required && <span className="text-red-600" aria-hidden> *</span>}
                  </label>
                  <div className="relative">
                    <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-forest" aria-hidden />
                    {f.type === 'text' && (
                      <input id={id} value={v(f.key)} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} list={f.list} autoComplete="off" maxLength={80}
                        required={f.required} aria-invalid={!!err} aria-describedby={err ? `${id}-err` : undefined} className={fieldCls(!!err)} />
                    )}
                    {f.type === 'date' && (
                      <input id={id} type="date" value={v(f.key)} min={(f.after && v(f.after)) || today()} onChange={(e) => set(f.key, e.target.value)}
                        required={f.required} aria-invalid={!!err} aria-describedby={err ? `${id}-err` : undefined} className={fieldCls(!!err)} />
                    )}
                    {f.type === 'select' && (
                      <select id={id} value={selectVal(f)} onChange={(e) => set(f.key, e.target.value)} className={fieldCls(false)}>
                        {f.options.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    )}
                  </div>
                  {tab === 'flights' && f.key === 'From' && (
                    <button type="button" onClick={swapFlight} aria-label="Swap departure and arrival" className="absolute -bottom-[18px] right-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white text-forest-deep shadow-card ring-1 ring-line transition hover:rotate-180 hover:text-forest lg:-right-[22px] lg:bottom-[8px] lg:rotate-0">
                      <ArrowLeftRight className="h-4 w-4 rotate-90 lg:rotate-0" />
                    </button>
                  )}
                  {err && <p id={`${id}-err`} className="mt-1.5 text-xs font-semibold text-red-700">{err}</p>}
                </div>
              );
            })}
            <button type="submit" disabled={phase === 'searching'} className={`col-span-2 flex h-[52px] items-center justify-center gap-2 self-start whitespace-nowrap bg-forest-deep px-6 font-semibold text-white shadow-[0_14px_26px_-14px_rgba(44,107,72,.8)] transition hover:bg-forest active:scale-[.98] disabled:opacity-80 lg:col-span-1 lg:mt-[25px] ${portal ? 'rounded-xl uppercase tracking-wide' : 'rounded-2xl'}`}>
              {phase === 'searching' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />} {phase === 'searching' ? 'Searching…' : t.submit}
            </button>
          </form>

          {panels}

          {phase === 'form' && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
              {t.mode === 'enquiry' ? (
                <p className="flex items-start gap-2 text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {t.hint} Nothing is booked until you confirm.</p>
              ) : (
                <>
                  <span className="mr-1 font-semibold text-muted">Popular:</span>
                  {['Everest', 'Annapurna', 'Pokhara', 'Chitwan', 'Kathmandu', 'Mustang'].map((q) => (
                    <button key={q} type="button" onClick={() => set('Destination', q)} aria-pressed={v('Destination') === q} className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${v('Destination') === q ? 'bg-forest-deep text-white' : 'bg-sage text-forest-deep hover:bg-forest-deep hover:text-white'}`}>
                      {q}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ related published content */

/** Shows what the website actually publishes for an enquiry-only search (no invented availability). */
function RelatedOnSite({ tab, v }: { tab: ServiceId; v: (k: string) => string }) {
  const chip = 'group flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card hover:ring-forest/40';
  let heading = '';
  let items: React.ReactNode[] = [];

  if (tab === 'flights') {
    const from = v('From'), to = v('To');
    const routes = FLIGHT_ROUTES.filter((r) => (fuzzy(from, r.from) && fuzzy(to, r.to)) || (fuzzy(from, r.to) && fuzzy(to, r.from)));
    const nearby = routes.length ? routes : FLIGHT_ROUTES.filter((r) => fuzzy(to, r.to) || fuzzy(to, r.from)).slice(0, 2);
    heading = routes.length ? 'About this route' : nearby.length ? 'Common routes to this destination' : '';
    items = nearby.map((r) => (
      <div key={r.from + r.to} className="flex min-w-0 items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
        <span className="rounded-lg bg-ink px-2 py-1 font-mono text-[11px] font-bold tracking-wider text-white">{r.fromCode}–{r.toCode}</span>
        <span className="min-w-0 text-xs leading-relaxed text-ink-soft"><b className="block text-sm text-ink">{r.from} → {r.to}</b>{r.note}</span>
      </div>
    ));
  }
  if (tab === 'hotels' || tab === 'homestays') {
    const place = v(tab === 'hotels' ? 'Destination' : 'Location');
    const d = findDestination(place);
    if (d) items.push(<Link key="d" to={`/destinations/${slug(d.name)}`} className={chip}><img src={d.img} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /><span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{d.name} travel guide</b><span className="text-xs text-muted">Best time: {d.best}</span></span></Link>);
    if (tab === 'hotels') {
      heading = 'Styles of stay we arrange';
      STAY_CATEGORIES.filter((c) => c.id !== 'homestays').slice(0, d ? 2 : 3).forEach((c) => items.push(
        <Link key={c.id} to={`/stays/${c.id}`} className={chip}>{c.img && <img src={c.img} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />}<span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{c.title}</b><span className="line-clamp-1 text-xs text-muted">{c.bestFor}</span></span></Link>,
      ));
    } else {
      heading = 'Homestay regions';
      const regions = HOMESTAY_REGIONS.filter((r) => fuzzy(place, r.name));
      (regions.length ? regions : HOMESTAY_REGIONS.slice(0, d ? 2 : 3)).forEach((r) => items.push(
        <Link key={r.name} to="/homestays" className={chip}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-peach text-forest-deep"><House className="h-5 w-5" /></span><span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{r.name}</b><span className="line-clamp-1 text-xs text-muted">{r.people}</span></span></Link>,
      ));
    }
  }
  if (tab === 'cars') {
    heading = 'Vehicles & popular routes';
    const vt = VEHICLE_IDS[v('Vehicle type')];
    const veh = vt ? VEHICLES.filter((x) => x.id === vt) : [];
    veh.forEach((x) => items.push(<Link key={x.id} to="/car-rentals" className={chip}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sky text-sky-deep"><Car className="h-5 w-5" /></span><span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{x.title}</b><span className="line-clamp-1 text-xs text-muted">Best for: {x.bestFor}</span></span></Link>));
    const p = v('Pickup location'), dr = v('Drop-off location');
    ROAD_ROUTES.filter((r) => (fuzzy(p, r.from) || fuzzy(p, r.to)) && (!dr || fuzzy(dr, r.to) || fuzzy(dr, r.from))).slice(0, 3 - veh.length).forEach((r) => items.push(
      <div key={r.from + r.to} className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sage text-forest-deep"><Route className="h-5 w-5" /></span><span className="min-w-0 text-sm"><b className="block truncate text-ink">{r.from} → {r.to}</b><span className="line-clamp-1 text-xs text-muted">{r.good}</span></span></div>,
    ));
  }
  if (tab === 'packages' || tab === 'tours') return null;
  if (!items.length) return null;
  return (
    <div className="border-b border-soft-green/60 bg-white/60 p-4 sm:px-6">
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{heading} · from our website</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items}</div>
    </div>
  );
}

export function WhatsAppIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}

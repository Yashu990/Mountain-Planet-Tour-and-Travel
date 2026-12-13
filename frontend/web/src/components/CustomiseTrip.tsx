import { useEffect, useState } from 'react';
import { CalendarDays, Users, Wallet, Route, CheckCircle2, Send } from 'lucide-react';
import type { Tour } from '../data/tours';
import { sendEnquiryQuietly } from '../lib/backend';
import { waLink } from '../data/services';
import { useAuth } from '../lib/auth';

const POINTS = [
  { I: CalendarDays, h: 'Your own dates', p: 'Start any day that suits you. Every trip can run as a private departure.' },
  { I: Users, h: 'Big group or family?', p: 'We arrange groups of any size, with better prices for larger groups.' },
  { I: Wallet, h: 'Fits your budget', p: 'Choose homestays and simple lodges, or 3, 4 and 5 star hotels.' },
  { I: Route, h: 'Add or remove days', p: 'Add Pokhara, Chitwan, a rest day or a flight, or make the trip shorter.' },
];

const OPEN_EVENT = 'mp-open-customise';
/** Scroll to the customise box and open its form (used by links elsewhere on the page). */
export function openCustomise() {
  window.dispatchEvent(new Event(OPEN_EVENT));
  setTimeout(() => document.getElementById('customise')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}

const STAYS = ['Budget / homestays', '3 star', '4 star', '5 star'];
const field = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] font-normal text-ink outline-none focus:border-[#2A86D6] focus:ring-4 focus:ring-[#2A86D6]/15';

/** "This trip is fully customisable" box with a short request form. Saves the request and opens WhatsApp. */
export default function CustomiseTrip({ tour }: { tour: Tour }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ start: '', travellers: '2', stay: '3 star', days: String(tour.days), changes: '', name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '' });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const today = new Date().toISOString().slice(0, 10);
  // the "Customise this trip" link in the price card opens the form too
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!f.name.trim()) return setError('Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setError('Please enter a valid email address.');
    const lines = [
      `Customise: ${tour.title} (${tour.days} days)`,
      `Start date: ${f.start || 'flexible'}`,
      `Travellers: ${f.travellers}`,
      `Number of days: ${f.days}`,
      `Hotels: ${f.stay}`,
      f.changes.trim() && `Changes: ${f.changes.trim()}`,
      f.phone.trim() && `Phone / WhatsApp: ${f.phone.trim()}`,
    ].filter(Boolean) as string[];
    sendEnquiryQuietly({ name: f.name.trim(), email: f.email.trim(), startDate: f.start || 'Flexible', travellers: f.travellers, budget: f.stay, tours: [tour.slug], message: lines.join('\n') });
    window.open(waLink(`Hello Mountain Planet Nepal, I am ${f.name.trim()}. I would like to customise a trip.\n${lines.join('\n')}`), '_blank', 'noopener');
    setSent(true);
  };

  return (
    <section id="customise" aria-labelledby="cu-title" className="scroll-mt-36 overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line">
      <div className="bg-gradient-to-r from-[#1A5FA8] to-[#2A86D6] px-5 py-4 text-white sm:px-6">
        <h2 id="cu-title" className="text-lg font-bold">This trip is fully customisable</h2>
        <p className="text-sm text-white/85">Change the dates, days, hotels or group size. Our team plans it with you, free of charge.</p>
      </div>
      <div className="p-5 sm:p-6">
        <ul className="grid gap-4 sm:grid-cols-2">
          {POINTS.map(({ I, h, p }) => (
            <li key={h} className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EEF6FD] text-[#1A5FA8]"><I className="h-5 w-5" /></span>
              <span><b className="block text-ink">{h}</b><span className="text-sm text-ink-soft">{p}</span></span>
            </li>
          ))}
        </ul>

        {sent ? (
          <div role="status" className="mt-5 flex items-start gap-3 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <p className="text-sm text-ink"><b>Thank you, {f.name.split(' ')[0]}!</b> Your request has been sent. If WhatsApp opened, press send there; otherwise we will reply to <b>{f.email}</b>, usually within a few hours.</p>
          </div>
        ) : !open ? (
          <button type="button" onClick={() => setOpen(true)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-5 py-3 font-bold text-white">
            Customise this trip
          </button>
        ) : (
          <form onSubmit={submit} noValidate className="mt-5 grid gap-4 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-line sm:grid-cols-2 sm:p-5">
            <label className="block text-sm font-semibold text-ink">Preferred start date <span className="font-normal text-muted">(optional)</span>
              <input type="date" min={today} value={f.start} onChange={set('start')} className={field} />
            </label>
            <label className="block text-sm font-semibold text-ink">Number of travellers
              <select value={f.travellers} onChange={set('travellers')} className={field}>
                {['1', '2', '3', '4', '5', '6', '7-10', '11-20', 'More than 20'].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold text-ink">Number of days
              <input type="number" min={1} max={60} value={f.days} onChange={set('days')} className={field} />
            </label>
            <label className="block text-sm font-semibold text-ink">Hotels
              <select value={f.stay} onChange={set('stay')} className={field}>{STAYS.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
            <label className="block text-sm font-semibold text-ink sm:col-span-2">What would you like to change? <span className="font-normal text-muted">(optional)</span>
              <textarea value={f.changes} onChange={set('changes')} maxLength={1500} placeholder="e.g. add 2 days in Pokhara, private car instead of bus, vegetarian meals" className={`${field} h-24 py-2.5`} />
            </label>
            <label className="block text-sm font-semibold text-ink">Your name
              <input value={f.name} onChange={set('name')} autoComplete="name" maxLength={80} className={field} />
            </label>
            <label className="block text-sm font-semibold text-ink">Email
              <input type="email" value={f.email} onChange={set('email')} autoComplete="email" maxLength={200} className={field} />
            </label>
            <label className="block text-sm font-semibold text-ink">Phone / WhatsApp <span className="font-normal text-muted">(optional)</span>
              <input type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" maxLength={30} className={field} />
            </label>
            {error && <p role="alert" className="text-sm font-semibold text-red-700 sm:col-span-2">{error}</p>}
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#1A5FA8] px-5 py-3 font-bold text-white hover:bg-[#164f8d]"><Send className="h-4 w-4" /> Send my request</button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-5 py-3 font-semibold text-ink ring-1 ring-line hover:bg-white">Cancel</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

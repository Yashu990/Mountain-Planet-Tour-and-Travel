import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Mail, Send, Check, CalendarDays, User as UserIcon, Globe2, Phone, ShieldCheck, Luggage, Mountain, BedDouble, House, Car, Plane, Landmark, Palette, Sparkles } from 'lucide-react';
import ServiceIcon from './ServiceIcon';
import type { IconTone } from '../lib/iconTones';
import { CONTACT, tours } from '../data/tours';
import { WHATSAPP_NUMBER } from '../data/services';
import { WhatsAppIcon } from './BookingWidget';
import { sendEnquiryQuietly } from '../lib/backend';
import { useAuth } from '../lib/auth';

const INTERESTS = ['Holiday package', 'Trekking', 'Hotels & resorts', 'Homestay', 'Car rental', 'Flights', 'Cultural tour', 'Janakpur & Mithila', 'Something else'];
const field = 'h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-[15px] font-normal text-ink outline-none transition focus:ring-4';
const ok = 'border-line hover:border-[#2A86D6]/50 focus:border-[#2A86D6] focus:ring-[#2A86D6]/15';
const lbl = 'mb-1.5 block text-[13px] font-semibold text-ink-soft';
const ico = 'pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2A86D6]';

const INTEREST_META: Record<string, { icon: typeof Plane; tone: IconTone }> = {
  'Holiday package': { icon: Luggage, tone: 'holidays' },
  Trekking: { icon: Mountain, tone: 'kailash' },
  'Hotels & resorts': { icon: BedDouble, tone: 'hotels' },
  Homestay: { icon: House, tone: 'homestays' },
  'Car rental': { icon: Car, tone: 'cars' },
  Flights: { icon: Plane, tone: 'flights' },
  'Cultural tour': { icon: Landmark, tone: 'heritage' },
  'Janakpur & Mithila': { icon: Palette, tone: 'destinations' },
  'Something else': { icon: Sparkles, tone: 'plan' },
};

/** A numbered section of the form. */
function Step({ n, title, sub, children, last }: { n: number; title: string; sub?: string; children: React.ReactNode; last?: boolean }) {
  return (
    <fieldset className={`px-5 py-6 sm:px-8 ${last ? '' : 'border-b border-line'}`}>
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1A5FA8] text-[14px] font-bold text-white" aria-hidden>{n}</span>
        <div>
          <p className="text-[17px] font-bold leading-tight text-ink">{title}</p>
          {sub && <p className="text-[13px] text-muted">{sub}</p>}
        </div>
      </div>
      {children}
    </fieldset>
  );
}
const bad = 'border-red-400 focus:ring-red-100';

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export interface EnquiryValues { name: string; email: string; phone: string; country: string; interests: string[]; trips: string[]; date: string; travellers: string; budget: string; message: string }

/**
 * Customer enquiry form. There is no server: the details are turned into a WhatsApp message or an email
 * that the customer sends themselves, so the confirmation says exactly that.
 */
export default function EnquiryForm({ initialMessage = '', initialTrips = [] as string[], showTrips = false, compact = false }: { initialMessage?: string; initialTrips?: string[]; showTrips?: boolean; compact?: boolean }) {
  const [f, setF] = useState<EnquiryValues>({ name: '', email: '', phone: '', country: '', interests: [], trips: initialTrips, date: '', travellers: '2', budget: 'Not sure', message: initialMessage });
  const [errors, setErrors] = useState<Partial<Record<keyof EnquiryValues, string>>>({});
  const [sent, setSent] = useState<null | 'WhatsApp' | 'email'>(null);
  // open the full list when a pre-selected journey isn't among the first six
  const [allTrips, setAllTrips] = useState(() => initialTrips.some((s) => tours.findIndex((t) => t.slug === s) >= 6));

  const upd = (k: keyof EnquiryValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const val = e.target.value;
    setF((prev) => ({ ...prev, [k]: val }));
    setErrors((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  };
  const toggle = (k: 'interests' | 'trips', val: string) => setF((prev) => ({ ...prev, [k]: prev[k].includes(val) ? prev[k].filter((x) => x !== val) : [...prev[k], val] }));

  const validate = () => {
    const e: typeof errors = {};
    if (!f.name.trim()) e.name = 'Please enter your name.';
    if (!f.email.trim() && !f.phone.trim()) e.email = 'Please add an email address or a phone number so we can reply.';
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Please enter a valid email address.';
    if (f.phone.trim() && !/^[+\d][\d\s()-]{6,}$/.test(f.phone.trim())) e.phone = 'Please enter a valid phone number.';
    if (f.date && f.date < todayIso()) e.date = 'Please choose today or a later date.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const body = () => {
    const trips = f.trips.map((s) => tours.find((t) => t.slug === s)?.title).filter(Boolean).join(', ');
    return [
      'Hello Mountain Planet Nepal, I would like to plan a trip.',
      '',
      `Name: ${f.name.trim()}`,
      f.email.trim() && `Email: ${f.email.trim()}`,
      f.phone.trim() && `Phone: ${f.phone.trim()}`,
      f.country.trim() && `Country: ${f.country.trim()}`,
      f.interests.length > 0 && `Interested in: ${f.interests.join(', ')}`,
      trips && `Journeys: ${trips}`,
      f.date && `Preferred start date: ${new Date(`${f.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      `Travellers: ${f.travellers}`,
      `Budget per person: ${f.budget}`,
      f.message.trim() && `\n${f.message.trim()}`,
    ].filter(Boolean).join('\n');
  };
  const subject = () => `Trip enquiry from ${f.name.trim() || 'a traveller'}${f.interests[0] ? ` – ${f.interests[0]}` : ''}`;
  const wa = () => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(body())}`;
  const mail = () => `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(body())}`;

  /** Save a copy in the backend (when configured) so the team sees every enquiry in the admin panel. */
  const auth = useAuth();
  const record = (via: 'WhatsApp' | 'email') => {
    void via;
    const email = f.email.trim() || auth.user?.email;
    if (!email) return; // the team still gets it by WhatsApp / email
    sendEnquiryQuietly({
      name: f.name.trim(),
      email,
      country: f.country.trim() || undefined,
      startDate: f.date || undefined,
      travellers: f.travellers,
      budget: f.budget,
      tours: f.trips,
      message: [f.interests.length ? `Interested in: ${f.interests.join(', ')}` : '', f.phone.trim() ? `Phone / WhatsApp: ${f.phone.trim()}` : '', f.message.trim()].filter(Boolean).join('\n') || undefined,
    });
  };

  const send = (via: 'WhatsApp' | 'email') => (e: React.MouseEvent) => {
    if (!validate()) { e.preventDefault(); return; }
    record(via);
    setSent(via);
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div key="done" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center rounded-[28px] bg-white px-6 py-12 text-center shadow-card ring-1 ring-line sm:px-10">
          <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="grid h-20 w-20 place-items-center rounded-full bg-sage text-forest">
            <CheckCircle2 className="h-11 w-11" />
          </motion.span>
          <h3 className="mt-6 text-3xl font-bold text-ink">Thank you, {f.name.trim().split(' ')[0]}!</h3>
          <p className="mt-3 max-w-md leading-relaxed text-ink-soft">
            Your enquiry is ready in {sent === 'WhatsApp' ? 'WhatsApp' : 'your email app'}. <b className="text-ink">Press send there</b> and our Kathmandu team will reply with a free, tailor-made plan. Nothing is booked until you confirm.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {sent === 'WhatsApp'
              ? <a href={mail()} onClick={() => setSent('email')} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep"><Mail className="h-4 w-4 text-accent" /> Send by email instead</a>
              : <a href={wa()} target="_blank" rel="noreferrer" onClick={() => setSent('WhatsApp')} className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-3 text-sm font-semibold text-[#073B1C]"><WhatsAppIcon className="h-4 w-4" /> Send on WhatsApp instead</a>}
            <button type="button" onClick={() => setSent(null)} className="rounded-full px-5 py-3 text-sm font-semibold text-muted hover:text-ink">Edit my enquiry</button>
          </div>
        </motion.div>
      ) : (
        <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} noValidate onSubmit={(e) => { e.preventDefault(); if (validate()) { record('WhatsApp'); window.open(wa(), '_blank', 'noopener'); setSent('WhatsApp'); } }}
          className={`overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line`} aria-label="Trip enquiry form">

          <Step n={1} title="What would you like to do?" sub="Choose one or more.">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {INTERESTS.map((x) => {
                const on = f.interests.includes(x);
                const m = INTEREST_META[x];
                return (
                  <button key={x} type="button" aria-pressed={on} onClick={() => toggle('interests', x)}
                    className={`group relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-[14px] font-semibold transition ${on ? 'border-[#2A86D6] bg-[#EEF6FD] text-[#1A5FA8]' : 'border-line bg-white text-ink hover:border-[#2A86D6]/50'}`}>
                    <ServiceIcon icon={m.icon} tone={m.tone} size={34} active={on} />
                    <span className="min-w-0 leading-tight">{x}</span>
                    {on && <Check className="absolute right-2 top-2 h-4 w-4 text-[#1A5FA8]" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </Step>

          {showTrips && (
            <Step n={2} title="Pick journeys you like" sub="Optional. We can combine them or suggest others.">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {(allTrips ? tours : tours.slice(0, 6)).map((t) => {
                  const on = f.trips.includes(t.slug);
                  return (
                    <button type="button" key={t.slug} aria-pressed={on} onClick={() => toggle('trips', t.slug)}
                      className={`group relative overflow-hidden rounded-xl text-left ring-2 transition ${on ? 'ring-[#2A86D6]' : 'ring-transparent hover:ring-[#2A86D6]/40'}`}>
                      <img src={t.img} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
                      <span className="absolute inset-x-0 bottom-0 p-2.5 text-white">
                        <b className="line-clamp-2 block text-[13px] leading-snug">{t.title}</b>
                        <span className="text-[11.5px] text-white/85">{t.days} days{t.price > 0 ? ` · from US$${t.price.toLocaleString()}` : ''}</span>
                      </span>
                      <span className={`absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full border-2 transition ${on ? 'border-[#2A86D6] bg-[#2A86D6] text-white' : 'border-white/90 bg-black/20 text-transparent'}`} aria-hidden>
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
              {tours.length > 6 && (
                <button type="button" onClick={() => setAllTrips((v) => !v)} className="mt-3 text-sm font-semibold text-[#1A5FA8] hover:underline">
                  {allTrips ? 'Show fewer' : `Show all ${tours.length} journeys`}
                </button>
              )}
            </Step>
          )}

          <Step n={showTrips ? 3 : 2} title="When and who" sub="Rough answers are fine.">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <label className="block">
                <span className={lbl}>Start date</span>
                <span className="relative block">
                  <CalendarDays className={ico} />
                  <input type="date" min={todayIso()} value={f.date} onChange={upd('date')} aria-invalid={!!errors.date} className={`${field} ${errors.date ? bad : ok}`} />
                </span>
                {errors.date && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.date}</span>}
              </label>
              <div>
                <span className={lbl} id="trav-label">Travellers</span>
                <div role="radiogroup" aria-labelledby="trav-label" className="flex flex-wrap gap-2">
                  {['1', '2', '3–4', '5–8', '9+'].map((x) => (
                    <button key={x} type="button" role="radio" aria-checked={f.travellers === x} onClick={() => setF((p) => ({ ...p, travellers: x }))}
                      className={`h-12 min-w-[52px] rounded-xl border px-3 text-[15px] font-semibold transition ${f.travellers === x ? 'border-[#1A5FA8] bg-[#1A5FA8] text-white' : 'border-line bg-white text-ink hover:border-[#2A86D6]/60'}`}>{x}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4">
              <span className={lbl} id="budget-label">Budget per person</span>
              <div role="radiogroup" aria-labelledby="budget-label" className="flex flex-wrap gap-2">
                {['Not sure', 'Under $500', '$500 – $1,000', '$1,000 – $2,000', '$2,000 – $3,500', '$3,500+'].map((x) => (
                  <button key={x} type="button" role="radio" aria-checked={f.budget === x} onClick={() => setF((p) => ({ ...p, budget: x }))}
                    className={`rounded-full border px-4 py-2 text-[14px] font-semibold transition ${f.budget === x ? 'border-[#1A5FA8] bg-[#1A5FA8] text-white' : 'border-line bg-white text-ink hover:border-[#2A86D6]/60'}`}>{x}</button>
                ))}
              </div>
            </div>
          </Step>

          <Step n={showTrips ? 4 : 3} title="Your details" sub="So our team can reply with your plan and price." last>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={lbl}>Full name <span className="text-red-600">*</span></span>
                <span className="relative block"><UserIcon className={ico} />
                  <input value={f.name} onChange={upd('name')} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} className={`${field} ${errors.name ? bad : ok}`} /></span>
                {errors.name && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.name}</span>}
              </label>
              <label className="block">
                <span className={lbl}>Country <span className="font-normal text-muted">(optional)</span></span>
                <span className="relative block"><Globe2 className={ico} />
                  <input value={f.country} onChange={upd('country')} autoComplete="country-name" maxLength={60} className={`${field} ${ok}`} /></span>
              </label>
              <label className="block">
                <span className={lbl}>Email</span>
                <span className="relative block"><Mail className={ico} />
                  <input type="email" value={f.email} onChange={upd('email')} autoComplete="email" maxLength={120} aria-invalid={!!errors.email} className={`${field} ${errors.email ? bad : ok}`} /></span>
                {errors.email && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.email}</span>}
              </label>
              <label className="block">
                <span className={lbl}>Phone / WhatsApp</span>
                <span className="relative block"><Phone className={ico} />
                  <input type="tel" value={f.phone} onChange={upd('phone')} autoComplete="tel" maxLength={30} aria-invalid={!!errors.phone} className={`${field} ${errors.phone ? bad : ok}`} /></span>
                {errors.phone && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.phone}</span>}
              </label>
            </div>
            <label className="mt-4 block">
              <span className={lbl}>Anything else? <span className="font-normal text-muted">(optional)</span></span>
              <textarea value={f.message} onChange={upd('message')} rows={compact ? 3 : 4} maxLength={1500} placeholder="Pace, hotel style, special occasions, food needs…" className={`${field} ${ok} h-auto !pl-4 py-3`} />
            </label>
          </Step>

          <div className="flex flex-col gap-3 border-t border-line bg-[#F7FAFD] px-5 py-5 sm:flex-row sm:items-center sm:px-8">
            <a href={wa()} target="_blank" rel="noreferrer" onClick={send('WhatsApp')} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-whatsapp px-6 py-3.5 font-bold text-[#073B1C] transition hover:-translate-y-0.5 hover:brightness-95">
              <WhatsAppIcon className="h-5 w-5" /> Send on WhatsApp
            </a>
            <a href={mail()} onClick={send('email')} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#1A5FA8] px-6 py-3.5 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#164f8d]">
              <Send className="h-4 w-4" /> Send by email
            </a>
            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted sm:ml-2 sm:max-w-[240px]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> Free, no obligation. Your details go only to Mountain Planet Nepal.</p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

import { useState } from 'react';
import { CircleCheck, Clock, UserRound, MessageCircle, Phone, Mail, BookOpen, Send, ChevronDown } from 'lucide-react';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '../../../data/services';
import { CONTACT } from '../../../data/tours';
import { useWs } from './data';
import { Btn, Card, Field, Kpi, KpiRow, PageHeader, Select, inputCls } from './kit';

const ARTICLES: { cat: string; q: string; a: string }[] = [
  { cat: 'Bookings', q: 'How do booking requests work?', a: 'When a guest books, you get a request in Reservations & Bookings. Accept or decline within 2 hours. Once you accept, the guest is confirmed and you see their phone and email. If you do not reply in time, our team contacts you or offers the guest another stay.' },
  { cat: 'Bookings', q: 'Why can’t I see the guest’s phone number?', a: 'Guest contact details are shared once you accept the booking. This protects guests’ privacy for requests that are not confirmed.' },
  { cat: 'Rates & Availability', q: 'How do I close dates or change prices?', a: 'Open Rates & Availability, tap the days for a room type and choose Close, Open or Set price. To change many days at once, use “Bulk update rates & availability” with a date range and the days of the week.' },
  { cat: 'Rates & Availability', q: 'What is the base rate?', a: 'The base rate is the normal price per night you set for a room type in Room Inventory. Special prices you set for single days in the calendar override it.' },
  { cat: 'Payments', q: 'How and when am I paid?', a: 'Guests either pay at your property (you collect the full amount and settle our commission monthly) or pay online in the app/website (we pay you weekly, minus commission). See Invoices & Payments for monthly statements.' },
  { cat: 'Payments', q: 'How much is the commission?', a: 'Our commission is a fixed percentage of each confirmed booking (shown in Invoices & Payments). There is no sign-up or monthly fee.' },
  { cat: 'Listing', q: 'How do I get more bookings?', a: 'Add at least 5 good photos, a detailed description (150+ characters), your amenities and house rules, keep your calendar up to date and reply to requests quickly. Replying to guest reviews also builds trust.' },
  { cat: 'Account', q: 'How do I change my bank or business details?', a: 'For your safety these are verified. Send a request below (choose “Billing & payouts” or “Business details”) and our team updates them after a quick check.' },
];

export default function Support() {
  const { partner, listing, bookings } = useWs();
  const [cat, setCat] = useState('Bookings');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [ref, setRef] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  const [filter, setFilter] = useState('all');
  const pid = `#MP-${partner.id.slice(0, 6).toUpperCase()}`;
  const body = `Partner: ${partner.business_name} (${pid})\nProperty: ${listing.name}\nCategory: ${cat}${ref ? `\nBooking: ${ref}` : ''}\nSubject: ${subject}\n\n${text}`;
  const valid = subject.trim().length >= 3 && text.trim().length >= 10;
  const cats = ['all', ...new Set(ARTICLES.map((a) => a.cat))];

  return (
    <div>
      <PageHeader title="Partner Support" sub="Get help from the Mountain Planet partner team and find answers in the partner guide." />
      <KpiRow>
        <Kpi I={CircleCheck} tone="text-emerald-600" label="Support status" value="Available" valueSize="text-[24px]" note="Kathmandu team · WhatsApp, phone & email" />
        <Kpi I={Clock} label="Usual reply time" value="Within a few hours" valueSize="text-[22px]" note="Faster on WhatsApp" />
        <Kpi I={UserRound} label="Your partner team" value="Mountain Planet" valueSize="text-[22px]" note="Partner relations, Kathmandu" />
        <Kpi I={BookOpen} label="Partner guide" value={`${ARTICLES.length} articles`} valueSize="text-[24px]" note="Bookings, rates, payments, listing" />
      </KpiRow>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Send a support request">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category"><select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>{['Bookings', 'Rates & availability', 'Billing & payouts', 'Business details', 'Listing & photos', 'Technical problem', 'Other'].map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Booking (optional)"><select className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)}><option value="">None</option>{bookings.slice(0, 50).map((b) => <option key={b.id} value={b.reference}>{b.reference} · {b.guest_name}</option>)}</select></Field>
              <Field label="Subject" wide><input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="e.g. Change of bank account" /></Field>
              <Field label="Message" wide><textarea rows={5} className={`${inputCls} h-auto py-2.5`} value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} placeholder="Tell us what you need…" /></Field>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a aria-disabled={!valid} href={valid ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(body)}` : undefined} target="_blank" rel="noreferrer" className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white ${valid ? 'bg-[#1DA851] hover:brightness-110' : 'pointer-events-none bg-[#1DA851]/40'}`}><MessageCircle className="h-4 w-4" /> Send on WhatsApp</a>
              <a aria-disabled={!valid} href={valid ? `mailto:${CONTACT.email}?subject=${encodeURIComponent(`[Partner ${pid}] ${subject}`)}&body=${encodeURIComponent(body)}` : undefined} className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${valid ? 'border-line text-ink hover:bg-slate-50' : 'pointer-events-none border-line text-slate-400'}`}><Send className="h-4 w-4" /> Send by email</a>
            </div>
            <p className="mt-2 text-xs text-muted">Your partner ID, property and the booking are added to the message automatically.</p>
          </Card>
          <Card title="Partner guide" right={<Select label="Topic" value={filter} onChange={setFilter} options={cats.map((c) => ({ value: c, label: c === 'all' ? 'All topics' : c }))} />}>
            <ul className="divide-y divide-line">
              {ARTICLES.map((a, i) => ({ a, i })).filter(({ a }) => filter === 'all' || a.cat === filter).map(({ a, i }) => (
                <li key={a.q}>
                  <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-3 py-3.5 text-left"><BookOpen className="h-4 w-4 shrink-0 text-ink-soft" /><span className="flex-1 text-[14.5px] font-medium text-ink">{a.q}</span><span className="text-xs text-muted">{a.cat}</span><ChevronDown className={`h-4 w-4 text-muted transition ${open === i ? 'rotate-180' : ''}`} /></button>
                  {open === i && <p className="pb-4 pl-7 text-sm leading-relaxed text-ink-soft">{a.a}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Contact partner support directly">
            <p className="mb-4 text-sm text-muted">Need help now? Reach our Kathmandu partner team.</p>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3"><Phone className="h-4 w-4 text-ink-soft" /><a href={`tel:+${WHATSAPP_NUMBER}`} className="font-semibold text-ink">{WHATSAPP_DISPLAY}</a></li>
              <li className="flex items-center gap-3"><Mail className="h-4 w-4 text-ink-soft" /><a href={`mailto:${CONTACT.email}`} className="font-semibold text-ink">{CONTACT.email}</a></li>
            </ul>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Namaste, I am from ${partner.business_name} (${pid}).`)}`} target="_blank" rel="noreferrer" className="mt-5 flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4FD8]"><MessageCircle className="h-4 w-4" /> Start WhatsApp chat</a>
          </Card>
          <Card title="Your account">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Partner ID</dt><dd className="font-semibold text-ink">{pid}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Property</dt><dd className="text-right font-semibold text-ink">{listing.name}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Office</dt><dd className="text-right font-semibold text-ink">{CONTACT.address}</dd></div>
            </dl>
            <Btn onClick={() => window.open(`/book/${listing.slug}`, '_blank')}>View public listing</Btn>
          </Card>
        </div>
      </div>
    </div>
  );
}

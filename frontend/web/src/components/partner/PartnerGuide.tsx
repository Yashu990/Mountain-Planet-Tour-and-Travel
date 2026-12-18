import { useState } from 'react';
import { UserPlus, ClipboardList, FileCheck2, SearchCheck, ImagePlus, Rocket, Check, ChevronDown, Hotel, House, Car, Mountain, FileText, Landmark, Image as ImageIcon } from 'lucide-react';
import { requiredDocs, DOC_LABELS, type PartnerKind } from '../../lib/partner';

/* ---------------------------------------------------------------- the journey */

const STEPS = [
  { I: UserPlus, h: 'Create your free account', p: 'Sign up with your email. The same login works in the Mountain Planet app.', time: '1 minute' },
  { I: ClipboardList, h: 'Fill in your business details', p: 'Business name, owner, phone, address, PAN / VAT number and the bank account for your payments.', time: '5 minutes' },
  { I: FileCheck2, h: 'Upload your documents', p: 'Citizenship or passport, PAN / VAT certificate, your licence or registration, and photos of the property.', time: '5 minutes' },
  { I: SearchCheck, h: 'We check your application', p: 'Our team verifies your documents and approves you, usually within 2 working days. If something is missing we tell you exactly what to fix.', time: '1–2 days' },
  { I: ImagePlus, h: 'Build your listing', p: 'Add at least 3 photos, a description, your room types and prices. Then send it for a quick check.', time: '15 minutes' },
  { I: Rocket, h: 'Go live and get bookings', p: 'Travellers book on the website and app. You accept each request within 2 hours and manage prices and dates in your calendar.', time: 'Ongoing' },
];

export function Journey() {
  return (
    <section aria-labelledby="journey-title" className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
      <h2 id="journey-title" className="text-[22px] font-bold text-ink sm:text-[26px]">How it works</h2>
      <p className="mt-1 text-ink-soft">Six simple steps from sign-up to your first booking.</p>
      <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {STEPS.map(({ I, h, p, time }, i) => (
          <li key={h} className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            <img src={`/img/partner/step-${i + 1}.webp`} alt="" width={184} height={218} loading="lazy" className="h-44 w-full object-cover" />
            <div className="px-4 pb-5">
              <span className="relative -mt-7 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b from-[#2A86D6] to-[#1A5FA8] text-white ring-4 ring-white">
                <I className="h-6 w-6" />
                <span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-[#EE6A12] text-[12px] font-bold text-white ring-2 ring-white">{i + 1}</span>
              </span>
              <b className="mt-3 block text-[17px] leading-snug text-ink">{h}</b>
              <span className="mt-2 inline-block rounded-md bg-[#EEF6FD] px-2 py-0.5 text-[12px] font-semibold text-[#1A5FA8]">{time}</span>
              <span className="mt-2 block text-[14px] text-ink-soft">{p}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------------------------------------------------------- the checklist */

const KIND_TABS: { id: PartnerKind; label: string; I: typeof Hotel }[] = [
  { id: 'hotel', label: 'Hotel or lodge', I: Hotel },
  { id: 'homestay', label: 'Homestay', I: House },
  { id: 'cab', label: 'Car / transport', I: Car },
  { id: 'trek', label: 'Trekking team', I: Mountain },
];

const DETAILS = ['Business name and owner name', 'Phone number (and WhatsApp if different)', 'City and full address', 'PAN / VAT number'];
const BANK = ['Bank name and branch', 'Account holder name', 'Account number'];
const LISTING = ['At least 3 good photos (rooms, building, view)', 'A description of at least a few sentences', 'Each room type with its price per night, number of rooms and max guests', 'Check-in / check-out times and house rules', 'Amenities (Wi-Fi, hot water, parking …)'];

export function Checklist({ initial = 'hotel' }: { initial?: PartnerKind }) {
  const [kind, setKind] = useState<PartnerKind>(initial);
  const docs = requiredDocs(kind);
  const lists = kind === 'hotel' || kind === 'homestay';
  return (
    <section aria-labelledby="check-title" className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
      <h2 id="check-title" className="text-[22px] font-bold text-ink sm:text-[26px]">Your checklist</h2>
      <p className="mt-1 text-ink-soft">Keep these ready before you start. Pick your type of business:</p>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist">
        {KIND_TABS.map(({ id, label, I }) => (
          <button key={id} type="button" role="tab" aria-selected={kind === id} onClick={() => setKind(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${kind === id ? 'bg-[#1A5FA8] text-white ring-[#1A5FA8]' : 'bg-white text-ink ring-line hover:ring-[#2A86D6]/50'}`}>
            <I className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div className={`mt-6 grid gap-5 ${lists ? 'lg:grid-cols-4 md:grid-cols-2' : 'md:grid-cols-3'}`}>
        <List I={FileText} img={1} title="Documents to upload" sub="JPG, PNG or PDF, up to 10 MB each"
          items={[...docs.map((d) => d.label), `${DOC_LABELS.bank_proof} (optional)`]} />
        <List I={ClipboardList} img={2} title="Business details" items={DETAILS} />
        <List I={Landmark} img={3} title="For your payments" items={BANK} />
        {lists && <List I={ImageIcon} img={4} title="For your listing" sub="After you are approved" items={LISTING} />}
      </div>
      {!lists && <p className="mt-4 rounded-xl bg-[#F5FAFF] p-4 text-sm text-ink-soft ring-1 ring-[#2A86D6]/20">Transport and trekking partners do not need a listing page: once approved, our team sends you bookings directly.</p>}
    </section>
  );
}

function List({ I, img, title, sub, items }: { I: typeof FileText; img: number; title: string; sub?: string; items: string[] }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <img src={`/img/partner/check-${img}.webp`} alt="" width={316} height={166} loading="lazy" className="h-40 w-full object-cover" />
      <div className="px-5 pb-5">
        <span className="relative -mt-7 grid h-14 w-14 place-items-center rounded-xl bg-white shadow-card ring-1 ring-line"><I className="h-6 w-6 text-[#1A5FA8]" /></span>
        <h3 className="mt-3 text-[18px] font-bold text-ink">{title}</h3>
        {sub && <p className="mt-1 inline-block rounded-md bg-[#EEF6FD] px-2 py-0.5 text-[12px] font-semibold text-[#1A5FA8]">{sub}</p>}
        <ul className="mt-3 space-y-2">
          {items.map((t) => <li key={t} className="flex gap-2 text-[14px] text-ink"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{t}</li>)}
        </ul>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- questions */

const FAQ = [
  ['How much does it cost?', 'Joining is free. We take a 10% commission only on bookings that are confirmed and completed. There is no monthly fee.'],
  ['How and when do I get paid?', 'Guests either pay online through Mountain Planet or pay you at the property. For online payments we send your share, minus commission, to the bank account in your application.'],
  ['How long does approval take?', 'Usually within 2 working days. If a document is missing or unclear, you will see a note in your partner portal telling you what to change, and you can send it again.'],
  ['What happens when someone books?', 'You get the request in your partner portal and app. Accept or decline within 2 hours. If you decline, you write a short reason for the guest.'],
  ['Can I close dates or change prices?', 'Yes. Your calendar lets you close any date, set special prices for festivals or high season, and go back to your normal price at any time.'],
  ['Can I pause my listing?', 'Yes. Pause it when you are closed for the season and resume it when you are ready. Travellers cannot book while it is paused.'],
] as const;

export function PartnerFaq() {
  const [open, setOpen] = useState(0);
  return (
    <section aria-labelledby="pfaq-title" className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
      <h2 id="pfaq-title" className="text-[22px] font-bold text-ink sm:text-[26px]">Questions partners ask</h2>
      <ul className="mt-4 divide-y divide-line">
        {FAQ.map(([q, a], i) => (
          <li key={q}>
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-4 text-left font-semibold text-ink">
              {q}<ChevronDown className={`h-5 w-5 shrink-0 text-muted transition ${open === i ? 'rotate-180' : ''}`} />
            </button>
            {open === i && <p className="-mt-1 pb-4 text-ink-soft">{a}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------- where am I */

const PROGRESS = ['Account', 'Application', 'Review', 'Listing', 'Live'];

/** Compact progress bar for logged-in partners. `at` is the index of the current step. */
export function Progress({ at }: { at: number }) {
  return (
    <ol className="mb-6 flex items-center gap-1 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line" aria-label="Your progress">
      {PROGRESS.map((label, i) => {
        const done = i < at, now = i === at;
        return (
          <li key={label} className={`flex items-center gap-2 ${now ? "flex-none md:min-w-0 md:flex-1" : "min-w-0 flex-1"}`} aria-current={now ? 'step' : undefined}>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? 'bg-emerald-600 text-white' : now ? 'bg-[#1A5FA8] text-white ring-4 ring-[#2A86D6]/20' : 'bg-slate-100 text-muted'}`}>
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`whitespace-nowrap text-sm font-semibold ${now ? 'text-[#1A5FA8]' : done ? 'hidden text-ink md:inline' : 'hidden text-muted md:inline'}`}>{label}</span>
            {i < PROGRESS.length - 1 && <span className={`mx-1 h-0.5 w-4 min-w-4 flex-1 rounded ${done ? 'bg-emerald-500' : 'bg-line'}`} />}
          </li>
        );
      })}
    </ol>
  );
}
